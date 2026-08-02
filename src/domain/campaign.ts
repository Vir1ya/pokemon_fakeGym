import { gyms, tournamentTrainerPool } from '../data/gym';
import type {
  AdventureRecoveryMode, BattleDifficulty, BattleHistoryEntry, BattleMetadata, BattlePokemon, BattleResult,
  BattleSize, CampaignProgress, GymRecord, TournamentEntrant, TournamentMatch, TournamentRun,
} from './types';
import { calculateTeamBenchmark, opponentLevelRange } from './difficulty';

function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function randomGenerator(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

export function seededShuffle<T>(items: T[], seed: number): T[] {
  const result = [...items];
  const random = randomGenerator(seed);
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

export function createCampaignProgress(legacyResults: unknown[] = []): CampaignProgress {
  const migrated = legacyResults.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object')).slice(0, 50).map((item, index) => ({
    won: Boolean(item.won), score: Number(item.score ?? 0), turns: Number(item.turns ?? 0),
    remainingHp: Number(item.remainingHp ?? 0), maxHp: Number(item.maxHp ?? 0),
    events: Array.isArray(item.events) ? item.events : [], seed: Number(item.seed ?? index), teamState: [],
    playerTeamSnapshot: [], opponentTeamSnapshot: [],
    savedAt: String(item.savedAt ?? new Date(0).toISOString()), mode: 'gym' as const,
    targetId: 'rock-wall', battleSize: 1, difficulty: 'easy' as const,
    playerBenchmark: 1, opponentLevelMin: 1, opponentLevelMax: 1,
  }));
  return {
    version: 3,
    settings: { battleDifficulty: 'easy' },
    badges: [],
    gymRecords: {},
    adventure: { archivedRuns: [], completions: 0, standardCompletions: 0, hardCompletions: 0, bestScore: 0 },
    tournament: { championships: 0, entries: 0, archivedRuns: [] },
    battleResults: migrated as BattleHistoryEntry[],
  };
}

const defaultMetadata: BattleMetadata = {
  difficulty: 'easy', playerBenchmark: 1, opponentLevelMin: 1, opponentLevelMax: 1,
};

function historyEntry(
  result: BattleResult, mode: BattleHistoryEntry['mode'], targetId: string, battleSize: number,
  now: string, metadata: BattleMetadata,
): BattleHistoryEntry {
  return { ...copy(result), savedAt: now, mode, targetId, battleSize, ...metadata };
}

function addHistory(progress: CampaignProgress, entry: BattleHistoryEntry): void {
  progress.battleResults.unshift(entry);
  progress.battleResults = progress.battleResults.slice(0, 50);
}

export function recordGymBattle(
  current: CampaignProgress, gymId: string, size: BattleSize, result: BattleResult,
  now = new Date().toISOString(), metadata: BattleMetadata = defaultMetadata,
): CampaignProgress {
  const progress = copy(current);
  const gymIndex = gyms.findIndex((gym) => gym.id === gymId);
  if (gymIndex < 0) throw new Error('道馆不存在');
  if (gymIndex > progress.badges.length) throw new Error('该道馆尚未解锁');
  const record: GymRecord = progress.gymRecords[gymId] ?? {
    clearedSizes: [], bestScore: 0, wins: 0, attempts: 0, clearedDifficulties: [],
  };
  record.clearedDifficulties ??= [];
  record.attempts += 1;
  if (result.won) {
    record.wins += 1;
    if (!record.clearedSizes.includes(size)) record.clearedSizes.push(size);
    record.bestScore = Math.max(record.bestScore, result.score);
    record.bestTurns = record.bestTurns === undefined ? result.turns : Math.min(record.bestTurns, result.turns);
    if (!record.clearedDifficulties.includes(metadata.difficulty)) record.clearedDifficulties.push(metadata.difficulty);
    if (size >= 3 && !progress.badges.includes(gymId) && gymIndex === progress.badges.length) progress.badges.push(gymId);
  }
  progress.gymRecords[gymId] = record;
  addHistory(progress, historyEntry(result, 'gym', gymId, size, now, metadata));
  return progress;
}

