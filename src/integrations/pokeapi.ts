import { fillMoves } from '../data/fallback-moves';
import { normalizeType } from '../data/type-chart';
import type { MoveData, MoveOptionsResponse } from '../domain/types';

const API_ROOT = 'https://pokeapi.co/api/v2';
const VERSION_GROUP = 'scarlet-violet';

interface PokeApiMoveReference {
  move: { name: string; url: string };
  version_group_details: Array<{
    level_learned_at: number;
    move_learn_method: { name: string };
    version_group: { name: string };
  }>;
}

interface PokeApiPokemon {
  moves: PokeApiMoveReference[];
  sprites?: {
    other?: {
      'official-artwork'?: { front_default?: string | null };
      showdown?: { front_default?: string | null };
    };
  };
}

interface PokeApiMove {
  name: string;
  power: number | null;
  accuracy: number | null;
  priority: number;
  type: { name: string };
  damage_class: { name: string } | null;
  names?: Array<{ name: string; language: { name: string } }>;
}

export type JsonFetcher = (url: string) => Promise<unknown>;

export async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`宝可梦资料请求失败：HTTP ${response.status}`);
  return response.json();
}

function displayName(move: PokeApiMove): string {
  return move.names?.find((name) => name.language.name === 'zh-Hans')?.name ??
    move.names?.find((name) => name.language.name === 'zh-Hant')?.name ??
    move.name.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
}

export function moveFromPokeApi(move: PokeApiMove, learnedAt: number): MoveData | null {
  if (!move.power || !move.damage_class || !['physical', 'special'].includes(move.damage_class.name)) return null;
  return {
    id: move.name,
    displayName: displayName(move),
    type: normalizeType(move.type.name),
    power: move.power,
    accuracy: move.accuracy ?? 100,
    category: move.damage_class.name as 'physical' | 'special',
    priority: move.priority,
    learnedAt,
    source: 'pokeapi',
  };
}

export async function loadMoveOptions(
  pokedexNo: number,
  level: number,
  types: string[],
  fetcher: JsonFetcher = fetchJson,
): Promise<MoveOptionsResponse> {
  try {
    const pokemon = await fetcher(`${API_ROOT}/pokemon/${pokedexNo}`) as PokeApiPokemon;
    const eligible = new Map<string, number>();
    for (const reference of pokemon.moves) {
      const detail = reference.version_group_details
        .filter((item) => item.version_group.name === VERSION_GROUP && item.move_learn_method.name === 'level-up')
        .filter((item) => item.level_learned_at <= level)
        .sort((a, b) => b.level_learned_at - a.level_learned_at)[0];
      if (detail) eligible.set(reference.move.url, detail.level_learned_at);
    }

    const references = [...eligible.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
    const moves = await Promise.all(references.map(async ([url, learnedAt]) => {
      const detail = await fetcher(url) as PokeApiMove;
      return moveFromPokeApi(detail, learnedAt);
    }));
    const usable = moves.filter((move): move is MoveData => move !== null);
    const options = usable.slice(0, 8);
    const selected = fillMoves(options.slice(0, 4), types);
    const artworkUrl = pokemon.sprites?.other?.['official-artwork']?.front_default ??
      pokemon.sprites?.other?.showdown?.front_default ?? undefined;
    return { options: options.length >= 4 ? options : selected, defaults: selected.map((move) => move.id), source: 'pokeapi', artworkUrl };
  } catch {
    const fallback = fillMoves([], types);
    return { options: fallback, defaults: fallback.map((move) => move.id), source: 'fallback' };
  }
}
