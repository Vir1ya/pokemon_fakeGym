import { effectiveness, normalizeType } from '../data/type-chart';
import type {
  BattleActor, BattleEvent, BattleFrame, BattleFrameType, BattlePokemon, BattleResolution,
  BattlePokemonSnapshot, BattleResult, BattleState, MoveData, ScoreBreakdown,
} from './types';

export function cloneBattlePokemon(pokemon: BattlePokemon): BattlePokemon {
  return { ...pokemon, stats: { ...pokemon.stats }, moves: pokemon.moves.map((move) => ({ ...move })) };
}

export function createBattleState(player: BattlePokemon | BattlePokemon[], opponent: BattlePokemon | BattlePokemon[]): BattleState {
  const playerTeam = (Array.isArray(player) ? player : [player]).map(cloneBattlePokemon);
  const opponentTeam = (Array.isArray(opponent) ? opponent : [opponent]).map(cloneBattlePokemon);
  if (!playerTeam.length || !opponentTeam.length) throw new Error('双方队伍都必须至少有一只精灵');
  return {
    turn: 0,
    player: playerTeam[0], opponent: opponentTeam[0], playerTeam, opponentTeam,
    activePlayerIndex: 0, activeOpponentIndex: 0, waitingForPlayerSwitch: false,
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

function attackStat(attacker: BattlePokemon, move: MoveData): number {
  return move.category === 'physical' ? attacker.stats.attack : attacker.stats.specialAttack;
}

function defenseStat(defender: BattlePokemon, move: MoveData): number {
  return move.category === 'physical' ? defender.stats.defense : defender.stats.specialDefense;
}

export function calculateDamage(attacker: BattlePokemon, defender: BattlePokemon, move: MoveData, random = 0.925): { damage: number; effectiveness: number } {
  const multiplier = effectiveness(move.type, defender.types);
  if (multiplier === 0) return { damage: 0, effectiveness: multiplier };
  const base = Math.floor(((2 * attacker.level / 5 + 2) * move.power * attackStat(attacker, move) / Math.max(1, defenseStat(defender, move))) / 50) + 2;
  const stab = attacker.types.map(normalizeType).includes(normalizeType(move.type)) ? 1.5 : 1;
  const damage = Math.max(1, Math.floor(base * stab * multiplier * Math.max(0.85, Math.min(1, random))));
  return { damage, effectiveness: multiplier };
}

function chooseAiMove(state: BattleState, random: () => number): MoveData {
  const moves = state.opponent.moves;
  return [...moves].sort((a, b) => {
    const aScore = a.power * effectiveness(a.type, state.player.types) * (a.accuracy / 100) + random();
    const bScore = b.power * effectiveness(b.type, state.player.types) * (b.accuracy / 100) + random();
    return bScore - aScore;
  })[0] ?? moves[0];
}

function speedOrder(state: BattleState, playerMove: MoveData, opponentMove: MoveData, random: () => number): BattleActor[] {
  if (playerMove.priority !== opponentMove.priority) return playerMove.priority > opponentMove.priority ? ['player', 'opponent'] : ['opponent', 'player'];
  if (state.player.stats.speed !== state.opponent.stats.speed) return state.player.stats.speed > state.opponent.stats.speed ? ['player', 'opponent'] : ['opponent', 'player'];
  return random() < 0.5 ? ['player', 'opponent'] : ['opponent', 'player'];
}

const frameDelays: Record<BattleFrameType, number> = {
  turn: 60, withdraw: 160, 'send-out': 190, move: 150, miss: 170, damage: 190, faint: 190, result: 220,
};

export class BattleEngine {
  readonly seed: number;
  private readonly random: { next: () => number; seed: number };
  private lastOpponentVoluntarySwitchTurn = -2;
  state: BattleState;

  constructor(player: BattlePokemon | BattlePokemon[], opponent: BattlePokemon | BattlePokemon[], seed = Date.now()) {
    this.seed = seed >>> 0;
    this.random = seededRandom(this.seed);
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

  private attack(actor: BattleActor, move: MoveData, frames: BattleFrame[]): void {
    const attacker = actor === 'player' ? this.state.player : this.state.opponent;
    const defender = actor === 'player' ? this.state.opponent : this.state.player;
    const attackerId = attacker.instanceId;
    const targetId = defender.instanceId;
    this.frame(frames, 'move', {
      type: 'move', actor, attackerInstanceId: attackerId, targetInstanceId: targetId, targetName: defender.name,
      message: `${attacker.name} 对 ${defender.name} 使用了 ${move.displayName}！`,
    });
    if (this.random.next() * 100 > move.accuracy) {
      this.frame(frames, 'miss', {
        type: 'miss', actor, attackerInstanceId: attackerId, targetInstanceId: targetId, targetName: defender.name,
        message: `${attacker.name} 的攻击没有命中 ${defender.name}！`,
      });
      return;
    }
    const result = calculateDamage(attacker, defender, move, this.random.next());
    const hpBefore = defender.hp;
    if (result.effectiveness === 0) {
      this.frame(frames, 'damage', {
        type: 'damage', actor, damage: 0, effectiveness: 0, attackerInstanceId: attackerId,
        targetInstanceId: targetId, targetName: defender.name, hpBefore, hpAfter: hpBefore,
        message: `对 ${defender.name} 没有效果。`,
      });
      return;
    }
    defender.hp = Math.max(0, defender.hp - result.damage);
    const effectMessage = result.effectiveness > 1 ? '效果拔群！' : result.effectiveness < 1 ? '效果不太好……' : '';
    const damageEvent: BattleEvent = {
      type: 'damage', actor, damage: result.damage, effectiveness: result.effectiveness,
      attackerInstanceId: attackerId, targetInstanceId: targetId, targetName: defender.name,
      hpBefore, hpAfter: defender.hp, message: `${defender.name} 受到 ${result.damage} 点伤害。${effectMessage}`,
    };
    this.frame(frames, 'damage', damageEvent);
    if (defender.hp <= 0) this.frame(frames, 'faint', { ...damageEvent, type: 'faint', message: `${defender.name} 倒下了！` });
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
      const nextIndex = this.state.opponentTeam.findIndex((pokemon) => pokemon.hp > 0);
      const next = this.state.opponentTeam[nextIndex];
      this.state.activeOpponentIndex = nextIndex;
      this.state.opponent = next;
      this.frame(frames, 'send-out', {
        type: 'switch', actor: 'opponent', toInstanceId: next.instanceId,
        message: `馆主派出了 ${next.name}！`,
      });
    }
    if (this.state.player.hp <= 0) this.state.waitingForPlayerSwitch = true;
  }

  private chooseOpponentSwitch(playerMove: MoveData): number | null {
    if (this.state.turn - this.lastOpponentVoluntarySwitchTurn < 2) return null;
    const candidates = this.state.opponentTeam
      .map((pokemon, index) => ({ pokemon, index }))
      .filter(({ pokemon, index }) => index !== this.state.activeOpponentIndex && pokemon.hp > 0);
    if (!candidates.length) return null;
    const threat = (pokemon: BattlePokemon) => calculateDamage(this.state.player, pokemon, playerMove).damage / Math.max(1, pokemon.hp);
    const currentThreat = threat(this.state.opponent);
    const currentEffectiveness = effectiveness(playerMove.type, this.state.opponent.types);
    const best = candidates.map(({ pokemon, index }) => ({ pokemon, index, threat: threat(pokemon) })).sort((a, b) => a.threat - b.threat)[0];
    if (!best) return null;
    const stronglyImprovesMatchup = currentEffectiveness >= 2 && best.threat <= currentThreat * 0.72;
    const activeIsInDanger = this.state.opponent.hp / Math.max(1, this.state.opponent.maxHp) <= 0.3;
    const preservesLowHpPokemon = activeIsInDanger && best.pokemon.hp / Math.max(1, best.pokemon.maxHp) >= 0.5 && best.threat < currentThreat;
    return stronglyImprovesMatchup || preservesLowHpPokemon ? best.index : null;
  }

  playTurn(playerMoveId: string): BattleResolution {
    if (this.state.ended) throw new Error('战斗已经结束');
    if (this.state.waitingForPlayerSwitch) throw new Error('必须先派出下一只精灵');
    const playerMove = this.state.player.moves.find((move) => move.id === playerMoveId);
    if (!playerMove) throw new Error('找不到玩家选择的技能');
    const frames: BattleFrame[] = [];
    this.frame(frames, 'turn', { type: 'turn', message: `第 ${this.state.turn + 1} 回合` });
    const opponentSwitchIndex = this.chooseOpponentSwitch(playerMove);
    if (opponentSwitchIndex !== null) {
      const withdrawn = this.state.opponent;
      const next = this.state.opponentTeam[opponentSwitchIndex];
      this.frame(frames, 'withdraw', {
        type: 'switch', actor: 'opponent', fromInstanceId: withdrawn.instanceId,
        message: `馆主收回了 ${withdrawn.name}！`,
      });
      this.state.activeOpponentIndex = opponentSwitchIndex;
      this.state.opponent = next;
      this.lastOpponentVoluntarySwitchTurn = this.state.turn;
      this.frame(frames, 'send-out', {
        type: 'switch', actor: 'opponent', fromInstanceId: withdrawn.instanceId, toInstanceId: next.instanceId,
        message: `馆主换上了 ${next.name}！`,
      });
      this.attack('player', playerMove, frames);
      this.state.turn += 1;
      this.finishOrRequestSwitch(frames);
      return { state: this.state, frames };
    }

    const opponentMove = chooseAiMove(this.state, this.random.next);
    for (const actor of speedOrder(this.state, playerMove, opponentMove, this.random.next)) {
      if (this.state.player.hp <= 0 || this.state.opponent.hp <= 0) break;
      this.attack(actor, actor === 'player' ? playerMove : opponentMove, frames);
    }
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
    const frames: BattleFrame[] = [];
    if (!forced) {
      this.frame(frames, 'turn', { type: 'turn', message: `第 ${this.state.turn + 1} 回合` });
      this.frame(frames, 'withdraw', {
        type: 'switch', actor: 'player', fromInstanceId: this.state.player.instanceId,
        message: `回来吧，${this.state.player.name}！`,
      });
    }
    this.state.activePlayerIndex = index;
    this.state.player = next;
    this.state.waitingForPlayerSwitch = false;
    this.frame(frames, 'send-out', {
      type: 'switch', actor: 'player', toInstanceId: next.instanceId, message: `去吧，${next.name}！`,
    });
    if (!forced) {
      const opponentMove = chooseAiMove(this.state, this.random.next);
      this.attack('opponent', opponentMove, frames);
      this.state.turn += 1;
      this.finishOrRequestSwitch(frames);
    }
    return { state: this.state, frames };
  }

  result(): BattleResult {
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
    const score = Math.max(0, Math.min(100, breakdownItems.reduce((total, item) => total + item.earned, 0)));
    const snapshotTeam = (team: BattlePokemon[]): BattlePokemonSnapshot[] => team.map((pokemon, order) => ({
      instanceId: pokemon.instanceId ?? `fighter-${order}`, name: pokemon.name, level: pokemon.level,
      types: [...pokemon.types], spriteUrl: pokemon.spriteUrl, hp: pokemon.hp, maxHp: pokemon.maxHp,
      fainted: pokemon.hp <= 0, order,
      moves: pokemon.moves.map(({ id, displayName, type, category }) => ({ id, displayName, type, category })),
    }));
    const teamState = this.state.playerTeam.map((pokemon, order) => ({
      instanceId: pokemon.instanceId ?? `fighter-${order}`, name: pokemon.name, hp: pokemon.hp,
      maxHp: pokemon.maxHp, fainted: pokemon.hp <= 0, order,
    }));
    return {
      won, score, turns: this.state.turn, remainingHp, maxHp, events: [...this.state.events], seed: this.seed,
      teamState, playerTeamSnapshot: snapshotTeam(this.state.playerTeam), opponentTeamSnapshot: snapshotTeam(this.state.opponentTeam),
      scoreBreakdown: { total: score, items: breakdownItems },
    };
  }
}
