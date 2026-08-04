import { effectiveness, normalizeType } from '../data/type-chart';
import { evaluateBattleAchievements } from './achievements';
import type {
  BattleAction, BattleActor, BattleAchievementStats, BattleControl, BattleEvent, BattleFrame, BattleFrameType,
  BattlePokemon, BattlePokemonSnapshot, BattleResolution, BattleResult, BattleState, BattleStat, BattleStatus,
  MoveData, ScoreBreakdown, StatStages,
} from './types';

const statusLabels: Record<BattleStatus, string> = {
  burn: '灼伤', poison: '中毒', paralysis: '麻痹', sleep: '睡眠', freeze: '冰冻',
};

const statLabels: Record<BattleStat, string> = {
  attack: '攻击', defense: '防御', specialAttack: '特攻', specialDefense: '特防',
  speed: '速度', accuracy: '命中', evasion: '闪避',
};

const emptyStages = (): StatStages => ({
  attack: 0, defense: 0, specialAttack: 0, specialDefense: 0, speed: 0, accuracy: 0, evasion: 0,
});

function cloneMove(move: MoveData): MoveData {
  return {
    ...move,
    effect: move.effect ? {
      ...move.effect,
      statChanges: move.effect.statChanges?.map((change) => ({ ...change })),
    } : undefined,
  };
}

export function cloneBattlePokemon(pokemon: BattlePokemon): BattlePokemon {
  return {
    ...pokemon,
    stats: { ...pokemon.stats },
    statStages: { ...emptyStages(), ...pokemon.statStages },
    moves: pokemon.moves.map(cloneMove),
  };
}

export function createBattleState(player: BattlePokemon | BattlePokemon[], opponent: BattlePokemon | BattlePokemon[]): BattleState {
  const playerTeam = (Array.isArray(player) ? player : [player]).map((pokemon, index) => ({
    ...cloneBattlePokemon(pokemon), instanceId: pokemon.instanceId ?? `player-${index}`,
  }));
  const opponentTeam = (Array.isArray(opponent) ? opponent : [opponent]).map((pokemon, index) => ({
    ...cloneBattlePokemon(pokemon), instanceId: pokemon.instanceId ?? `opponent-${index}`,
  }));
  if (!playerTeam.length || !opponentTeam.length) throw new Error('双方队伍都必须至少有一只精灵');
  return {
    turn: 0,
    player: playerTeam[0], opponent: opponentTeam[0], playerTeam, opponentTeam,
    activePlayerIndex: 0, activeOpponentIndex: 0, waitingForPlayerSwitch: false, waitingForOpponentSwitch: false,
    events: [], ended: false,
  };
}

function snapshotBattleState(state: BattleState): BattleState {
  const playerTeam = state.playerTeam.map(cloneBattlePokemon);
  const opponentTeam = state.opponentTeam.map(cloneBattlePokemon);
  return {
    ...state,
    playerTeam,
    opponentTeam,
    player: playerTeam[state.activePlayerIndex],
    opponent: opponentTeam[state.activeOpponentIndex],
    events: state.events.map((event) => ({ ...event })),
  };
}

function seededRandom(seed: number): { next: () => number; seed: number } {
  let value = seed >>> 0;
  return { seed: value, next: () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 0x100000000; } };
}

function stageMultiplier(stage = 0): number {
  const clamped = Math.max(-6, Math.min(6, stage));
  return clamped >= 0 ? (2 + clamped) / 2 : 2 / (2 - clamped);
}

function stagedStat(pokemon: BattlePokemon, stat: Exclude<BattleStat, 'accuracy' | 'evasion'>): number {
  let value = pokemon.stats[stat] * stageMultiplier(pokemon.statStages?.[stat]);
  if (stat === 'attack' && pokemon.status === 'burn') value *= 0.5;
  if (stat === 'speed' && pokemon.status === 'paralysis') value *= 0.5;
  return Math.max(1, value);
}

function attackStat(attacker: BattlePokemon, move: MoveData): number {
  return move.category === 'physical' ? stagedStat(attacker, 'attack') : stagedStat(attacker, 'specialAttack');
}

function defenseStat(defender: BattlePokemon, move: MoveData): number {
  return move.category === 'physical' ? stagedStat(defender, 'defense') : stagedStat(defender, 'specialDefense');
}

export function calculateDamage(
  attacker: BattlePokemon, defender: BattlePokemon, move: MoveData, random = 0.925, critical = false,
): { damage: number; effectiveness: number } {
  const multiplier = effectiveness(move.type, defender.types);
  if (move.category === 'status' || move.power <= 0 || multiplier === 0) return { damage: 0, effectiveness: multiplier };
  const base = Math.floor(((2 * attacker.level / 5 + 2) * move.power * attackStat(attacker, move) / Math.max(1, defenseStat(defender, move))) / 50) + 2;
  const stab = attacker.types.map(normalizeType).includes(normalizeType(move.type)) ? 1.5 : 1;
  const damage = Math.max(1, Math.floor(base * stab * multiplier * Math.max(0.85, Math.min(1, random)) * (critical ? 1.5 : 1)));
  return { damage, effectiveness: multiplier };
}

