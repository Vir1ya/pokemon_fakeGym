import { fillMoves } from '../data/fallback-moves';
import { normalizeType } from '../data/type-chart';
import type {
  BattleStat, BattleStatus, MoveData, MoveEffect, MoveOptionsResponse, PokemonBattleRole,
  TrainingPokemonResponse,
} from '../domain/types';

const API_ROOT = 'https://pokeapi.co/api/v2';
const VERSION_GROUPS = [
  'scarlet-violet', 'sword-shield', 'ultra-sun-ultra-moon',
  'omega-ruby-alpha-sapphire', 'black-2-white-2',
] as const;

interface PokeApiMoveReference {
  move: { name: string; url: string };
  version_group_details: Array<{
    level_learned_at: number;
    move_learn_method: { name: string };
    version_group: { name: string };
  }>;
}

interface PokeApiPokemon {
  id?: number;
  name?: string;
  moves: PokeApiMoveReference[];
  types?: Array<{ slot: number; type: { name: string } }>;
  stats?: Array<{ base_stat: number; stat: { name: string } }>;
  sprites?: {
    other?: {
      'official-artwork'?: { front_default?: string | null };
      showdown?: { front_default?: string | null };
    };
  };
}

interface PokeApiSpecies {
  names?: Array<{ name: string; language: { name: string } }>;
}

interface PokeApiList {
  results?: Array<{ name: string; url: string }>;
}

interface PokeApiMove {
  name: string;
  power: number | null;
  accuracy: number | null;
  priority: number;
  type: { name: string };
  damage_class: { name: string } | null;
  effect_chance?: number | null;
  target?: { name: string } | null;
  meta?: {
    ailment?: { name: string } | null;
    category?: { name: string } | null;
    ailment_chance?: number;
    healing?: number;
    drain?: number;
    flinch_chance?: number;
    stat_chance?: number;
    min_hits?: number | null;
    max_hits?: number | null;
  } | null;
  stat_changes?: Array<{ change: number; stat: { name: string } }>;
  names?: Array<{ name: string; language: { name: string } }>;
  flavor_text_entries?: Array<{ flavor_text: string; language: { name: string } }>;
  effect_entries?: Array<{ effect: string; short_effect: string; language: { name: string } }>;
}

export type JsonFetcher = (url: string) => Promise<unknown>;

export async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`宝可梦资料请求失败：HTTP ${response.status}`);
  return response.json();
}

function isSimplifiedChinese(language: string): boolean {
  return ['zh-hans', 'zh-cn'].includes(language.toLowerCase());
}

function isTraditionalChinese(language: string): boolean {
  return ['zh-hant', 'zh-tw'].includes(language.toLowerCase());
}

