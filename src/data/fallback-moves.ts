import type { MoveData } from '../domain/types';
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
  return `${typeLabel(move.type)} · ${move.category === 'physical' ? '物理' : '特殊'} · 威力 ${move.power}`;
}