function moveUtility(move: MoveData, attacker: BattlePokemon, defender: BattlePokemon): number {
  const effect = move.effect;
  let score = move.category === 'status' ? 5 : calculateDamage(attacker, defender, move, 0.925).damage;
  if (effect?.status) {
    const statusTarget = effect.statusTarget === 'self' ? attacker : defender;
    if (!statusTarget.status && !immuneToStatus(statusTarget, effect.status)) score += 22 * ((effect.statusChance ?? 100) / 100);
  }
  if (effect?.healing && attacker.hp < attacker.maxHp) {
    const missingRatio = 1 - attacker.hp / Math.max(1, attacker.maxHp);
    score += effect.healing * missingRatio * 0.8;
  }
  score += (effect?.statChanges ?? []).reduce((total, change) => {
    const target = change.target === 'self' ? attacker : defender;
    const stage = target.statStages?.[change.stat] ?? 0;
    const benefit = change.target === 'self' ? change.stages : -change.stages;
    const useful = benefit > 0 ? (change.stages > 0 ? stage < 4 : stage > -4) : true;
    const value = Math.abs(change.stages) * 9 * change.chance / 100;
    return total + (useful ? Math.sign(benefit) * value : 0);
  }, 0);
  score += (effect?.flinchChance ?? 0) * 0.1;
  if ((effect?.maxHits ?? 1) > 1) score *= (((effect?.minHits ?? 2) + (effect?.maxHits ?? 2)) / 4);
  return score * move.accuracy / 100;
}

function chooseAiMove(state: BattleState, random: () => number): MoveData {
  const moves = state.opponent.moves;
  return moves
    .map((move) => ({ move, score: moveUtility(move, state.opponent, state.player) + random() * 3 }))
    .sort((a, b) => b.score - a.score)[0]?.move ?? moves[0];
}

function speedOrder(state: BattleState, playerMove: MoveData, opponentMove: MoveData, random: () => number): BattleActor[] {
  if (playerMove.priority !== opponentMove.priority) return playerMove.priority > opponentMove.priority ? ['player', 'opponent'] : ['opponent', 'player'];
  const playerSpeed = stagedStat(state.player, 'speed');
  const opponentSpeed = stagedStat(state.opponent, 'speed');
  if (playerSpeed !== opponentSpeed) return playerSpeed > opponentSpeed ? ['player', 'opponent'] : ['opponent', 'player'];
  return random() < 0.5 ? ['player', 'opponent'] : ['opponent', 'player'];
}

const frameDelays: Record<BattleFrameType, number> = {
  turn: 60, withdraw: 160, 'send-out': 190, move: 150, miss: 170, critical: 150, damage: 190,
  faint: 190, status: 170, heal: 170, stat: 160, residual: 180, skip: 170, result: 220,
};

function hasType(pokemon: BattlePokemon, type: string): boolean {
  return pokemon.types.map(normalizeType).includes(type);
}

function immuneToStatus(pokemon: BattlePokemon, status: BattleStatus): boolean {
  if (status === 'burn') return hasType(pokemon, 'fire');
  if (status === 'poison') return hasType(pokemon, 'poison') || hasType(pokemon, 'steel');
  if (status === 'paralysis') return hasType(pokemon, 'electric');
  if (status === 'freeze') return hasType(pokemon, 'ice');
  return false;
}

function resetVolatileState(pokemon: BattlePokemon): void {
  pokemon.statStages = emptyStages();
  pokemon.flinched = false;
}

export class BattleEngine {
  readonly seed: number;
  private readonly random: { next: () => number; seed: number };
  private lastOpponentVoluntarySwitchTurn = -2;
  private readonly revealedPlayerMoves = new Map<string, Map<string, MoveData>>();
  private readonly opponentControl: BattleControl;
  private readonly criticalChance: number;
  state: BattleState;

  constructor(
    player: BattlePokemon | BattlePokemon[], opponent: BattlePokemon | BattlePokemon[], seed = Date.now(),
    options: { opponentControl?: BattleControl; criticalChance?: number } = {},
  ) {
    this.seed = seed >>> 0;
    this.random = seededRandom(this.seed);
    this.opponentControl = options.opponentControl ?? 'ai';
    this.criticalChance = Math.max(0, Math.min(1, options.criticalChance ?? 1 / 24));
    this.state = createBattleState(player, opponent);
  }

  private frame(frames: BattleFrame[], type: BattleFrameType, event: BattleEvent): void {
    this.state.events.push(event);
    frames.push({
      type, state: snapshotBattleState(this.state), event: { ...event }, delayMs: frameDelays[type],
      actor: event.actor, attackerInstanceId: event.attackerInstanceId, targetInstanceId: event.targetInstanceId,
      hpBefore: event.hpBefore, hpAfter: event.hpAfter, fromInstanceId: event.fromInstanceId, toInstanceId: event.toInstanceId,
    });
  }

