import type { BattleAchievementAward, BattleAchievementStats } from './types';

export interface BattleAchievementContext {
  won: boolean;
  playerTeamSize: number;
  opponentTeamSize: number;
  stats: BattleAchievementStats;
}

function award(
  id: BattleAchievementAward['id'], symbol: string, title: string, description: string, points: number,
): BattleAchievementAward {
  return { id, symbol, title, description, points };
}

export function evaluateBattleAchievements(context: BattleAchievementContext): BattleAchievementAward[] {
  const { won, playerTeamSize, opponentTeamSize, stats } = context;
  if (!won) return [];
  const achievements: BattleAchievementAward[] = [];
  const knockedOutAll = stats.opponentsKnockedOut === opponentTeamSize;
  const soloSweep = opponentTeamSize >= 3 && knockedOutAll && stats.playerParticipants === 1;

  if (soloSweep) {
    achievements.push(award(
      'one-mon-army', '⚔', '一骑当千', `只派出一只精灵完成 ${opponentTeamSize}v${opponentTeamSize}`, opponentTeamSize >= 6 ? 12 : 6,
    ));
  } else if (
    playerTeamSize >= 3 && stats.playerSurvivors === 1 && stats.lastSurvivorHp !== undefined &&
    stats.lastSurvivorMaxHp !== undefined && stats.lastSurvivorHp / Math.max(1, stats.lastSurvivorMaxHp) <= 0.1
  ) {
    achievements.push(award('last-stand', '♥', '绝境翻盘', '仅剩最后一只精灵，并以不超过 10% HP 获胜', 10));
  }

  if (opponentTeamSize >= 3 && stats.playerDamageTaken === 0) {
    achievements.push(award('flawless', '◇', '无伤通关', '整场战斗没有受到任何伤害', 8));
  }
  if (opponentTeamSize >= 3 && stats.turns <= opponentTeamSize) {
    achievements.push(award('blitz', '⚡', '闪电战', `${stats.turns} 回合内击败 ${opponentTeamSize} 名对手`, 6));
  }
  if (stats.superEffectiveHits >= Math.max(3, opponentTeamSize)) {
    achievements.push(award('type-master', '✦', '属性大师', `打出 ${stats.superEffectiveHits} 次效果拔群`, 4));
  }
  if (stats.playerVoluntarySwitches >= 3) {
    achievements.push(award('switch-artist', '↔', '换位艺术家', `主动换人 ${stats.playerVoluntarySwitches} 次后获胜`, 4));
  }
  if (playerTeamSize >= 3 && stats.playerParticipants === playerTeamSize) {
    achievements.push(award('all-hands', '●', '全员出击', `${playerTeamSize} 名队员全部实际登场`, 3));
  }
  if (stats.playerCriticalHits >= 2) {
    achievements.push(award('chosen-one', '★', '天选之人', `本场触发 ${stats.playerCriticalHits} 次会心`, 4));
  }
  if (stats.playerMisses >= 3) {
    achievements.push(award('never-give-up', '！', '越挫越勇', `经历 ${stats.playerMisses} 次未命中后仍然获胜`, 4));
  }
  if (stats.opponentCriticalHits >= 2) {
    achievements.push(award('too-stubborn', '盾', '命真硬', `承受对手 ${stats.opponentCriticalHits} 次会心后仍然获胜`, 5));
  }
  if (stats.notVeryEffectiveHits >= 3) {
    achievements.push(award('chip-master', '～', '刮痧大师', `使用效果不佳的攻击 ${stats.notVeryEffectiveHits} 次后获胜`, 3));
  }
  return achievements;
}
