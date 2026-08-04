import { opponentStats } from '../domain/difficulty';
import type { BattlePokemon, BattleSize, GymConfig, MoveData, MoveEffect, TournamentEntrant } from '../domain/types';

interface SpeciesSpec {
  no: number;
  name: string;
  types: string[];
  style?: 'physical' | 'special' | 'balanced';
  speed?: number;
}

interface GymSpec {
  id: string;
  name: string;
  badgeName: string;
  type: string;
  accent: string;
  description: string;
  species: SpeciesSpec[];
}

const moveNames: Record<string, [string, string]> = {
  rock: ['岩崩', '力量宝石'], water: ['水之波动', '水流尾'], electric: ['十万伏特', '雷电拳'],
  grass: ['能量球', '种子炸弹'], poison: ['污泥炸弹', '毒击'], psychic: ['精神强念', '意念头锤'],
  ice: ['冰冻光束', '冰柱坠击'], dragon: ['龙之波动', '龙爪'], ground: ['大地之力', '重踏'],
  flying: ['空气斩', '燕返'], ghost: ['暗影球', '暗影爪'], dark: ['恶之波动', '咬碎'],
  fighting: ['波导弹', '劈瓦'], steel: ['加农光炮', '铁头'], bug: ['虫鸣', '十字剪'],
  fairy: ['魔法闪耀', '嬉闹'], normal: ['高速星星', '猛撞'], fire: ['喷射火焰', '火焰拳'],
};

function gymMove(
  id: string, name: string, type: string, power: number, category: MoveData['category'], accuracy = 100, effect?: MoveEffect,
): MoveData {
  return { id, displayName: name, type, power, accuracy, category, priority: 0, effect, source: 'gym' };
}

function gymUtilityMove(gymId: string, spec: SpeciesSpec, themeType: string): MoveData {
  const id = `${gymId}-${spec.no}-utility`;
  const utilityByType: Record<string, MoveData> = {
    rock: gymMove(id, '岩石打磨', 'rock', 0, 'status', 100, { statChanges: [{ stat: 'speed', stages: 2, target: 'self', chance: 100 }] }),
    water: gymMove(id, '水流环', 'water', 0, 'status', 100, { healing: 35 }),
    electric: gymMove(id, '电磁波', 'electric', 0, 'status', 90, { status: 'paralysis', statusChance: 100 }),
    grass: gymMove(id, '光合作用', 'grass', 0, 'status', 100, { healing: 50 }),
    poison: gymMove(id, '剧毒', 'poison', 0, 'status', 90, { status: 'poison', statusChance: 100 }),
    psychic: gymMove(id, '冥想', 'psychic', 0, 'status', 100, { statChanges: [
      { stat: 'specialAttack', stages: 1, target: 'self', chance: 100 },
      { stat: 'specialDefense', stages: 1, target: 'self', chance: 100 },
    ] }),
    ice: gymMove(id, '冰冻之风', 'ice', 55, 'special', 95, { statChanges: [{ stat: 'speed', stages: -1, target: 'opponent', chance: 100 }] }),
    dragon: gymMove(id, '龙之舞', 'dragon', 0, 'status', 100, { statChanges: [
      { stat: 'attack', stages: 1, target: 'self', chance: 100 },
      { stat: 'speed', stages: 1, target: 'self', chance: 100 },
    ] }),
  };
  return utilityByType[themeType] ?? gymMove(id, '自我激励', 'normal', 0, 'status', 100, {
    statChanges: [{ stat: spec.style === 'special' ? 'specialAttack' : 'attack', stages: 1, target: 'self', chance: 100 }],
  });
}

function makeMoves(gymId: string, spec: SpeciesSpec, themeType: string): MoveData[] {
  const primary = spec.types[0] ?? themeType;
  const secondary = spec.types[1] ?? themeType;
  const primaryNames = moveNames[primary] ?? moveNames.normal;
  const secondaryNames = moveNames[secondary] ?? moveNames.normal;
  const prefersPhysical = spec.style === 'physical';
  const prefersSpecial = spec.style === 'special';
  return [
    gymMove(`${gymId}-${spec.no}-primary`, primaryNames[prefersPhysical ? 1 : 0], primary, 80, prefersPhysical ? 'physical' : 'special', 95),
    gymMove(`${gymId}-${spec.no}-secondary`, secondaryNames[prefersSpecial ? 0 : 1], secondary, 75, prefersSpecial ? 'special' : 'physical', 95),
    gymMove(`${gymId}-${spec.no}-coverage`, moveNames[themeType]?.[prefersPhysical ? 1 : 0] ?? '猛撞', themeType, 70, prefersPhysical ? 'physical' : 'special'),
    gymUtilityMove(gymId, spec, themeType),
  ];
}