  private canAct(actor: BattleActor, frames: BattleFrame[]): boolean {
    const pokemon = actor === 'player' ? this.state.player : this.state.opponent;
    if (pokemon.flinched) {
      pokemon.flinched = false;
      this.frame(frames, 'skip', { type: 'skip', actor, targetInstanceId: pokemon.instanceId, message: `${pokemon.name} 畏缩了，无法行动！` });
      return false;
    }
    if (pokemon.status === 'sleep') {
      if ((pokemon.statusTurns ?? 1) > 0) {
        pokemon.statusTurns = Math.max(0, (pokemon.statusTurns ?? 1) - 1);
        this.frame(frames, 'skip', { type: 'skip', actor, targetInstanceId: pokemon.instanceId, message: `${pokemon.name} 正在睡觉。` });
        return false;
      }
      pokemon.status = undefined;
      this.frame(frames, 'status', { type: 'status', actor, targetInstanceId: pokemon.instanceId, message: `${pokemon.name} 醒过来了！` });
    }
    if (pokemon.status === 'freeze') {
      if (this.random.next() >= 0.2) {
        this.frame(frames, 'skip', { type: 'skip', actor, targetInstanceId: pokemon.instanceId, message: `${pokemon.name} 被冻住了，无法行动！` });
        return false;
      }
      pokemon.status = undefined;
      this.frame(frames, 'status', { type: 'status', actor, targetInstanceId: pokemon.instanceId, message: `${pokemon.name} 身上的冰融化了！` });
    }
    if (pokemon.status === 'paralysis' && this.random.next() < 0.25) {
      this.frame(frames, 'skip', { type: 'skip', actor, targetInstanceId: pokemon.instanceId, message: `${pokemon.name} 因麻痹而无法行动！` });
      return false;
    }
    return true;
  }

  private applyStatus(actor: BattleActor, target: BattlePokemon, status: BattleStatus, chance: number, frames: BattleFrame[]): void {
    if (target.status || immuneToStatus(target, status) || this.random.next() * 100 >= chance) return;
    target.status = status;
    target.statusTurns = status === 'sleep' ? 1 + Math.floor(this.random.next() * 3) : undefined;
    this.frame(frames, 'status', {
      type: 'status', actor, targetInstanceId: target.instanceId, targetName: target.name,
      message: `${target.name} 陷入了${statusLabels[status]}状态！`,
    });
  }

  private applyStatChanges(actor: BattleActor, attacker: BattlePokemon, defender: BattlePokemon, move: MoveData, frames: BattleFrame[]): void {
    for (const change of move.effect?.statChanges ?? []) {
      if (this.random.next() * 100 >= change.chance) continue;
      const target = change.target === 'self' ? attacker : defender;
      if (target.hp <= 0) continue;
      const before = target.statStages?.[change.stat] ?? 0;
      const after = Math.max(-6, Math.min(6, before + change.stages));
      if (before === after) continue;
      target.statStages = { ...emptyStages(), ...target.statStages, [change.stat]: after };
      const direction = change.stages > 0 ? '提高了' : '降低了';
      this.frame(frames, 'stat', {
        type: 'stat', actor, targetInstanceId: target.instanceId, targetName: target.name,
        message: `${target.name} 的${statLabels[change.stat]}${direction}！`,
      });
    }
  }

  private heal(actor: BattleActor, pokemon: BattlePokemon, amount: number, message: string, frames: BattleFrame[]): void {
    const hpBefore = pokemon.hp;
    pokemon.hp = Math.min(pokemon.maxHp, pokemon.hp + Math.max(0, Math.round(amount)));
    if (pokemon.hp === hpBefore) return;
    this.frame(frames, 'heal', {
      type: 'heal', actor, targetInstanceId: pokemon.instanceId, targetName: pokemon.name,
      hpBefore, hpAfter: pokemon.hp, message,
    });
  }

  private recoil(actor: BattleActor, pokemon: BattlePokemon, amount: number, frames: BattleFrame[]): void {
    const hpBefore = pokemon.hp;
    pokemon.hp = Math.max(0, pokemon.hp - Math.max(1, Math.round(amount)));
    const event: BattleEvent = {
      type: 'damage', actor, targetInstanceId: pokemon.instanceId, targetName: pokemon.name,
      damage: hpBefore - pokemon.hp, hpBefore, hpAfter: pokemon.hp,
      message: `${pokemon.name} 受到了 ${hpBefore - pokemon.hp} 点反作用力伤害！`,
    };
    this.frame(frames, 'damage', event);
    if (pokemon.hp <= 0) this.frame(frames, 'faint', { ...event, type: 'faint', message: `${pokemon.name} 倒下了！` });
  }

