export type MoveCategory = 'physical' | 'special' | 'status';
export type BattleSize = 1 | 3 | 6;
export type BattleDifficulty = 'easy' | 'normal' | 'master';
export type PokemonBattleRole = 'physical' | 'special' | 'balanced';
export type BattleStatus = 'burn' | 'poison' | 'paralysis' | 'sleep' | 'freeze';
export type BattleStat = 'attack' | 'defense' | 'specialAttack' | 'specialDefense' | 'speed' | 'accuracy' | 'evasion';
export type StatStages = Partial<Record<BattleStat, number>>;

export interface MoveEffect {
  status?: BattleStatus;
  statusTarget?: 'self' | 'opponent';
  statusChance?: number;
  healing?: number;
  drain?: number;
  flinchChance?: number;
  minHits?: number;
  maxHits?: number;
  statChanges?: Array<{
    stat: BattleStat;
    stages: number;
    target: 'self' | 'opponent';
    chance: number;
  }>;
}

export interface Stats {
  hp: number;
  attack: number;
  defense: number;
  specialAttack: number;
  specialDefense: number;
  speed: number;
}

export interface CommunityPokemon {
  sourceId: number;
  pokedexNo: number;
  name: string;
  nickname: string;
  level: number;
  hpCurrent: number;
  hpMax: number;
  stats: Stats;
  types: string[];
  nature?: string;
  natureDescription?: string;
  shiny: boolean;
  spriteUrl?: string;
}

export interface MoveData {
  id: string;
  displayName: string;
  description?: string;
  type: string;
  power: number;
  accuracy: number;
  category: MoveCategory;
  priority: number;
  learnedAt?: number;
  learnMethod?: string;
  effect?: MoveEffect;
  source: 'pokeapi' | 'fallback' | 'gym';
}

export interface BattlePokemon {
  instanceId?: string;
  name: string;
  level: number;
  types: string[];
  stats: Stats;
  maxHp: number;
  hp: number;
  spriteUrl?: string;
  moves: MoveData[];
  battleRole?: PokemonBattleRole;
  speedBias?: number;
  status?: BattleStatus;
  statusTurns?: number;
  statStages?: StatStages;
  flinched?: boolean;
}

export interface GymConfig {
  id: string;
  order: number;
  name: string;
  subtitle: string;
  description: string;
  themeType: string;
  badgeName: string;
  accent: string;
  opponent: BattlePokemon;
  opponents: BattlePokemon[];
}

export type BattleActor = 'player' | 'opponent';
export type BattleControl = 'ai' | 'manual';

export type BattleAction =
  | { type: 'move'; moveId: string }
  | { type: 'switch'; teamIndex: number };

export interface BattleEvent {
  type: 'turn' | 'move' | 'miss' | 'critical' | 'damage' | 'faint' | 'switch' | 'status' | 'heal' | 'stat' | 'residual' | 'skip' | 'result';
  actor?: BattleActor;
  message: string;
  damage?: number;
  effectiveness?: number;
  attackerInstanceId?: string;
  targetInstanceId?: string;
  targetName?: string;
  hpBefore?: number;
  hpAfter?: number;
  fromInstanceId?: string;
  toInstanceId?: string;
  critical?: boolean;
  voluntary?: boolean;
}

export interface BattleState {
  turn: number;
  player: BattlePokemon;
  opponent: BattlePokemon;
  playerTeam: BattlePokemon[];
  opponentTeam: BattlePokemon[];
  activePlayerIndex: number;
  activeOpponentIndex: number;
  waitingForPlayerSwitch: boolean;
  waitingForOpponentSwitch: boolean;
  events: BattleEvent[];
  ended: boolean;
  winner?: BattleActor;
}

export type BattleFrameType = 'turn' | 'withdraw' | 'send-out' | 'move' | 'miss' | 'critical' | 'damage' | 'faint' | 'status' | 'heal' | 'stat' | 'residual' | 'skip' | 'result';

export interface BattleFrame {
  type: BattleFrameType;
  state: BattleState;
  event: BattleEvent;
  delayMs: number;
  actor?: BattleActor;
  attackerInstanceId?: string;
  targetInstanceId?: string;
  hpBefore?: number;
  hpAfter?: number;
  fromInstanceId?: string;
  toInstanceId?: string;
}

export interface BattleResolution {
  state: BattleState;
  frames: BattleFrame[];
}

export interface BattleMetadata {
  difficulty: BattleDifficulty;
  playerBenchmark: number;
  opponentLevelMin: number;
  opponentLevelMax: number;
}

export interface BattlePokemonSnapshot {
  instanceId: string;
  name: string;
  level: number;
  types: string[];
  spriteUrl?: string;
  hp: number;
  maxHp: number;
  fainted: boolean;
  status?: BattleStatus;
  order: number;
  moves: Array<Pick<MoveData, 'id' | 'displayName' | 'type' | 'category'> &
    Partial<Pick<MoveData, 'description' | 'power' | 'accuracy' | 'effect'>>>;
}