export function startAdventure(
  current: CampaignProgress, seed: number, recoveryMode: AdventureRecoveryMode | 'standard' | 'hard', opponentSize: 3 | 6,
  roster: BattlePokemon[], now = new Date().toISOString(), battleDifficulty: BattleDifficulty = current.settings?.battleDifficulty ?? 'easy',
  levelBenchmark = calculateTeamBenchmark(roster),
): CampaignProgress {
  if (current.badges.length < gyms.length) throw new Error('集齐八枚徽章后才能开始八馆连战');
  if (roster.length !== 6 || new Set(roster.map((pokemon) => pokemon.instanceId)).size !== 6) throw new Error('连战必须登记六只不同的精灵');
  const progress = copy(current);
  const normalizedRecovery: AdventureRecoveryMode = recoveryMode === 'hard' ? 'scarce-supplies'
    : recoveryMode === 'standard' ? 'full-rest' : recoveryMode;
  progress.adventure.activeRun = {
    id: `adventure-${seed}-${Date.parse(now)}`, seed, gymOrder: seededShuffle(gyms.map((gym) => gym.id), seed), gymIndex: 0,
    opponentSize, recoveryMode: normalizedRecovery, battleDifficulty, levelBenchmark,
    roster: copy(roster).map((pokemon) => ({ ...pokemon, hp: pokemon.maxHp })),
    status: 'active', score: 0, startedAt: now,
  };
  return progress;
}

export function completeAdventureBattle(
  current: CampaignProgress, result: BattleResult, now = new Date().toISOString(), metadata?: BattleMetadata,
): CampaignProgress {
  const progress = copy(current);
  const run = progress.adventure.activeRun;
  if (!run || run.status !== 'active') throw new Error('当前没有进行中的八馆连战');
  const gymId = run.gymOrder[run.gymIndex];
  const outcomes = new Map(result.teamState.map((fighter) => [fighter.instanceId, fighter]));
  run.roster.forEach((pokemon) => {
    const outcome = outcomes.get(pokemon.instanceId ?? '');
    if (outcome) pokemon.hp = Math.max(0, Math.min(pokemon.maxHp, outcome.hp));
  });
  run.score += result.score;
  const range = opponentLevelRange(run.levelBenchmark, run.battleDifficulty);
  addHistory(progress, historyEntry(result, 'adventure', gymId, run.opponentSize, now, metadata ?? {
    difficulty: run.battleDifficulty, playerBenchmark: run.levelBenchmark,
    opponentLevelMin: range.min, opponentLevelMax: range.max,
  }));
  if (!result.won) {
    run.status = 'failed';
    progress.adventure.archivedRuns.unshift(copy(run));
    progress.adventure.archivedRuns = progress.adventure.archivedRuns.slice(0, 10);
    return progress;
  }
  run.gymIndex += 1;
  if (run.gymIndex >= run.gymOrder.length) {
    run.status = 'completed';
    progress.adventure.completions += 1;
    if (run.recoveryMode === 'full-rest') progress.adventure.standardCompletions += 1;
    else progress.adventure.hardCompletions += 1;
    progress.adventure.bestScore = Math.max(progress.adventure.bestScore, run.score);
    progress.adventure.archivedRuns.unshift(copy(run));
    progress.adventure.archivedRuns = progress.adventure.archivedRuns.slice(0, 10);
    return progress;
  }
  run.roster.forEach((pokemon) => {
    if (pokemon.hp <= 0) return;
    pokemon.hp = run.recoveryMode === 'full-rest'
      ? pokemon.maxHp
      : Math.min(pokemon.maxHp, pokemon.hp + Math.ceil(pokemon.maxHp * 0.5));
  });
  return progress;
}

export function abandonAdventure(current: CampaignProgress): CampaignProgress {
  const progress = copy(current);
  if (progress.adventure.activeRun?.status === 'active') {
    progress.adventure.activeRun.status = 'failed';
    progress.adventure.archivedRuns.unshift(copy(progress.adventure.activeRun));
    progress.adventure.archivedRuns = progress.adventure.archivedRuns.slice(0, 10);
  }
  return progress;
}

function winnerForNpcMatch(match: TournamentMatch, entrants: TournamentEntrant[], seed: number, round: number): string {
  const a = entrants.find((entrant) => entrant.id === match.entrantAId);
  const b = entrants.find((entrant) => entrant.id === match.entrantBId);
  if (!a || !b) throw new Error('大赛参赛者数据不完整');
  const random = randomGenerator(seed ^ hashString(`${match.id}-${round}`));
  const strength = (entrant: TournamentEntrant) => entrant.rating * 0.65 + entrant.teamRating * 0.35;
  return strength(a) + (random() - 0.5) * 30 >= strength(b) + (random() - 0.5) * 30 ? a.id : b.id;
}