  private attack(actor: BattleActor, move: MoveData, frames: BattleFrame[]): void {
    const attacker = actor === 'player' ? this.state.player : this.state.opponent;
    const defender = actor === 'player' ? this.state.opponent : this.state.player;
    if (actor === 'player') {
      const key = attacker.instanceId ?? `player-${this.state.activePlayerIndex}`;
      const revealed = this.revealedPlayerMoves.get(key) ?? new Map<string, MoveData>();
      revealed.set(move.id, cloneMove(move));
      this.revealedPlayerMoves.set(key, revealed);
    }
    const attackerId = attacker.instanceId;
    const targetId = defender.instanceId;
    this.frame(frames, 'move', {
      type: 'move', actor, attackerInstanceId: attackerId, targetInstanceId: targetId, targetName: defender.name,
      message: `${attacker.name} 对 ${defender.name} 使用了 ${move.displayName}！`,
    });
    const accuracy = move.accuracy * stageMultiplier(attacker.statStages?.accuracy) / stageMultiplier(defender.statStages?.evasion);
    if (this.random.next() * 100 > accuracy) {
      this.frame(frames, 'miss', {
        type: 'miss', actor, attackerInstanceId: attackerId, targetInstanceId: targetId, targetName: defender.name,
        message: `${attacker.name} 的招式没有命中 ${defender.name}！`,
      });
      return;
    }

    let totalDamage = 0;
    let damageEffectiveness = 1;
    const minHits = Math.max(1, move.effect?.minHits ?? 1);
    const maxHits = Math.max(minHits, move.effect?.maxHits ?? minHits);
    const hits = minHits + Math.floor(this.random.next() * (maxHits - minHits + 1));
    if (move.category !== 'status' && move.power > 0) {
      const hpBefore = defender.hp;
      const critical = effectiveness(move.type, defender.types) > 0 && this.random.next() < this.criticalChance;
      if (critical) this.frame(frames, 'critical', {
        type: 'critical', actor, critical: true, attackerInstanceId: attackerId,
        targetInstanceId: targetId, targetName: defender.name, message: '会心一击！',
      });
      for (let hit = 0; hit < hits && defender.hp > 0; hit += 1) {
        const result = calculateDamage(attacker, defender, move, this.random.next(), critical);
        damageEffectiveness = result.effectiveness;
        const applied = Math.min(defender.hp, result.damage);
        defender.hp -= applied;
        totalDamage += applied;
        if (result.effectiveness === 0) break;
      }
      const effectMessage = damageEffectiveness > 1 ? '效果拔群！' : damageEffectiveness < 1 && damageEffectiveness > 0 ? '效果不太好……' : '';
      const hitMessage = hits > 1 && damageEffectiveness > 0 ? `命中了 ${hits} 次。` : '';
      const message = damageEffectiveness === 0
        ? `对 ${defender.name} 没有效果。`
        : `${defender.name} 受到 ${totalDamage} 点伤害。${hitMessage}${effectMessage}`;
      const damageEvent: BattleEvent = {
        type: 'damage', actor, damage: totalDamage, effectiveness: damageEffectiveness, critical,
        attackerInstanceId: attackerId, targetInstanceId: targetId, targetName: defender.name,
        hpBefore, hpAfter: defender.hp, message,
      };
      this.frame(frames, 'damage', damageEvent);
      if (defender.hp <= 0) this.frame(frames, 'faint', { ...damageEvent, type: 'faint', message: `${defender.name} 倒下了！` });
    }

    if (damageEffectiveness !== 0 && move.effect?.status) {
      const statusTarget = move.effect.statusTarget === 'self' ? attacker : defender;
      const blockedByType = statusTarget === defender && move.effect.status === 'paralysis' &&
        normalizeType(move.type) === 'electric' && effectiveness(move.type, defender.types) === 0;
      if (statusTarget.hp > 0 && !blockedByType) this.applyStatus(actor, statusTarget, move.effect.status, move.effect.statusChance ?? 100, frames);
    }
    if (damageEffectiveness !== 0) this.applyStatChanges(actor, attacker, defender, move, frames);
    if (move.effect?.healing) {
      this.heal(actor, attacker, attacker.maxHp * move.effect.healing / 100, `${attacker.name} 恢复了体力！`, frames);
    }
    if (totalDamage > 0 && move.effect?.drain) {
      if (move.effect.drain > 0) this.heal(actor, attacker, totalDamage * move.effect.drain / 100, `${attacker.name} 吸取了体力！`, frames);
      else this.recoil(actor, attacker, totalDamage * Math.abs(move.effect.drain) / 100, frames);
    }
    if (defender.hp > 0 && move.effect?.flinchChance && this.random.next() * 100 < move.effect.flinchChance) {
      defender.flinched = true;
      this.frame(frames, 'status', { type: 'status', actor, targetInstanceId: defender.instanceId, message: `${defender.name} 畏缩了！` });
    }
  }

