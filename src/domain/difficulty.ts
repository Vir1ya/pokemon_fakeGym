import type { BattleDifficulty, BattlePokemon, PokemonBattleRole, Stats } from './types';

export interface OpponentLevelRange {
  min: number;
  max: number;
}

const difficultyConfig: Record<BattleDifficulty, { low: number; high: number }> = {
  easy: { low: -10, high: -8 },
  normal: { low: 5, high: 8 },
  master: { low: 10, high: 15 },
};

export function calculateTeamBenchmark(teamOrLevels: BattlePokemon[] | number[]): number {
  const levels = teamOrLevels
    .map((item) => typeof item === 'number' ? item : item.level)
    .filter(Number.isFinite)
    .map((level) => Math.max(1, Math.min(100, level)))
    .sort((a, b) => a - b);
  if (!levels.length) return 1;
  const middle = Math.floor(levels.length / 2);
  const median = levels.length % 2 ? levels[middle] : (levels[middle - 1] + levels[middle]) / 2;
  return Math.max(1, Math.round(levels[levels.length - 1] * 0.7 + median * 0.3));
}

export function opponentLevelRange(benchmark: number, difficulty: BattleDifficulty): OpponentLevelRange {
  const config = difficultyConfig[difficulty];
  const safeBenchmark = Math.max(1, Math.min(100, Number.isFinite(benchmark) ? benchmark : 1));
  return {
    min: Math.max(1, Math.round(safeBenchmark + config.low)),
    max: Math.max(1, Math.round(safeBenchmark + config.high)),
  };
}

export function distributeOpponentLevels(benchmark: number, difficulty: BattleDifficulty, count: number): number[] {
  const range = opponentLevelRange(benchmark, difficulty);
  if (count <= 1) return [Math.round((range.min + range.max) / 2)];
  return Array.from({ length: count }, (_, index) => Math.round(range.min + (range.max - range.min) * index / (count - 1)));
}

function roleMultipliers(role: PokemonBattleRole | undefined): { attack: number; specialAttack: number } {
  if (role === 'physical') return { attack: 1.15, specialAttack: 0.85 };
  if (role === 'special') return { attack: 0.85, specialAttack: 1.15 };
  return { attack: 1, specialAttack: 1 };
}

export function opponentStats(level: number, role: PokemonBattleRole | undefined, speedBias = 0, aceBoost = 0): Stats {
  const boost = 1 + Math.max(0, Math.min(0.05, aceBoost));
  const baseHp = 65 + 1.45 * level;
  const baseStat = 42 + 1.25 * level;
  const roleBoost = roleMultipliers(role);
  return {
    hp: Math.round(baseHp * boost),
    attack: Math.round(baseStat * roleBoost.attack * boost),
    defense: Math.round(baseStat * boost),
    specialAttack: Math.round(baseStat * roleBoost.specialAttack * boost),
    specialDefense: Math.round(baseStat * boost),
    speed: Math.max(1, Math.round((20 + level + speedBias) * boost)),
  };
}

export function scaleOpponentTeam(
  templates: BattlePokemon[], benchmark: number, difficulty: BattleDifficulty,
): { team: BattlePokemon[]; range: OpponentLevelRange } {
  const levels = distributeOpponentLevels(benchmark, difficulty, templates.length);
  const team = templates.map((template, index) => {
    const level = levels[index];
    const aceBoost = templates.length <= 1 ? 0.05 : 0.05 * index / (templates.length - 1);
    const stats = opponentStats(level, template.battleRole, template.speedBias ?? 0, aceBoost);
    return {
      ...template,
      level,
      stats,
      maxHp: stats.hp,
      hp: stats.hp,
      moves: template.moves.map((move) => ({ ...move })),
    };
  });
  return { team, range: { min: Math.min(...levels), max: Math.max(...levels) } };
}

export const battleDifficultyLabels: Record<BattleDifficulty, string> = {
  easy: '小白训练家',
  normal: '资深训练家',
  master: '贝壳梦大师',
};