function makePokemon(gymId: string, themeType: string, spec: SpeciesSpec, slot: number): BattlePokemon {
  const level = 50;
  const speedBias = (spec.speed ?? 70) - 70;
  const stats = opponentStats(level, spec.style ?? 'balanced', speedBias);
  return {
    instanceId: `${gymId}-${slot}`,
    name: spec.name,
    level,
    types: [...spec.types],
    stats,
    maxHp: stats.hp,
    hp: stats.hp,
    spriteUrl: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${spec.no}.png`,
    moves: makeMoves(gymId, spec, themeType),
    battleRole: spec.style ?? 'balanced',
    speedBias,
  };
}

const gymSpecs: GymSpec[] = [
  { id: 'rock-wall', name: '岩壁试炼', badgeName: '磐石徽章', type: 'rock', accent: '#b28b48', description: '坚固防线与地面系夹击构成的第一道考验。', species: [
    { no: 74, name: '小拳石', types: ['rock', 'ground'], style: 'physical' }, { no: 95, name: '大岩蛇', types: ['rock', 'ground'], style: 'physical', speed: 45 },
    { no: 299, name: '朝北鼻', types: ['rock'], style: 'special' }, { no: 185, name: '树才怪', types: ['rock'], style: 'physical' },
    { no: 111, name: '独角犀牛', types: ['ground', 'rock'], style: 'physical' }, { no: 142, name: '化石翼龙', types: ['rock', 'flying'], style: 'physical', speed: 120 },
  ] },
  { id: 'tide-court', name: '潮汐水庭', badgeName: '潮汐徽章', type: 'water', accent: '#398bd1', description: '水流会从不同属性的缝隙中寻找突破口。', species: [
    { no: 54, name: '可达鸭', types: ['water'], style: 'special' }, { no: 120, name: '海星星', types: ['water'], style: 'special', speed: 90 },
    { no: 118, name: '角金鱼', types: ['water'], style: 'physical' }, { no: 72, name: '玛瑙水母', types: ['water', 'poison'], style: 'special' },
    { no: 130, name: '暴鲤龙', types: ['water', 'flying'], style: 'physical' }, { no: 131, name: '拉普拉斯', types: ['water', 'ice'], style: 'special' },
  ] },
  { id: 'volt-station', name: '雷鸣电站', badgeName: '雷鸣徽章', type: 'electric', accent: '#d9aa18', description: '高速精灵与电流压制会迫使挑战者迅速决策。', species: [
    { no: 25, name: '皮卡丘', types: ['electric'], style: 'special', speed: 95 }, { no: 81, name: '小磁怪', types: ['electric', 'steel'], style: 'special' },
    { no: 100, name: '霹雳电球', types: ['electric'], style: 'special', speed: 105 }, { no: 125, name: '电击兽', types: ['electric'], style: 'balanced', speed: 100 },
    { no: 180, name: '茸茸羊', types: ['electric'], style: 'special' }, { no: 26, name: '雷丘', types: ['electric'], style: 'special', speed: 115 },
  ] },
  { id: 'verdant-maze', name: '翠影迷宫', badgeName: '新芽徽章', type: 'grass', accent: '#55a653', description: '草与毒的组合擅长消耗，也暗藏突然爆发。', species: [
    { no: 43, name: '走路草', types: ['grass', 'poison'], style: 'special' }, { no: 69, name: '喇叭芽', types: ['grass', 'poison'], style: 'physical' },
    { no: 102, name: '蛋蛋', types: ['grass', 'psychic'], style: 'special' }, { no: 114, name: '蔓藤怪', types: ['grass'], style: 'special' },
    { no: 315, name: '毒蔷薇', types: ['grass', 'poison'], style: 'special' }, { no: 254, name: '蜥蜴王', types: ['grass'], style: 'special', speed: 120 },
  ] },
  { id: 'venom-lab', name: '紫雾实验室', badgeName: '紫雾徽章', type: 'poison', accent: '#9554a5', description: '复杂的复合属性让克制关系不再一目了然。', species: [
    { no: 23, name: '阿柏蛇', types: ['poison'], style: 'physical' }, { no: 109, name: '瓦斯弹', types: ['poison'], style: 'special' },
    { no: 88, name: '臭泥', types: ['poison'], style: 'physical' }, { no: 42, name: '大嘴蝠', types: ['poison', 'flying'], style: 'physical', speed: 100 },
    { no: 168, name: '阿利多斯', types: ['bug', 'poison'], style: 'physical' }, { no: 169, name: '叉字蝠', types: ['poison', 'flying'], style: 'physical', speed: 130 },
  ] },
  { id: 'mind-theater', name: '幻念剧场', badgeName: '心灵徽章', type: 'psychic', accent: '#d35d83', description: '高速特攻与多样化属性覆盖考验队伍的特防。', species: [
    { no: 63, name: '凯西', types: ['psychic'], style: 'special', speed: 90 }, { no: 96, name: '催眠貘', types: ['psychic'], style: 'special' },
    { no: 122, name: '魔墙人偶', types: ['psychic', 'fairy'], style: 'special' }, { no: 203, name: '麒麟奇', types: ['normal', 'psychic'], style: 'special' },
    { no: 196, name: '太阳伊布', types: ['psychic'], style: 'special', speed: 115 }, { no: 65, name: '胡地', types: ['psychic'], style: 'special', speed: 125 },
  ] },
  { id: 'frost-peak', name: '极光冰峰', badgeName: '极光徽章', type: 'ice', accent: '#62b8c8', description: '冰系精灵携带不同副属性，攻势凌厉而危险。', species: [
    { no: 220, name: '小山猪', types: ['ice', 'ground'], style: 'physical' }, { no: 215, name: '狃拉', types: ['dark', 'ice'], style: 'physical', speed: 115 },
    { no: 225, name: '信使鸟', types: ['ice', 'flying'], style: 'special' }, { no: 362, name: '冰鬼护', types: ['ice'], style: 'balanced' },
    { no: 478, name: '雪妖女', types: ['ice', 'ghost'], style: 'special', speed: 115 }, { no: 131, name: '拉普拉斯', types: ['water', 'ice'], style: 'special' },
  ] },
  { id: 'dragon-citadel', name: '天穹龙城', badgeName: '天穹徽章', type: 'dragon', accent: '#6260b8', description: '最终道馆以高强度龙系阵容检验完整队伍。', species: [
    { no: 147, name: '迷你龙', types: ['dragon'], style: 'balanced' }, { no: 148, name: '哈克龙', types: ['dragon'], style: 'special' },
    { no: 329, name: '超音波幼虫', types: ['ground', 'dragon'], style: 'special', speed: 100 }, { no: 334, name: '七夕青鸟', types: ['dragon', 'flying'], style: 'special' },
    { no: 372, name: '甲壳龙', types: ['dragon'], style: 'physical' }, { no: 149, name: '快龙', types: ['dragon', 'flying'], style: 'physical', speed: 95 },
  ] },
];

export const gyms: GymConfig[] = gymSpecs.map((spec, index) => {
  const opponents = spec.species.map((pokemon, slot) => makePokemon(spec.id, spec.type, pokemon, slot));
  return {
    id: spec.id, order: index + 1, name: spec.name, subtitle: `第 ${index + 1} 道馆 · ${spec.badgeName}`,
    description: spec.description, themeType: spec.type, badgeName: spec.badgeName, accent: spec.accent,
    opponent: opponents[5], opponents,
  };
});

export const starterGym = gyms[0];

export function gymById(id: string): GymConfig | undefined {
  return gyms.find((gym) => gym.id === id);
}

export function gymRoster(gym: GymConfig, size: BattleSize): BattlePokemon[] {
  if (size === 1) return [gym.opponent];
  if (size === 3) return [gym.opponents[0], gym.opponents[2], gym.opponents[5]];
  return gym.opponents.slice(0, 6);
}

const trainerNames = [
  '苍蓝猎手', '赤焰旅人', '森语学者', '银翼快手', '夜幕魔术师', '铁壁工匠', '星辉少女', '荒野巡游者',
  '深海领航员', '雷云工程师', '月桂培育家', '紫晶研究员', '雪原向导', '古龙收藏家', '晨曦骑士', '暮色舞者',
  '沙丘守望者', '霓虹歌手', '琥珀侦探', '白塔棋手', '虹桥画家', '黑曜拳师', '风铃诗人', '金冠挑战者',
];

export const tournamentTrainerPool: TournamentEntrant[] = trainerNames.map((name, index) => ({
  id: `npc-${index + 1}`, name, rating: 72 + index * 2,
  signatureTeamIds: (() => {
    const primary = index % gyms.length;
    const secondary = (index * 3 + 2) % gyms.length;
    const tertiary = (index * 5 + 5) % gyms.length;
    const candidates = [
      gyms[primary].opponents[5], gyms[primary].opponents[index % 5],
      gyms[secondary].opponents[(index + 1) % 6], gyms[secondary].opponents[(index + 4) % 6],
      gyms[tertiary].opponents[(index + 2) % 6], gyms[(tertiary + 3) % gyms.length].opponents[(index + 3) % 6],
      ...gyms.flatMap((gym) => gym.opponents),
    ];
    return [...new Set(candidates.map((pokemon) => pokemon.instanceId ?? ''))].filter(Boolean).slice(0, 6);
  })(),
  aceId: gyms[index % gyms.length].opponents[5].instanceId,
  teamRating: 70 + index * 2 + (index % 4),
  themeColor: gyms[index % gyms.length].accent,
}));

const tournamentPokemonCatalog = new Map(gyms.flatMap((gym) => gym.opponents).map((pokemon) => [pokemon.instanceId ?? '', pokemon]));

export function tournamentPokemonById(id: string): BattlePokemon | undefined {
  return tournamentPokemonCatalog.get(id);
}

export function tournamentTeam(trainerOrId: TournamentEntrant | string, _round = 0): BattlePokemon[] {
  const trainer = typeof trainerOrId === 'string'
    ? tournamentTrainerPool.find((candidate) => candidate.id === trainerOrId)
    : trainerOrId;
  if (!trainer) return [];
  return trainer.signatureTeamIds.map((id, slot) => {
    const source = tournamentPokemonCatalog.get(id);
    if (!source) throw new Error(`找不到大赛精灵资料：${id}`);
    return {
      ...source,
      instanceId: `${trainer.id}-${slot}`,
      stats: { ...source.stats },
      maxHp: source.maxHp,
      hp: source.maxHp,
      moves: source.moves.map((move) => ({ ...move })),
    };
  });
}