  private applyResidualDamage(frames: BattleFrame[]): void {
    for (const [actor, pokemon] of [['player', this.state.player], ['opponent', this.state.opponent]] as const) {
      if (pokemon.hp <= 0 || (pokemon.status !== 'burn' && pokemon.status !== 'poison')) continue;
      const hpBefore = pokemon.hp;
      const damage = Math.max(1, Math.floor(pokemon.maxHp / 8));
      pokemon.hp = Math.max(0, pokemon.hp - damage);
      const event: BattleEvent = {
        type: 'residual', actor, damage: hpBefore - pokemon.hp, targetInstanceId: pokemon.instanceId,
        targetName: pokemon.name, hpBefore, hpAfter: pokemon.hp,
        message: `${pokemon.name} 因${statusLabels[pokemon.status]}受到了 ${hpBefore - pokemon.hp} 点伤害！`,
      };
      this.frame(frames, 'residual', event);
      if (pokemon.hp <= 0) this.frame(frames, 'faint', { ...event, type: 'faint', message: `${pokemon.name} 倒下了！` });
    }
  }

  private clearFlinches(): void {
    this.state.player.flinched = false;
    this.state.opponent.flinched = false;
  }

  private finishOrRequestSwitch(frames: BattleFrame[]): void {
    const playerAlive = this.state.playerTeam.some((pokemon) => pokemon.hp > 0);
    const opponentAlive = this.state.opponentTeam.some((pokemon) => pokemon.hp > 0);
    if (!playerAlive || !opponentAlive) {
      this.state.ended = true;
      this.state.winner = opponentAlive ? 'opponent' : 'player';
      this.frame(frames, 'result', { type: 'result', message: this.state.winner === 'player' ? '挑战成功！' : '挑战失败。' });
      return;
    }
    if (this.state.opponent.hp <= 0) {
      if (this.opponentControl === 'manual') this.state.waitingForOpponentSwitch = true;
      else {
        const nextIndex = this.state.opponentTeam.findIndex((pokemon) => pokemon.hp > 0);
        const next = this.state.opponentTeam[nextIndex];
        this.state.activeOpponentIndex = nextIndex;
        this.state.opponent = next;
        this.frame(frames, 'send-out', { type: 'switch', actor: 'opponent', toInstanceId: next.instanceId, message: `馆主派出了 ${next.name}！` });
      }
    }
    if (this.state.player.hp <= 0) this.state.waitingForPlayerSwitch = true;
  }

  private matchupScore(pokemon: BattlePokemon): number {
    const player = this.state.player;
    const key = player.instanceId ?? `player-${this.state.activePlayerIndex}`;
    const revealedMoves = [...(this.revealedPlayerMoves.get(key)?.values() ?? [])];
    const incomingRisk = revealedMoves.length
      ? Math.max(...revealedMoves.map((move) => calculateDamage(player, pokemon, move, 0.925).damage / Math.max(1, pokemon.maxHp)))
      : Math.max(...player.types.map((type) => effectiveness(type, pokemon.types))) * 0.12;
    const damagingMoves = pokemon.moves.filter((move) => move.category !== 'status' && move.power > 0);
    const outgoingPressure = damagingMoves.length
      ? Math.max(...damagingMoves.map((move) => calculateDamage(pokemon, player, move, 0.925).damage / Math.max(1, player.maxHp)))
      : 0;
    const hpRatio = pokemon.hp / Math.max(1, pokemon.maxHp);
    return hpRatio * 0.3 + outgoingPressure * 0.65 - incomingRisk * 0.55;
  }

  private chooseOpponentSwitch(): number | null {
    if (this.state.turn - this.lastOpponentVoluntarySwitchTurn < 2) return null;
    const candidates = this.state.opponentTeam
      .map((pokemon, index) => ({ pokemon, index }))
      .filter(({ pokemon, index }) => index !== this.state.activeOpponentIndex && pokemon.hp > 0);
    if (!candidates.length) return null;
    const currentScore = this.matchupScore(this.state.opponent);
    const best = candidates
      .map(({ pokemon, index }) => ({ pokemon, index, score: this.matchupScore(pokemon) }))
      .sort((a, b) => b.score - a.score)[0];
    if (!best) return null;
    const lowHp = this.state.opponent.hp / Math.max(1, this.state.opponent.maxHp) <= 0.3;
    const improvement = best.score - currentScore;
    const shouldConsider = (lowHp && improvement > -0.05) || improvement >= 0.18;
    const switchChance = lowHp ? 0.9 : 0.68;
    return shouldConsider && this.random.next() < switchChance ? best.index : null;
  }

  private moveFor(actor: BattleActor, moveId: string): MoveData {
    const pokemon = actor === 'player' ? this.state.player : this.state.opponent;
    const move = pokemon.moves.find((candidate) => candidate.id === moveId);
    if (!move) throw new Error(`找不到${actor === 'player' ? '我方' : '敌方'}选择的技能`);
    return move;
  }