function makeRound(ids: string[], round: number): TournamentMatch[] {
  const matches: TournamentMatch[] = [];
  for (let index = 0; index < ids.length; index += 2) {
    const entrantAId = ids[index];
    const entrantBId = ids[index + 1];
    matches.push({
      id: `r${round}-m${index / 2}`, entrantAId, entrantBId,
      isPlayerMatch: entrantAId === 'player' || entrantBId === 'player',
    });
  }
  return matches;
}

function simulateNpcMatches(run: TournamentRun, round: number): void {
  run.rounds[round].forEach((match) => {
    if (!match.isPlayerMatch && !match.winnerId) match.winnerId = winnerForNpcMatch(match, run.entrants, run.seed, round);
  });
}

export function startTournament(
  current: CampaignProgress, seed: number, now = new Date().toISOString(),
  battleDifficulty: BattleDifficulty = current.settings?.battleDifficulty ?? 'easy',
): CampaignProgress {
  if (current.badges.length < gyms.length) throw new Error('集齐八枚徽章后才能报名冠军大赛');
  const progress = copy(current);
  const npcs = seededShuffle(tournamentTrainerPool, seed).slice(0, 15);
  const entrants = seededShuffle<TournamentEntrant>([
    {
      id: 'player', name: '挑战者', rating: 100, isPlayer: true, signatureTeamIds: [],
      teamRating: 100, themeColor: '#e5b21b',
    }, ...npcs,
  ], seed ^ 0x9e3779b9);
  const run: TournamentRun = {
    id: `tournament-${seed}-${Date.parse(now)}`, seed, entrants, rounds: [makeRound(entrants.map((entrant) => entrant.id), 0), [], [], []],
    currentRound: 0, status: 'active', startedAt: now, battleDifficulty,
  };
  simulateNpcMatches(run, 0);
  progress.tournament.activeRun = run;
  progress.tournament.entries += 1;
  return progress;
}

export function currentTournamentOpponent(run: TournamentRun): TournamentEntrant | undefined {
  const match = run.rounds[run.currentRound]?.find((item) => item.isPlayerMatch);
  if (!match) return undefined;
  const opponentId = match.entrantAId === 'player' ? match.entrantBId : match.entrantAId;
  return run.entrants.find((entrant) => entrant.id === opponentId);
}

export function completeTournamentBattle(
  current: CampaignProgress, result: BattleResult, now = new Date().toISOString(), metadata: BattleMetadata = defaultMetadata,
): CampaignProgress {
  const progress = copy(current);
  const run = progress.tournament.activeRun;
  if (!run || run.status !== 'active') throw new Error('当前没有进行中的冠军大赛');
  const round = run.currentRound;
  const playerMatch = run.rounds[round].find((match) => match.isPlayerMatch);
  const opponent = currentTournamentOpponent(run);
  if (!playerMatch || !opponent) throw new Error('找不到玩家当前的大赛对局');
  playerMatch.winnerId = result.won ? 'player' : opponent.id;
  addHistory(progress, historyEntry(result, 'tournament', opponent.id, 6, now, metadata));
  if (!result.won) {
    run.status = 'eliminated';
    progress.tournament.archivedRuns.unshift(copy(run));
    progress.tournament.archivedRuns = progress.tournament.archivedRuns.slice(0, 10);
    return progress;
  }
  if (round === 3) {
    run.status = 'champion';
    progress.tournament.championships += 1;
    progress.tournament.archivedRuns.unshift(copy(run));
    progress.tournament.archivedRuns = progress.tournament.archivedRuns.slice(0, 10);
    return progress;
  }
  const winners = run.rounds[round].map((match) => match.winnerId).filter((id): id is string => Boolean(id));
  if (winners.length !== run.rounds[round].length) throw new Error('当前轮仍有比赛尚未结束');
  run.currentRound += 1;
  run.rounds[run.currentRound] = makeRound(winners, run.currentRound);
  simulateNpcMatches(run, run.currentRound);
  return progress;
}
