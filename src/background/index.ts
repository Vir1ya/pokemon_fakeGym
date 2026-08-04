import { fetchJson, loadMoveOptions, loadRandomTrainingTeam, loadTrainingPokemon } from '../integrations/pokeapi';
import {
  abandonAdventure, completeAdventureBattle, completeTournamentBattle, createCampaignProgress,
  recordGymBattle, startAdventure, startTournament,
} from '../domain/campaign';
import { calculateTeamBenchmark } from '../domain/difficulty';
import { tournamentTrainerPool } from '../data/gym';
import type {
  AdventureRecoveryMode, BattleDifficulty, BattleMetadata, BattlePokemon, BattleResult, BattleSize,
  CampaignProgress, MoveOptionsResponse,
} from '../domain/types';

interface MoveRequest {
  type: 'LOAD_MOVE_OPTIONS';
  pokedexNo: number;
  level: number;
  types: string[];
}

type TrainingRequest =
  | { type: 'LOAD_TRAINING_POKEMON'; query: string; level: number }
  | { type: 'LOAD_RANDOM_TRAINING_TEAM'; count: 1 | 3 | 6; levels: number[]; seed: number };

type CampaignRequest =
  | { type: 'LOAD_CAMPAIGN' }
  | { type: 'SET_BATTLE_DIFFICULTY'; difficulty: BattleDifficulty }
  | { type: 'RECORD_GYM_BATTLE'; gymId: string; battleSize: BattleSize; result: BattleResult; metadata: BattleMetadata }
  | { type: 'START_ADVENTURE'; seed: number; recoveryMode: AdventureRecoveryMode; opponentSize: 3 | 6; roster: BattlePokemon[]; battleDifficulty: BattleDifficulty; levelBenchmark: number }
  | { type: 'COMPLETE_ADVENTURE_BATTLE'; result: BattleResult; metadata: BattleMetadata }
  | { type: 'ABANDON_ADVENTURE' }
  | { type: 'START_TOURNAMENT'; seed: number; battleDifficulty: BattleDifficulty }
  | { type: 'COMPLETE_TOURNAMENT_BATTLE'; result: BattleResult; metadata: BattleMetadata }
  | { type: 'SAVE_BATTLE_RESULT'; result: Record<string, unknown> };

const PROGRESS_KEY = 'campaignProgress';
let campaignQueue: Promise<void> = Promise.resolve();

async function cachedPokeApiJson(url: string): Promise<unknown> {
  const key = `pokeapi:${url}`;
  const cached = await chrome.storage.local.get(key);
  if (cached[key]) return cached[key];
  const data = await fetchJson(url);
  await chrome.storage.local.set({ [key]: data });
  return data;
}

async function loadProgress(): Promise<CampaignProgress> {
  const data = await chrome.storage.local.get([PROGRESS_KEY, 'battleResults']);
  const current = data[PROGRESS_KEY] as (Omit<CampaignProgress, 'version'> & { version: 1 | 2 | 3 }) | undefined;
  if (current && [1, 2, 3].includes(current.version)) {
    const defaults = createCampaignProgress();
    const legacy = current as CampaignProgress & { settings?: { battleDifficulty?: BattleDifficulty } };
    const normalizeAdventureRun = (run: NonNullable<typeof legacy.adventure.activeRun>) => {
      const oldRun = run as typeof run & { difficulty?: 'standard' | 'hard' };
      return {
        ...run,
        recoveryMode: run.recoveryMode ?? (oldRun.difficulty === 'hard' ? 'scarce-supplies' : 'full-rest'),
        battleDifficulty: run.battleDifficulty ?? 'easy',
        levelBenchmark: run.levelBenchmark ?? calculateTeamBenchmark(run.roster ?? []),
      };
    };
    const activeAdventure = legacy.adventure?.activeRun ? normalizeAdventureRun(legacy.adventure.activeRun) : undefined;
    const activeTournament = legacy.tournament?.activeRun;
    const normalizeEntrant = (entrant: typeof tournamentTrainerPool[number]) => {
      if (entrant.isPlayer) return {
        ...entrant, signatureTeamIds: entrant.signatureTeamIds ?? [], teamRating: entrant.teamRating ?? 100,
        themeColor: entrant.themeColor ?? '#e5b21b',
      };
      const profile = tournamentTrainerPool.find((candidate) => candidate.id === entrant.id);
      return {
        ...entrant,
        signatureTeamIds: entrant.signatureTeamIds?.length ? entrant.signatureTeamIds : profile?.signatureTeamIds ?? [],
        aceId: entrant.aceId ?? profile?.aceId,
        teamRating: entrant.teamRating ?? profile?.teamRating ?? entrant.rating,
        themeColor: entrant.themeColor ?? profile?.themeColor ?? '#64748b',
      };
    };
    const normalizeTournamentRun = (run: NonNullable<typeof legacy.tournament.activeRun>) => ({
      ...run, battleDifficulty: run.battleDifficulty ?? 'easy', entrants: (run.entrants ?? []).map(normalizeEntrant),
    });
    const normalizedActiveTournament = activeTournament ? normalizeTournamentRun(activeTournament) : undefined;
    const normalized: CampaignProgress = {
      ...defaults,
      ...current,
      version: 3,
      settings: { battleDifficulty: legacy.settings?.battleDifficulty ?? 'easy' },
      gymRecords: Object.fromEntries(Object.entries(current.gymRecords ?? {}).map(([id, record]) => [id, {
        ...record, clearedDifficulties: record.clearedDifficulties ?? [],
      }])),
      adventure: {
        ...defaults.adventure, ...current.adventure, activeRun: activeAdventure,
        archivedRuns: (current.adventure?.archivedRuns ?? []).map(normalizeAdventureRun),
      },
      tournament: {
        ...defaults.tournament, ...current.tournament, activeRun: normalizedActiveTournament,
        archivedRuns: (current.tournament?.archivedRuns ?? []).map(normalizeTournamentRun),
      },
      battleResults: (current.battleResults ?? []).map((entry) => ({
        ...entry, difficulty: entry.difficulty ?? 'easy', playerBenchmark: entry.playerBenchmark ?? 1,
        opponentLevelMin: entry.opponentLevelMin ?? 1, opponentLevelMax: entry.opponentLevelMax ?? 1,
        playerTeamSnapshot: entry.playerTeamSnapshot ?? [], opponentTeamSnapshot: entry.opponentTeamSnapshot ?? [],
      })),
    };
    if (current.version !== 3) await chrome.storage.local.set({ [PROGRESS_KEY]: normalized });
    return normalized;
  }
  const progress = createCampaignProgress(Array.isArray(data.battleResults) ? data.battleResults : []);
  await chrome.storage.local.set({ [PROGRESS_KEY]: progress });
  return progress;
}