  private switchDuringTurn(actor: BattleActor, index: number, frames: BattleFrame[]): void {
    const team = actor === 'player' ? this.state.playerTeam : this.state.opponentTeam;
    const activeIndex = actor === 'player' ? this.state.activePlayerIndex : this.state.activeOpponentIndex;
    const next = team[index];
    if (!next || next.hp <= 0) throw new Error('无法派出这只精灵');
    if (index === activeIndex) throw new Error('这只精灵已经在场上');
    const withdrawn = actor === 'player' ? this.state.player : this.state.opponent;
    this.frame(frames, 'withdraw', {
      type: 'switch', actor, voluntary: true, fromInstanceId: withdrawn.instanceId,
      message: actor === 'player' ? `回来吧，${withdrawn.name}！` : `对手收回了 ${withdrawn.name}！`,
    });
    resetVolatileState(withdrawn);
    if (actor === 'player') {
      this.state.activePlayerIndex = index;
      this.state.player = next;
    } else {
      this.state.activeOpponentIndex = index;
      this.state.opponent = next;
    }
    this.frame(frames, 'send-out', {
      type: 'switch', actor, voluntary: true, fromInstanceId: withdrawn.instanceId, toInstanceId: next.instanceId,
      message: actor === 'player' ? `去吧，${next.name}！` : `对手换上了 ${next.name}！`,
    });
  }

  playManualTurn(playerAction: BattleAction, opponentAction: BattleAction): BattleResolution {
    if (this.opponentControl !== 'manual') throw new Error('当前战斗不支持手动控制对手');
    if (this.state.ended) throw new Error('战斗已经结束');
    if (this.state.waitingForPlayerSwitch || this.state.waitingForOpponentSwitch) throw new Error('必须先完成强制换人');
    const frames: BattleFrame[] = [];
    const playerMove = playerAction.type === 'move' ? this.moveFor('player', playerAction.moveId) : undefined;
    const opponentMove = opponentAction.type === 'move' ? this.moveFor('opponent', opponentAction.moveId) : undefined;
    this.frame(frames, 'turn', { type: 'turn', message: `第 ${this.state.turn + 1} 回合` });

    if (playerAction.type === 'switch') this.switchDuringTurn('player', playerAction.teamIndex, frames);
    if (opponentAction.type === 'switch') this.switchDuringTurn('opponent', opponentAction.teamIndex, frames);

    const movingActors: BattleActor[] = playerMove && opponentMove
      ? speedOrder(this.state, playerMove, opponentMove, this.random.next)
      : playerMove ? ['player'] : opponentMove ? ['opponent'] : [];
    for (const actor of movingActors) {
      if (this.state.player.hp <= 0 || this.state.opponent.hp <= 0) break;
      const move = actor === 'player' ? playerMove : opponentMove;
      if (move && this.canAct(actor, frames)) this.attack(actor, move, frames);
    }
    this.applyResidualDamage(frames);
    this.clearFlinches();
    this.state.turn += 1;
    this.finishOrRequestSwitch(frames);
    return { state: this.state, frames };
  }

  playTurn(playerMoveId: string): BattleResolution {
    if (this.opponentControl === 'manual') throw new Error('自我修行需要同时选择双方行动');
    if (this.state.ended) throw new Error('战斗已经结束');
    if (this.state.waitingForPlayerSwitch || this.state.waitingForOpponentSwitch) throw new Error('必须先派出下一只精灵');
    const playerMove = this.state.player.moves.find((move) => move.id === playerMoveId);
    if (!playerMove) throw new Error('找不到玩家选择的技能');
    const frames: BattleFrame[] = [];
    this.frame(frames, 'turn', { type: 'turn', message: `第 ${this.state.turn + 1} 回合` });
    const opponentSwitchIndex = this.chooseOpponentSwitch();
    if (opponentSwitchIndex !== null) {
      const withdrawn = this.state.opponent;
      const next = this.state.opponentTeam[opponentSwitchIndex];
      this.frame(frames, 'withdraw', { type: 'switch', actor: 'opponent', voluntary: true, fromInstanceId: withdrawn.instanceId, message: `馆主收回了 ${withdrawn.name}！` });
      resetVolatileState(withdrawn);
      this.state.activeOpponentIndex = opponentSwitchIndex;
      this.state.opponent = next;
      this.lastOpponentVoluntarySwitchTurn = this.state.turn;
      this.frame(frames, 'send-out', { type: 'switch', actor: 'opponent', voluntary: true, fromInstanceId: withdrawn.instanceId, toInstanceId: next.instanceId, message: `馆主换上了 ${next.name}！` });
      if (this.canAct('player', frames)) this.attack('player', playerMove, frames);
      this.applyResidualDamage(frames);
      this.clearFlinches();
      this.state.turn += 1;
      this.finishOrRequestSwitch(frames);
      return { state: this.state, frames };
    }

    const opponentMove = chooseAiMove(this.state, this.random.next);
    for (const actor of speedOrder(this.state, playerMove, opponentMove, this.random.next)) {
      if (this.state.player.hp <= 0 || this.state.opponent.hp <= 0) break;
      if (this.canAct(actor, frames)) this.attack(actor, actor === 'player' ? playerMove : opponentMove, frames);
    }
    this.applyResidualDamage(frames);
    this.clearFlinches();
    this.state.turn += 1;
    this.finishOrRequestSwitch(frames);
    return { state: this.state, frames };
  }

