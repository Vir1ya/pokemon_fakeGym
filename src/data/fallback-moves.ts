import type { BattleStat, BattleStatus, MoveData } from '../domain/types';
import { normalizeType, typeLabel } from './type-chart';

const fallbackByType: Record<string, { id: string; name: string; power: number; category: 'physical' | 'special' }> = {
  normal: { id: 'fallback-tackle', name: '冲撞', power: 40, category: 'physical' },
  fire: { id: 'fallback-fire', name: '小火花', power: 40, category: 'special' },
  water: { id: 'fallback-water', name: '水枪', power: 40, category: 'special' },
  electric: { id: 'fallback-electric', name: '电击', power: 40, category: 'special' },
  grass: { id: 'fallback-grass', name: '藤鞭', power: 45, category: 'physical' },
  ice: { id: 'fallback-ice', name: '冰冻光束', power: 50, category: 'special' },
  fighting: { id: 'fallback-fighting', name: '空手劈', power: 45, category: 'physical' },
  poison: { id: 'fallback-poison', name: '毒针', power: 35, category: 'physical' },
  ground: { id: 'fallback-ground', name: '掷泥', power: 40, category: 'special' },
  flying: { id: 'fallback-flying', name: '翅膀攻击', power: 60, category: 'physical' },
  psychic: { id: 'fallback-psychic', name: '念力', power: 50, category: 'special' },
  bug: { id: 'fallback-bug', name: '虫咬', power: 45, category: 'physical' },
  rock: { id: 'fallback-rock', name: '落石', power: 50, category: 'physical' },
  ghost: { id: 'fallback-ghost', name: '舌舔', power: 30, category: 'physical' },
  dragon: { id: 'fallback-dragon', name: '龙息', power: 60, category: 'special' },
  dark: { id: 'fallback-dark', name: '咬住', power: 60, category: 'physical' },
  steel: { id: 'fallback-steel', name: '金属爪', power: 50, category: 'physical' },
  fairy: { id: 'fallback-fairy', name: '妖精之风', power: 40, category: 'special' },
};

export function fallbackMove(type = 'normal', slot = 0): MoveData {
  const normalized = normalizeType(type);
  const base = fallbackByType[normalized] ?? fallbackByType.normal;
  return {
    id: `${base.id}-${slot}`,
    displayName: base.name,
    type: normalized,
    power: base.power,
    accuracy: 100,
    category: base.category,
    priority: 0,
    source: 'fallback',
  };
}

export function fillMoves(moves: MoveData[], types: string[]): MoveData[] {
  const result = [...moves];
  const primaryType = normalizeType(types[0] ?? 'normal');
  let slot = 0;
  while (result.length < 4) {
    const candidate = fallbackMove(slot % 2 === 0 ? primaryType : 'normal', slot);
    if (!result.some((move) => move.id === candidate.id)) result.push(candidate);
    slot += 1;
  }
  return result.slice(0, 4);
}

export function moveSummary(move: MoveData): string {
  if (move.category === 'status') return `${typeLabel(move.type)} · 变化`;
  return `${typeLabel(move.type)} · ${move.category === 'physical' ? '物理' : '特殊'} · 威力 ${move.power}`;
}

const statusEffectLabels: Record<BattleStatus, string> = {
  burn: '灼伤', poison: '中毒', paralysis: '麻痹', sleep: '睡眠', freeze: '冰冻',
};

const statEffectLabels: Record<BattleStat, string> = {
  attack: '攻击', defense: '防御', specialAttack: '特攻', specialDefense: '特防',
  speed: '速度', accuracy: '命中', evasion: '闪避',
};

export function moveEffectSummary(
  move: Pick<MoveData, 'category'> & Partial<Pick<MoveData, 'description' | 'power' | 'accuracy' | 'effect'>>,
): string {
  const parts: string[] = [];
  if (move.category === 'status') parts.push('变化招式，不直接造成伤害');
  else parts.push(`${move.power === undefined ? '造成' : `造成威力 ${move.power} 的`}${move.category === 'physical' ? '物理' : '特殊'}伤害`);
  const effect = move.effect;
  if (effect?.status) {
    const target = effect.statusTarget === 'self' ? '自身' : '目标';
    parts.push(`${effect.statusChance ?? 100}% 概率使${target}${statusEffectLabels[effect.status]}`);
  }
  if (effect?.healing) parts.push(`恢复自身最大 HP 的 ${effect.healing}%`);
  if (effect?.drain && effect.drain > 0) parts.push(`恢复所造成伤害的 ${effect.drain}%`);
  if (effect?.drain && effect.drain < 0) parts.push(`承受所造成伤害 ${Math.abs(effect.drain)}% 的反作用力`);
  if ((effect?.maxHits ?? 1) > 1) parts.push(`连续命中 ${effect?.minHits ?? 2}～${effect?.maxHits ?? 2} 次`);
  if (effect?.flinchChance) parts.push(`${effect.flinchChance}% 概率使目标畏缩`);
  for (const change of effect?.statChanges ?? []) {
    const target = change.target === 'self' ? '自身' : '目标';
    const direction = change.stages > 0 ? '提高' : '降低';
    const chance = change.chance < 100 ? `${change.chance}% 概率` : '';
    parts.push(`${chance}${direction}${target}${statEffectLabels[change.stat]} ${Math.abs(change.stages)} 级`);
  }
  if (move.accuracy !== undefined) parts.push(`命中率 ${move.accuracy}%`);
  return `${parts.join('；')}。`;
}