export interface ScoreBreakdownItem {
  key: 'result' | 'knockout' | 'survival' | 'hp' | 'efficiency';
  label: string;
  detail: string;
  earned: number;
  maximum: number;
}

export interface ScoreBreakdown {
  total: number;
  items: ScoreBreakdownItem[];
}

export interface BattleAchievementStats {
  playerCriticalHits: number;
  opponentCriticalHits: number;
  playerMisses: number;
  opponentMisses: number;
  superEffectiveHits: number;
  notVeryEffectiveHits: number;
  immuneHits: number;
  opponentsKnockedOut: number;
  playersKnockedOut: number;
  playerVoluntarySwitches: number;
  opponentVoluntarySwitches: number;
  turns: number;
  playerDamageTaken: number;
  lastSurvivorHp?: number;
  lastSurvivorMaxHp?: number;
  playerParticipants: number;
  opponentParticipants: number;
  playerSurvivors: number;
}

export type BattleAchievementId =
  | 'one-mon-army' | 'last-stand' | 'flawless' | 'blitz' | 'type-master'
  | 'switch-artist' | 'all-hands' | 'chosen-one' | 'never-give-up' | 'too-stubborn' | 'chip-master';

export interface BattleAchievementAward {
  id: BattleAchievementId;
  symbol: string;
  title: string;
  description: string;
  points: number;
}

export interface BattleResult {
  won: boolean;
  score: number;
  baseScore?: number;
  achievementBonus?: number;
  achievements?: BattleAchievementAward[];
  turns: number;
  remainingHp: number;
  maxHp: number;
  events: BattleEvent[];
  seed: number;
  teamState: Array<{
    instanceId: string;
    name: string;
    hp: number;
    maxHp: number;
    fainted: boolean;
    order: number;
  }>;
  playerTeamSnapshot: BattlePokemonSnapshot[];
  opponentTeamSnapshot: BattlePokemonSnapshot[];
  scoreBreakdown?: ScoreBreakdown;
  achievementStats?: BattleAchievementStats;
}

export interface TrainingPokemonProfile {
  pokedexNo: number;
  name: string;
  types: string[];
  spriteUrl?: string;
  battleRole: PokemonBattleRole;
  speedBias: number;
}

export interface TrainingPokemonResponse {
  profile: TrainingPokemonProfile;
  moves: MoveOptionsResponse;
}

export interface MoveOptionsResponse {
  options: MoveData[];
  defaults: string[];
  source: 'pokeapi' | 'cache' | 'fallback' | 'mixed';
  artworkUrl?: string;
}

export interface GymRecord {
  clearedSizes: BattleSize[];
  bestScore: number;
  bestTurns?: number;
  wins: number;
  attempts: number;
  clearedDifficulties: BattleDifficulty[];
}

export type AdventureRecoveryMode = 'full-rest' | 'scarce-supplies';
export type RunStatus = 'active' | 'failed' | 'completed';

export interface AdventureRun {
  id: string;
  seed: number;
  gymOrder: string[];
  gymIndex: number;
  opponentSize: 3 | 6;
  recoveryMode: AdventureRecoveryMode;
  battleDifficulty: BattleDifficulty;
  levelBenchmark: number;
  roster: BattlePokemon[];
  status: RunStatus;
  score: number;
  startedAt: string;
}

export interface TournamentEntrant {
  id: string;
  name: string;
  rating: number;
  isPlayer?: boolean;
  signatureTeamIds: string[];
  aceId?: string;
  teamRating: number;
  themeColor: string;
}

export interface TournamentMatch {
  id: string;
  entrantAId: string;
  entrantBId: string;
  winnerId?: string;
  isPlayerMatch: boolean;
}

export interface TournamentRun {
  id: string;
  seed: number;
  entrants: TournamentEntrant[];
  rounds: TournamentMatch[][];
  currentRound: number;
  status: 'active' | 'eliminated' | 'champion';
  startedAt: string;
  battleDifficulty: BattleDifficulty;
}

export interface BattleHistoryEntry extends BattleResult {
  savedAt: string;
  mode: 'gym' | 'adventure' | 'tournament';
  targetId: string;
  battleSize: number;
  difficulty: BattleDifficulty;
  playerBenchmark: number;
  opponentLevelMin: number;
  opponentLevelMax: number;
}

export interface CampaignProgress {
  version: 3;
  settings: {
    battleDifficulty: BattleDifficulty;
  };
  badges: string[];
  gymRecords: Record<string, GymRecord>;
  adventure: {
    activeRun?: AdventureRun;
    archivedRuns: AdventureRun[];
    completions: number;
    standardCompletions: number;
    hardCompletions: number;
    bestScore: number;
  };
  tournament: {
    activeRun?: TournamentRun;
    championships: number;
    entries: number;
    archivedRuns: TournamentRun[];
  };
  battleResults: BattleHistoryEntry[];
}