  switchPlayer(index: number): BattleResolution {
    if (this.state.ended) throw new Error('战斗已经结束');
    const next = this.state.playerTeam[index];
    if (!next || next.hp <= 0) throw new Error('无法派出这只精灵');
    if (index === this.state.activePlayerIndex) throw new Error('这只精灵已经在场上');
    const forced = this.state.waitingForPlayerSwitch || this.state.player.hp <= 0;
    if (this.opponentControl === 'manual' && !forced) throw new Error('自我修行中的主动换人需要同时选择敌方行动');
    const withdrawn = this.state.player;
    const frames: BattleFrame[] = [];
    if (!forced) {
      this.frame(frames, 'turn', { type: 'turn', message: `第 ${this.state.turn + 1} 回合` });
      this.frame(frames, 'withdraw', { type: 'switch', actor: 'player', voluntary: true, fromInstanceId: withdrawn.instanceId, message: `回来吧，${withdrawn.name}！` });
    }
    resetVolatileState(withdrawn);
    this.state.activePlayerIndex = index;
    this.state.player = next;
    this.state.waitingForPlayerSwitch = false;
    this.frame(frames, 'send-out', { type: 'switch', actor: 'player', voluntary: !forced, toInstanceId: next.instanceId, message: `去吧，${next.name}！` });
    if (!forced) {
      const opponentMove = chooseAiMove(this.state, this.random.next);
      if (this.canAct('opponent', frames)) this.attack('opponent', opponentMove, frames);
      this.applyResidualDamage(frames);
      this.clearFlinches();
      this.state.turn += 1;
      this.finishOrRequestSwitch(frames);
    }
    return { state: this.state, frames };
  }

  switchOpponent(index: number): BattleResolution {
    if (this.state.ended) throw new Error('战斗已经结束');
    if (this.opponentControl !== 'manual') throw new Error('当前战斗不支持手动控制对手');
    if (!this.state.waitingForOpponentSwitch && this.state.opponent.hp > 0) throw new Error('当前不需要敌方强制换人');
    const next = this.state.opponentTeam[index];
    if (!next || next.hp <= 0) throw new Error('无法派出这只敌方精灵');
    if (index === this.state.activeOpponentIndex) throw new Error('这只敌方精灵已经在场上');
    const withdrawn = this.state.opponent;
    resetVolatileState(withdrawn);
    this.state.activeOpponentIndex = index;
    this.state.opponent = next;
    this.state.waitingForOpponentSwitch = false;
    const frames: BattleFrame[] = [];
    this.frame(frames, 'send-out', {
      type: 'switch', actor: 'opponent', voluntary: false, toInstanceId: next.instanceId,
      message: `对手派出了 ${next.name}！`,
    });
    return { state: this.state, frames };
  }

  private achievementStats(): BattleAchievementStats {
    const playerIds = new Set(this.state.playerTeam.map((pokemon, index) => pokemon.instanceId ?? `fighter-${index}`));
    const opponentIds = new Set(this.state.opponentTeam.map((pokemon, index) => pokemon.instanceId ?? `fighter-${index}`));
    const playerParticipants = new Set<string>([this.state.playerTeam[0].instanceId ?? 'fighter-0']);
    const opponentParticipants = new Set<string>([this.state.opponentTeam[0].instanceId ?? 'fighter-0']);
    let playerDamageTaken = 0;
    for (const event of this.state.events) {
      if (event.type === 'switch' && event.toInstanceId) {
        if (event.actor === 'player') playerParticipants.add(event.toInstanceId);
        else if (event.actor === 'opponent') opponentParticipants.add(event.toInstanceId);
      }
      if ((event.type === 'damage' || event.type === 'residual') && event.targetInstanceId && playerIds.has(event.targetInstanceId)) {
        playerDamageTaken += Math.max(0, (event.hpBefore ?? 0) - (event.hpAfter ?? 0));
      }
    }
    const survivorTeam = this.state.playerTeam.filter((pokemon) => pokemon.hp > 0);
    const lastSurvivor = survivorTeam.length === 1 ? survivorTeam[0] : undefined;
    const damageEvents = this.state.events.filter((event) => event.type === 'damage');
    return {
      playerCriticalHits: this.state.events.filter((event) => event.type === 'critical' && event.actor === 'player').length,
      opponentCriticalHits: this.state.events.filter((event) => event.type === 'critical' && event.actor === 'opponent').length,
      playerMisses: this.state.events.filter((event) => event.type === 'miss' && event.actor === 'player').length,
      opponentMisses: this.state.events.filter((event) => event.type === 'miss' && event.actor === 'opponent').length,
      superEffectiveHits: damageEvents.filter((event) => (event.effectiveness ?? 1) > 1 && event.actor === 'player').length,
      notVeryEffectiveHits: damageEvents.filter((event) => (event.effectiveness ?? 1) > 0 && (event.effectiveness ?? 1) < 1 && event.actor === 'player').length,
      immuneHits: damageEvents.filter((event) => event.effectiveness === 0 && event.actor === 'player').length,
      opponentsKnockedOut: this.state.opponentTeam.filter((pokemon) => pokemon.hp <= 0).length,
      playersKnockedOut: this.state.playerTeam.filter((pokemon) => pokemon.hp <= 0).length,
      playerVoluntarySwitches: this.state.events.filter((event) => event.type === 'switch' && event.actor === 'player' && event.voluntary && event.toInstanceId).length,
      opponentVoluntarySwitches: this.state.events.filter((event) => event.type === 'switch' && event.actor === 'opponent' && event.voluntary && event.toInstanceId).length,
      turns: this.state.turn,
      playerDamageTaken,
      lastSurvivorHp: lastSurvivor?.hp,
      lastSurvivorMaxHp: lastSurvivor?.maxHp,
      playerParticipants: [...playerParticipants].filter((id) => playerIds.has(id)).length,
      opponentParticipants: [...opponentParticipants].filter((id) => opponentIds.has(id)).length,
      playerSurvivors: survivorTeam.length,
    };
  }