function cleanLocalizedText(value: string | undefined): string | undefined {
  const cleaned = value?.replace(/[\n\r\f]+/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned || undefined;
}

function displayName(move: PokeApiMove): string {
  return move.names?.find((name) => isSimplifiedChinese(name.language.name))?.name ??
    move.names?.find((name) => isTraditionalChinese(name.language.name))?.name ??
    move.name.split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
}

function localizedDescription(move: PokeApiMove): string | undefined {
  const flavor = move.flavor_text_entries?.find((entry) => isSimplifiedChinese(entry.language.name)) ??
    move.flavor_text_entries?.find((entry) => isTraditionalChinese(entry.language.name));
  if (flavor) return cleanLocalizedText(flavor.flavor_text);
  const effect = move.effect_entries?.find((entry) => isSimplifiedChinese(entry.language.name)) ??
    move.effect_entries?.find((entry) => isTraditionalChinese(entry.language.name));
  return cleanLocalizedText(effect?.short_effect ?? effect?.effect);
}

function localizedResourceName(names: PokeApiSpecies['names'], fallback: string): string {
  return names?.find((name) => isSimplifiedChinese(name.language.name))?.name ??
    names?.find((name) => isTraditionalChinese(name.language.name))?.name ?? fallback;
}

const statusNames: Record<string, BattleStatus> = {
  burn: 'burn', poison: 'poison', 'badly-poisoned': 'poison', paralysis: 'paralysis', sleep: 'sleep', freeze: 'freeze',
};

const selfStatMoveIds = new Set([
  'close-combat', 'superpower', 'overheat', 'draco-meteor', 'leaf-storm', 'psycho-boost',
  'v-create', 'hammer-arm', 'ice-hammer', 'fleur-cannon', 'make-it-rain', 'headlong-rush',
  'armor-cannon', 'scale-shot', 'clangorous-soul',
]);

const statNames: Record<string, BattleStat> = {
  attack: 'attack', defense: 'defense', 'special-attack': 'specialAttack',
  'special-defense': 'specialDefense', speed: 'speed', accuracy: 'accuracy', evasion: 'evasion',
};

function effectFromPokeApi(move: PokeApiMove): MoveEffect | undefined {
  const meta = move.meta;
  const effect: MoveEffect = {};
  const status = statusNames[meta?.ailment?.name ?? ''];
  if (status) {
    effect.status = status;
    effect.statusTarget = move.target?.name === 'user' ? 'self' : 'opponent';
    effect.statusChance = Math.max(0, meta?.ailment_chance || move.effect_chance || (move.damage_class?.name === 'status' ? 100 : 0));
  }
  if ((meta?.healing ?? 0) > 0) effect.healing = meta?.healing;
  if (meta?.drain) effect.drain = meta.drain;
  if ((meta?.flinch_chance ?? 0) > 0) effect.flinchChance = meta?.flinch_chance;
  if (meta?.min_hits) effect.minHits = meta.min_hits;
  if (meta?.max_hits) effect.maxHits = meta.max_hits;
  const category = meta?.category?.name ?? '';
  const selfTarget = move.target?.name === 'user' || category === 'damage+raise' || selfStatMoveIds.has(move.name);
  const statChance = Math.max(0, meta?.stat_chance || move.effect_chance || (move.damage_class?.name === 'status' ? 100 : 0));
  const statChanges = (move.stat_changes ?? []).flatMap((change) => {
    const stat = statNames[change.stat.name];
    if (!stat || !change.change) return [];
    const target = selfTarget || (change.change > 0 && !move.target?.name.includes('opponent')) ? 'self' : 'opponent';
    return [{ stat, stages: change.change, target, chance: statChance || 100 } as const];
  });
  if (statChanges.length) effect.statChanges = statChanges;
  return Object.keys(effect).length ? effect : undefined;
}

export function moveFromPokeApi(move: PokeApiMove, learnedAt: number, learnMethod = 'level-up'): MoveData | null {
  if (!move.damage_class || !['physical', 'special', 'status'].includes(move.damage_class.name)) return null;
  const category = move.damage_class.name as MoveData['category'];
  const effect = effectFromPokeApi(move);
  if (category !== 'status' && !move.power) return null;
  if (category === 'status' && !effect) return null;
  return {
    id: move.name,
    displayName: displayName(move),
    description: localizedDescription(move),
    type: normalizeType(move.type.name),
    power: move.power ?? 0,
    accuracy: move.accuracy ?? 100,
    category,
    priority: move.priority,
    learnedAt,
    learnMethod,
    effect,
    source: 'pokeapi',
  };
}

const learnMethodPriority: Record<string, number> = { 'level-up': 0, machine: 1, tutor: 2, egg: 3 };

function selectVersionGroup(moves: PokeApiMoveReference[]): string | undefined {
  const counts = VERSION_GROUPS.map((versionGroup) => ({
    versionGroup,
    count: moves.reduce((total, reference) => total + Number(reference.version_group_details.some((detail) =>
      detail.version_group.name === versionGroup && detail.move_learn_method.name in learnMethodPriority,
    )), 0),
  }));
  return counts.find(({ count }) => count >= 4)?.versionGroup ?? counts.sort((a, b) => b.count - a.count)[0]?.versionGroup;
}

function moveValue(move: MoveData, types: string[]): number {
  const stab = types.map(normalizeType).includes(normalizeType(move.type)) ? 24 : 0;
  const damage = move.category === 'status' ? 0 : move.power * move.accuracy / 100;
  const effect = move.effect;
  const utility = (effect?.status ? 28 : 0) + (effect?.healing ?? 0) * 0.6 +
    (effect?.statChanges?.reduce((sum, change) => sum + Math.abs(change.stages) * 9, 0) ?? 0) +
    (effect?.flinchChance ?? 0) * 0.15;
  return stab + damage + utility;
}

function diverseMovePool(moves: MoveData[], types: string[], limit = 12): MoveData[] {
  const ranked = [...moves].sort((a, b) => moveValue(b, types) - moveValue(a, types));
  const result: MoveData[] = [];
  const usedTypes = new Set<string>();
  for (const move of ranked) {
    const type = normalizeType(move.type);
    if (!usedTypes.has(type)) {
      result.push(move);
      usedTypes.add(type);
      if (result.length >= limit) return result;
    }
  }
  for (const move of ranked) {
    if (!result.some((candidate) => candidate.id === move.id)) result.push(move);
    if (result.length >= limit) break;
  }
  return result;
}

export async function loadMoveOptions(
  pokedexNo: number,
  level: number,
  types: string[],
  fetcher: JsonFetcher = fetchJson,
): Promise<MoveOptionsResponse> {
  try {
    const pokemon = await fetcher(`${API_ROOT}/pokemon/${pokedexNo}`) as PokeApiPokemon;
    const versionGroup = selectVersionGroup(pokemon.moves ?? []);
    const safeLevel = Math.max(1, Math.min(100, level));
    const eligible = new Map<string, { learnedAt: number; learnMethod: string; priority: number }>();
    for (const reference of pokemon.moves) {
      const detail = reference.version_group_details
        .filter((item) => item.version_group.name === versionGroup)
        .filter((item) => item.move_learn_method.name in learnMethodPriority)
        .filter((item) => item.move_learn_method.name !== 'level-up' || item.level_learned_at <= safeLevel)
        .sort((a, b) => {
          const method = learnMethodPriority[a.move_learn_method.name] - learnMethodPriority[b.move_learn_method.name];
          return method || b.level_learned_at - a.level_learned_at;
        })[0];
      if (detail) eligible.set(reference.move.url, {
        learnedAt: detail.level_learned_at, learnMethod: detail.move_learn_method.name,
        priority: learnMethodPriority[detail.move_learn_method.name],
      });
    }

    const references = [...eligible.entries()].sort((a, b) => a[1].priority - b[1].priority || b[1].learnedAt - a[1].learnedAt);
    const usable: MoveData[] = [];
    for (let offset = 0; offset < Math.min(references.length, 60) && usable.length < 18; offset += 10) {
      const batch = references.slice(offset, offset + 10);
      const moves = await Promise.all(batch.map(async ([url, learning]) => {
        try {
          const detail = await fetcher(url) as PokeApiMove;
          return moveFromPokeApi(detail, learning.learnedAt, learning.learnMethod);
        } catch {
          return null;
        }
      }));
      usable.push(...moves.filter((move): move is MoveData => move !== null));
    }
    const options = diverseMovePool(usable, types);
    const selected = fillMoves(options.slice(0, 4), types);
    const presented = options.length >= 4 ? options : selected;
    const artworkUrl = pokemon.sprites?.other?.['official-artwork']?.front_default ??
      pokemon.sprites?.other?.showdown?.front_default ?? undefined;
    const source: MoveOptionsResponse['source'] = usable.length === 0
      ? 'fallback'
      : presented.some((move) => move.source === 'fallback') ? 'mixed' : 'pokeapi';
    return { options: presented, defaults: selected.map((move) => move.id), source, artworkUrl };
  } catch {
    const fallback = fillMoves([], types);
    return { options: fallback, defaults: fallback.map((move) => move.id), source: 'fallback' };
  }
}

function trainingRole(stats: PokeApiPokemon['stats']): PokemonBattleRole {
  const values = new Map((stats ?? []).map((item) => [item.stat.name, item.base_stat]));
  const attack = values.get('attack') ?? 70;
  const specialAttack = values.get('special-attack') ?? 70;
  if (attack >= specialAttack * 1.1) return 'physical';
  if (specialAttack >= attack * 1.1) return 'special';
  return 'balanced';
}

function pokemonIdFromUrl(url: string): number | undefined {
  const match = url.match(/\/(\d+)\/?$/);
  return match ? Number(match[1]) : undefined;
}

function seededShuffle<T>(items: T[], seed: number): T[] {
  const result = [...items];
  let value = seed >>> 0;
  const random = () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

export async function loadTrainingPokemon(
  query: string | number, level: number, fetcher: JsonFetcher = fetchJson,
): Promise<TrainingPokemonResponse> {
  const normalizedQuery = String(query).trim().toLowerCase().replace(/\s+/g, '-');
  if (!normalizedQuery || !/^[a-z0-9-]+$/.test(normalizedQuery)) throw new Error('请输入全国图鉴编号或 PokeAPI 英文名称');
  const pokemon = await fetcher(`${API_ROOT}/pokemon/${encodeURIComponent(normalizedQuery)}`) as PokeApiPokemon;
  if (!pokemon.id || !pokemon.name) throw new Error('PokeAPI 返回的宝可梦资料不完整');
  const species = await fetcher(`${API_ROOT}/pokemon-species/${pokemon.id}`) as PokeApiSpecies;
  const types = [...(pokemon.types ?? [])].sort((a, b) => a.slot - b.slot).map((item) => normalizeType(item.type.name));
  if (!types.length) throw new Error('PokeAPI 未返回该宝可梦的属性');
  const moves = await loadMoveOptions(pokemon.id, level, types, fetcher);
  const speed = pokemon.stats?.find((item) => item.stat.name === 'speed')?.base_stat ?? 70;
  return {
    profile: {
      pokedexNo: pokemon.id,
      name: localizedResourceName(species.names, pokemon.name),
      types,
      spriteUrl: moves.artworkUrl,
      battleRole: trainingRole(pokemon.stats),
      speedBias: speed - 70,
    },
    moves,
  };
}

export async function loadRandomTrainingTeam(
  count: number, levels: number[], seed: number, fetcher: JsonFetcher = fetchJson,
): Promise<TrainingPokemonResponse[]> {
  if (![1, 3, 6].includes(count) || levels.length !== count) throw new Error('训练场随机队伍规模无效');
  const catalog = await fetcher(`${API_ROOT}/pokemon-species?limit=2000`) as PokeApiList;
  const candidates = (catalog.results ?? []).flatMap((item) => {
    const id = pokemonIdFromUrl(item.url);
    return id ? [{ id, name: item.name }] : [];
  });
  if (candidates.length < count) throw new Error('PokeAPI 宝可梦目录不可用');
  const selected = seededShuffle(candidates, seed).slice(0, count);
  const team = await Promise.all(selected.map((item, index) => loadTrainingPokemon(item.id, levels[index], fetcher)));
  return team.map((item, index) => {
    const shuffled = seededShuffle(item.moves.options, (seed ^ ((index + 1) * 2654435761)) >>> 0);
    const chosen = fillMoves(shuffled.slice(0, 4), item.profile.types);
    return {
      ...item,
      moves: { ...item.moves, options: chosen, defaults: chosen.map((move) => move.id) },
    };
  });
}