function updateProgress(reducer: (current: CampaignProgress) => CampaignProgress): Promise<CampaignProgress> {
  let resolveResult: (value: CampaignProgress) => void;
  let rejectResult: (reason: unknown) => void;
  const result = new Promise<CampaignProgress>((resolve, reject) => { resolveResult = resolve; rejectResult = reject; });
  campaignQueue = campaignQueue.then(async () => {
    const current = await loadProgress();
    const next = reducer(current);
    await chrome.storage.local.set({ [PROGRESS_KEY]: next });
    resolveResult(next);
  }).catch((error) => { rejectResult(error); });
  return result;
}

async function handleCampaignRequest(message: CampaignRequest): Promise<CampaignProgress> {
  switch (message.type) {
    case 'LOAD_CAMPAIGN': return loadProgress();
    case 'SET_BATTLE_DIFFICULTY': return updateProgress((current) => {
      if (current.adventure.activeRun?.status === 'active' || current.tournament.activeRun?.status === 'active') {
        throw new Error('进行中的八馆连战或大赛已锁定战斗难度');
      }
      const next = structuredClone(current);
      next.settings.battleDifficulty = message.difficulty;
      return next;
    });
    case 'RECORD_GYM_BATTLE': return updateProgress((current) => recordGymBattle(current, message.gymId, message.battleSize, message.result, undefined, message.metadata));
    case 'START_ADVENTURE': return updateProgress((current) => startAdventure(
      current, message.seed, message.recoveryMode, message.opponentSize, message.roster, undefined,
      message.battleDifficulty, message.levelBenchmark,
    ));
    case 'COMPLETE_ADVENTURE_BATTLE': return updateProgress((current) => completeAdventureBattle(current, message.result, undefined, message.metadata));
    case 'ABANDON_ADVENTURE': return updateProgress(abandonAdventure);
    case 'START_TOURNAMENT': return updateProgress((current) => startTournament(current, message.seed, undefined, message.battleDifficulty));
    case 'COMPLETE_TOURNAMENT_BATTLE': return updateProgress((current) => completeTournamentBattle(current, message.result, undefined, message.metadata));
    case 'SAVE_BATTLE_RESULT': {
      const legacy = await chrome.storage.local.get({ battleResults: [] });
      const battleResults = Array.isArray(legacy.battleResults) ? legacy.battleResults : [];
      battleResults.unshift({ ...message.result, savedAt: new Date().toISOString() });
      await chrome.storage.local.set({ battleResults: battleResults.slice(0, 50) });
      return loadProgress();
    }
  }
}

chrome.runtime.onMessage.addListener((message: MoveRequest | TrainingRequest | CampaignRequest, _sender, sendResponse) => {
  if (message.type === 'LOAD_MOVE_OPTIONS') {
    loadMoveOptions(message.pokedexNo, message.level, message.types, cachedPokeApiJson)
      .then((result: MoveOptionsResponse) => sendResponse({ ok: true, result }))
      .catch((error: unknown) => sendResponse({ ok: false, error: error instanceof Error ? error.message : String(error) }));
    return true;
  }
  if (message.type === 'LOAD_TRAINING_POKEMON') {
    loadTrainingPokemon(message.query, message.level, cachedPokeApiJson)
      .then((result) => sendResponse({ ok: true, result }))
      .catch((error: unknown) => sendResponse({ ok: false, error: error instanceof Error ? error.message : String(error) }));
    return true;
  }
  if (message.type === 'LOAD_RANDOM_TRAINING_TEAM') {
    loadRandomTrainingTeam(message.count, message.levels, message.seed, cachedPokeApiJson)
      .then((result) => sendResponse({ ok: true, result }))
      .catch((error: unknown) => sendResponse({ ok: false, error: error instanceof Error ? error.message : String(error) }));
    return true;
  }

  handleCampaignRequest(message as CampaignRequest)
    .then((progress) => sendResponse({ ok: true, progress }))
    .catch((error: unknown) => sendResponse({ ok: false, error: error instanceof Error ? error.message : String(error) }));
  return true;
});