  result(options: { awardAchievements?: boolean } = {}): BattleResult {
    const won = this.state.winner === 'player';
    const remainingHp = this.state.playerTeam.reduce((total, pokemon) => total + pokemon.hp, 0);
    const maxHp = this.state.playerTeam.reduce((total, pokemon) => total + pokemon.maxHp, 0);
    const hpRatio = remainingHp / Math.max(1, maxHp);
    const turnBudget = 20 * this.state.playerTeam.length;
    const efficiency = Math.max(0, Math.min(1, (turnBudget - this.state.turn) / turnBudget));
    const opponentKnockouts = this.state.opponentTeam.filter((pokemon) => pokemon.hp <= 0).length;
    const survivors = this.state.playerTeam.filter((pokemon) => pokemon.hp > 0).length;
    const breakdownItems: ScoreBreakdown['items'] = [
      { key: 'result', label: '战斗结果', detail: won ? '取得胜利' : '本场落败', earned: won ? 40 : 0, maximum: 40 },
      { key: 'knockout', label: '击倒对手', detail: `${opponentKnockouts}/${this.state.opponentTeam.length}`, earned: Math.round(opponentKnockouts / this.state.opponentTeam.length * 20), maximum: 20 },
      { key: 'survival', label: '队伍幸存', detail: `${survivors}/${this.state.playerTeam.length}`, earned: Math.round(survivors / this.state.playerTeam.length * 10), maximum: 10 },
      { key: 'hp', label: 'HP 保全', detail: `${remainingHp}/${maxHp}`, earned: Math.round(hpRatio * 20), maximum: 20 },
      { key: 'efficiency', label: '回合效率', detail: `${this.state.turn}/${turnBudget} 回合`, earned: Math.round(efficiency * 10), maximum: 10 },
    ];
    const baseScore = Math.max(0, Math.min(100, breakdownItems.reduce((total, item) => total + item.earned, 0)));
    const achievementStats = this.achievementStats();
    const achievements = evaluateBattleAchievements({
      won, playerTeamSize: this.state.playerTeam.length, opponentTeamSize: this.state.opponentTeam.length,
      stats: achievementStats,
    });
    const achievementBonus = options.awardAchievements === false
      ? 0
      : achievements.reduce((total, achievement) => total + achievement.points, 0);
    const score = baseScore + achievementBonus;
    const snapshotTeam = (team: BattlePokemon[]): BattlePokemonSnapshot[] => team.map((pokemon, order) => ({
      instanceId: pokemon.instanceId ?? `fighter-${order}`, name: pokemon.name, level: pokemon.level,
      types: [...pokemon.types], spriteUrl: pokemon.spriteUrl, hp: pokemon.hp, maxHp: pokemon.maxHp,
      fainted: pokemon.hp <= 0, status: pokemon.status, order,
      moves: pokemon.moves.map(({ id, displayName, description, type, category, power, accuracy, effect }) => ({
        id, displayName, description, type, category, power, accuracy,
        effect: effect ? { ...effect, statChanges: effect.statChanges?.map((change) => ({ ...change })) } : undefined,
      })),
    }));
    const teamState = this.state.playerTeam.map((pokemon, order) => ({
      instanceId: pokemon.instanceId ?? `fighter-${order}`, name: pokemon.name, hp: pokemon.hp,
      maxHp: pokemon.maxHp, fainted: pokemon.hp <= 0, order,
    }));
    return {
      won, score, turns: this.state.turn, remainingHp, maxHp, events: [...this.state.events], seed: this.seed,
      teamState, playerTeamSnapshot: snapshotTeam(this.state.playerTeam), opponentTeamSnapshot: snapshotTeam(this.state.opponentTeam),
      baseScore, achievementBonus, achievements,
      scoreBreakdown: { total: baseScore, items: breakdownItems }, achievementStats,
    };
  }
}
