import { fetchCarriedPokemonWithDomFallback } from '../integrations/community';
import { fillMoves, moveEffectSummary, moveSummary } from '../data/fallback-moves';
import { gyms, gymById, gymRoster, tournamentPokemonById, tournamentTeam } from '../data/gym';
import { normalizeType, typeLabel } from '../data/type-chart';
import { currentTournamentOpponent } from '../domain/campaign';
import { BattleEngine } from '../domain/battle';
import {
  battleDifficultyLabels, calculateTeamBenchmark, distributeOpponentLevels, opponentStats, scaleOpponentTeam,
} from '../domain/difficulty';
import { styles } from '../ui/styles';
import type {
  AdventureRecoveryMode, BattleAction, BattleAchievementAward, BattleDifficulty, BattleFrame, BattleMetadata, BattlePokemon, BattleResult,
  BattleHistoryEntry, BattlePokemonSnapshot, BattleSize, BattleState, CampaignProgress, CommunityPokemon,
  GymConfig, MoveData, MoveOptionsResponse, TournamentEntrant, TournamentRun, TrainingPokemonResponse,
} from '../domain/types';

type HubTab = 'home' | 'gyms' | 'adventure' | 'tournament' | 'training' | 'difficulty' | 'history';
type PreparationPurpose = 'gym' | 'adventure' | 'tournament' | 'training';
type TrainingMode = 'self' | 'ai';

interface PreparedFighter {
  pokemon: CommunityPokemon;
  artworkUrl?: string;
  moves: MoveData[];
}

interface PreparationContext {
  purpose: PreparationPurpose;
  size: BattleSize;
  gymId?: string;
  adventureRecoveryMode?: AdventureRecoveryMode;
  adventureFormat?: 3 | 6;
  trainingMode?: TrainingMode;
}

interface MatchContext extends BattleMetadata {
  kind: 'gym' | 'adventure' | 'tournament' | 'training';
  targetId: string;
  battleSize: number;
  trainingMode?: TrainingMode;
  trainingSeed?: number;
  trainingFallbackMoves?: number;
}

interface TrainingEnemyDraft extends TrainingPokemonResponse {
  level: number;
  selectedMoveIds: Set<string>;
}

let styleInjected = false;
let appRoot: HTMLDivElement | null = null;
let navigationContainer: HTMLElement | null = null;
let gymNavEntry: HTMLElement | null = null;
let hiddenPageNodes: Array<{ element: HTMLElement; display: string }> = [];
let carriedPokemon: CommunityPokemon[] = [];
let progress: CampaignProgress | null = null;
let activeTab: HubTab = 'home';
let selectedGym = gyms[0];
let preparation: PreparationContext | null = null;
let selectedTeam: CommunityPokemon[] = [];
let preparedTeam: PreparedFighter[] = [];
let preparingIndex = 0;
let selectedPokemon: CommunityPokemon | null = null;
let selectedArtworkUrl: string | undefined;
let moveOptions: MoveData[] = [];
let selectedMoveIds = new Set<string>();
let engine: BattleEngine | null = null;
let matchContext: MatchContext | null = null;
let matchSettled = false;
let adventureSelection: string[] = [];
let adventureRecoveryMode: AdventureRecoveryMode = 'full-rest';
let adventureFormat: 3 | 6 = 6;
let animationLocked = false;
let trainingMode: TrainingMode = 'ai';
let trainingSize: BattleSize = 1;
let trainingEnemies: TrainingEnemyDraft[] = [];
let pendingManualPlayerAction: BattleAction | null = null;

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character] ?? character));
}

function safeImageUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value, location.href);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function moveTooltipMarkup(move: Parameters<typeof moveEffectSummary>[0]): string {
  const summary = moveEffectSummary(move);
  return `<span class="pg-move-tooltip" role="tooltip"><b>技能效果</b><span>${escapeHtml(summary)}</span>${move.description ? `<small>${escapeHtml(move.description)}</small>` : ''}</span>`;
}

function replaceMarkup(element: HTMLElement, markup: string): void {
  const parsed = new DOMParser().parseFromString(markup, 'text/html');
  element.replaceChildren(...[...parsed.body.childNodes].map((node) => document.importNode(node, true)));
}

function bindImageFallbacks(element: HTMLElement): void {
  element.querySelectorAll<HTMLImageElement>('img[data-fallback-src]').forEach((image) => {
    const fallback = safeImageUrl(image.dataset.fallbackSrc);
    if (!fallback || fallback === image.src) return;
    image.addEventListener('error', () => { image.src = fallback; }, { once: true });
  });
}

function injectStyle(): void {
  if (styleInjected) return;
  const style = document.createElement('style');
  style.id = 'pg-styles';
  style.textContent = styles;
  document.head.appendChild(style);
  styleInjected = true;
}

function sendRuntime<T>(message: Record<string, unknown>): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else if (!response?.ok) reject(new Error(response?.error ?? '插件请求失败'));
      else resolve(response as T);
    });
  });
}

async function sendCampaign(message: Record<string, unknown>): Promise<CampaignProgress> {
  const response = await sendRuntime<{ progress: CampaignProgress }>(message);
  return response.progress;
}

async function sendMoveRequest(pokemon: CommunityPokemon): Promise<MoveOptionsResponse> {
  const response = await sendRuntime<{ result: MoveOptionsResponse }>({
    type: 'LOAD_MOVE_OPTIONS', pokedexNo: pokemon.pokedexNo, level: pokemon.level, types: pokemon.types,
  });
  return response.result;
}

async function sendTrainingPokemon(query: string, level: number): Promise<TrainingPokemonResponse> {
  const response = await sendRuntime<{ result: TrainingPokemonResponse }>({
    type: 'LOAD_TRAINING_POKEMON', query, level,
  });
  return response.result;
}

async function sendRandomTrainingTeam(count: BattleSize, levels: number[], seed: number): Promise<TrainingPokemonResponse[]> {
  const response = await sendRuntime<{ result: TrainingPokemonResponse[] }>({
    type: 'LOAD_RANDOM_TRAINING_TEAM', count, levels, seed,
  });
  return response.result;
}

function body(): HTMLElement {
  if (!appRoot) throw new Error('挑战中心尚未打开');
  const element = appRoot.querySelector<HTMLElement>('#pg-content');
  if (!element) throw new Error('挑战中心内容节点不存在');
  return element;
}

function renderFrame(content: string, subtitle = '道馆巡礼 · 八馆连战 · 冠军大赛'): void {
  if (!appRoot) return;
  replaceMarkup(body(), content);
  bindImageFallbacks(body());
  const subtitleElement = appRoot.querySelector<HTMLElement>('#pg-subtitle');
  if (subtitleElement) subtitleElement.textContent = subtitle;
  appRoot.querySelector<HTMLButtonElement>('#pg-close')?.addEventListener('click', closeGym);
}

function renderLoading(message: string): void {
  renderFrame(`<div class="pg-loading"><div>${escapeHtml(message)}</div><div class="pg-muted" style="margin-top:8px">数据只保存在本地浏览器中。</div></div>`);
}

function renderError(message: string, retry: () => void): void {
  renderFrame(`<div class="pg-error"><div>${escapeHtml(message)}</div><button class="pg-button primary" id="pg-retry" style="margin-top:16px">重试</button></div>`);
  body().querySelector<HTMLButtonElement>('#pg-retry')?.addEventListener('click', retry);
}

function typeBadges(types: string[]): string {
  return `<div class="pg-types">${types.map((type) => `<span class="pg-type pg-type-${escapeHtml(normalizeType(type))}">${escapeHtml(typeLabel(type))}</span>`).join('')}</div>`;
}

function hpBar(current: number, max: number): string {
  const ratio = Math.max(0, Math.min(100, current / Math.max(1, max) * 100));
  return `<div class="pg-hp"><span style="width:${ratio}%"></span></div>`;
}

function hubNavigation(tab: HubTab): string {
  if (!progress) return '';
  const labels: Record<HubTab, string> = {
    home: '联盟大厅', gyms: '道馆巡礼', adventure: '八馆连战', tournament: '冠军大赛',
    training: '训练场', difficulty: '难度设置', history: '历史战绩',
  };
  return `<nav class="pg-sub-nav"><button data-hub-tab="home"><span>←</span> 返回联盟大厅</button><strong>${labels[tab]}</strong><small>${progress.badges.length}/8 徽章 · ${progress.tournament.championships} 次冠军</small></nav>`;
}

function bindHubNavigation(): void {
  body().querySelectorAll<HTMLButtonElement>('[data-hub-tab]').forEach((button) => button.addEventListener('click', () => {
    renderHub(button.dataset.hubTab as HubTab);
  }));
}

function renderHub(tab: HubTab = activeTab): void {
  if (!progress) return;
  activeTab = tab;
  if (tab === 'home') renderHome();
  else if (tab === 'gyms') renderGymHub();
  else if (tab === 'adventure') renderAdventureHub();
  else if (tab === 'tournament') renderTournamentHub();
  else if (tab === 'training') renderTrainingHub();
  else if (tab === 'difficulty') renderDifficultySettings();
  else renderHistory();
}

function renderHome(): void {
  if (!progress) return;
  const adventureRun = progress.adventure.activeRun;
  const tournamentRun = progress.tournament.activeRun;
  const entries: Array<{ id: HubTab; icon: string; title: string; detail: string; className: string }> = [
    { id: 'gyms', icon: '◆', title: '道馆巡礼', detail: `已获得 ${progress.badges.length}/8 枚徽章`, className: 'gyms' },
    { id: 'adventure', icon: '∞', title: '八馆连战', detail: adventureRun?.status === 'active' ? `正在进行第 ${adventureRun.gymIndex + 1} 战` : `${progress.adventure.completions} 次通关`, className: 'adventure' },
    { id: 'tournament', icon: '♛', title: '冠军大赛', detail: tournamentRun?.status === 'active' ? `正在进行第 ${tournamentRun.currentRound + 1} 轮` : `${progress.tournament.championships} 次冠军`, className: 'tournament' },
    { id: 'training', icon: '◎', title: '训练场', detail: '自我修行 · 实战演练', className: 'training' },
    { id: 'difficulty', icon: '◇', title: '难度设置', detail: battleDifficultyLabels[progress.settings.battleDifficulty], className: 'difficulty' },
    { id: 'history', icon: '▤', title: '历史战绩', detail: `已保存 ${progress.battleResults.length} 场`, className: 'history' },
  ];
  const entryMarkup = (entry: typeof entries[number], utility = false) => `<button class="pg-home-entry ${utility ? 'utility' : 'primary'} ${entry.className}" data-hub-tab="${entry.id}"><i>${entry.icon}</i><span><strong>${entry.title}</strong><small>${entry.detail}</small></span><b>进入 <span>→</span></b></button>`;
  renderFrame(`<section class="pg-league-home"><header class="pg-home-welcome"><div class="pg-home-copy"><span>PSEUDO GYM LEAGUE</span><h2>训练家，下一站由你决定</h2><p>挑战八大道馆、踏上连续试炼，或在训练场继续打磨你的队伍。</p></div><div class="pg-home-stats"><span><small>联盟徽章</small><strong>${progress.badges.length}/8</strong></span><span><small>当前难度</small><strong>${battleDifficultyLabels[progress.settings.battleDifficulty]}</strong></span><span><small>冠军次数</small><strong>${progress.tournament.championships}</strong></span></div></header><div class="pg-home-section-title"><span>主要挑战</span><small>选择下一段冒险</small></div><div class="pg-home-menu">${entries.slice(0, 3).map((entry) => entryMarkup(entry)).join('')}</div><div class="pg-home-section-title tools"><span>训练家工具</span><small>练习、设置与档案</small></div><div class="pg-home-tools">${entries.slice(3).map((entry) => entryMarkup(entry, true)).join('')}</div></section>`, '联盟大厅 · 选择你的下一段旅程');
  bindHubNavigation();
}

function renderTrainingHub(): void {
  if (!progress) return;
  renderFrame(`${hubNavigation('training')}<section class="pg-training-hero"><div><span>TRAINING FIELD</span><h2>训练场</h2><p>自由验证配招、命中、克制、会心和换人。训练结果不会写入任何正式档案。</p></div><b>NO SAVE<small>本场不保存</small></b></section><div class="pg-training-modes"><button class="pg-training-mode ${trainingMode === 'self' ? 'active' : ''}" data-training-mode="self"><span>SELF PRACTICE</span><strong>自我修行</strong><small>选择双方阵容与技能，并由你轮流控制双方行动。</small><i>${trainingMode === 'self' ? '✓' : '选择'}</i></button><button class="pg-training-mode ${trainingMode === 'ai' ? 'active' : ''}" data-training-mode="ai"><span>AI SCRIMMAGE</span><strong>实战演练</strong><small>只配置我方队伍，AI 从 PokeAPI 随机生成对手。</small><i>${trainingMode === 'ai' ? '✓' : '选择'}</i></button></div><div class="pg-training-size"><span>对战规模</span>${([1, 3, 6] as BattleSize[]).map((size) => `<button class="pg-choice ${trainingSize === size ? 'active' : ''}" data-training-size="${size}">${size}v${size}</button>`).join('')}</div><button class="pg-button primary pg-large-action" id="pg-start-training-setup" ${carriedPokemon.length < trainingSize ? 'disabled' : ''}>配置 ${trainingSize}v${trainingSize} 队伍 →</button>`, '训练场 · 自由测试，不保存进度');
  bindHubNavigation();
  body().querySelectorAll<HTMLButtonElement>('[data-training-mode]').forEach((button) => button.addEventListener('click', () => {
    trainingMode = button.dataset.trainingMode as TrainingMode;
    renderTrainingHub();
  }));
  body().querySelectorAll<HTMLButtonElement>('[data-training-size]').forEach((button) => button.addEventListener('click', () => {
    trainingSize = Number(button.dataset.trainingSize) as BattleSize;
    renderTrainingHub();
  }));
  body().querySelector<HTMLButtonElement>('#pg-start-training-setup')?.addEventListener('click', () => {
    void beginPreparation({ purpose: 'training', size: trainingSize, trainingMode });
  });
}

function renderDifficultySettings(): void {
  if (!progress) return;
  const current = progress.settings.battleDifficulty;
  const locked = progress.adventure.activeRun?.status === 'active' || progress.tournament.activeRun?.status === 'active';
  const choices: Array<{ id: BattleDifficulty; title: string; detail: string; flavor: string }> = [
    { id: 'easy', title: '小白训练家', detail: '对手低 8–10 级', flavor: '适合熟悉队伍、技能与属性克制。' },
    { id: 'normal', title: '资深训练家', detail: '对手高 5–8 级', flavor: '需要稳定配招、换人与完整队伍。' },
    { id: 'master', title: '贝壳梦大师', detail: '对手高 10–15 级', flavor: '为追求极限策略的训练家准备。' },
  ];
  renderFrame(`${hubNavigation('difficulty')}<section class="pg-settings-hero"><span>BATTLE DIFFICULTY</span><h2>选择你的挑战强度</h2><p>${locked ? '当前连战或大赛已经锁定难度，结束或放弃后才能修改。' : '难度只改变对手等级与相应属性，不影响徽章资格。'}</p></section><div class="pg-settings-grid">${choices.map((choice) => `<button class="pg-settings-card ${current === choice.id ? 'active' : ''}" data-battle-difficulty="${choice.id}" ${locked ? 'disabled' : ''}><span>${current === choice.id ? '当前难度' : '选择难度'}</span><strong>${choice.title}</strong><b>${choice.detail}</b><small>${choice.flavor}</small><i>${current === choice.id ? '✓' : '→'}</i></button>`).join('')}</div>`);
  bindHubNavigation();
  body().querySelectorAll<HTMLButtonElement>('[data-battle-difficulty]').forEach((button) => button.addEventListener('click', async () => {
    try {
      progress = await sendCampaign({ type: 'SET_BATTLE_DIFFICULTY', difficulty: button.dataset.battleDifficulty as BattleDifficulty });
      renderDifficultySettings();
    } catch (error) { renderError(error instanceof Error ? error.message : '难度修改失败', renderDifficultySettings); }
  }));
}

function renderGymHub(): void {
  if (!progress) return;
  const positions = [
    { left: 16, top: 22 }, { left: 38, top: 20 }, { left: 79, top: 22 }, { left: 84, top: 48 },
    { left: 73, top: 78 }, { left: 47, top: 80 }, { left: 17, top: 70 }, { left: 59, top: 14 },
  ];
  const nodes = gyms.map((gym, index) => {
    const locked = index > progress!.badges.length;
    const cleared = progress!.badges.includes(gym.id);
    const current = !cleared && index === progress!.badges.length;
    const record = progress!.gymRecords[gym.id];
    const position = positions[index];
    const edgeClass = `${[2, 3, 4].includes(index) ? 'edge-right' : ''} ${[4, 5].includes(index) ? 'edge-bottom' : ''}`;
    return `<button class="pg-map-node ${edgeClass} ${locked ? 'locked' : ''} ${cleared ? 'cleared' : ''} ${current ? 'current' : ''}" data-gym-id="${gym.id}" ${locked ? 'disabled' : ''} style="--node-left:${position.left}%;--node-top:${position.top}%;--gym-accent:${gym.accent}" aria-label="${escapeHtml(gym.name)}，${locked ? '尚未解锁' : cleared ? '已获得徽章' : '当前可挑战'}"><i>${locked ? '🔒' : cleared ? '✓' : gym.order}</i><span><strong>${escapeHtml(gym.name)}</strong><small>${locked ? '尚未解锁' : cleared ? `${gym.badgeName} · ${record?.bestScore ?? 0} 分` : '当前目的地'}</small></span></button>`;
  }).join('');
  const fallback = gyms.map((gym, index) => {
    const locked = index > progress!.badges.length;
    const cleared = progress!.badges.includes(gym.id);
    return `<button data-gym-id="${gym.id}" ${locked ? 'disabled' : ''}><b>${String(gym.order).padStart(2, '0')}</b><span><strong>${escapeHtml(gym.name)}</strong><small>${locked ? '尚未解锁' : cleared ? gym.badgeName : '当前可挑战'}</small></span><i>${cleared ? '✓' : locked ? '🔒' : '→'}</i></button>`;
  }).join('');
  const mapUrl = escapeHtml(chrome.runtime.getURL('assets/gym-region-map.webp'));
  renderFrame(`${hubNavigation('gyms')}<div class="pg-section-heading pg-map-heading"><div><span>GYM PILGRIMAGE · ${progress.badges.length}/8</span><h3>八大道馆巡礼</h3><p>沿地图依次完成八项试炼。1v1 为练习，3v3 或 6v6 胜利可获得徽章。</p></div></div><section class="pg-map-shell"><div class="pg-map-scene" style="--gym-map:url('${mapUrl}')"><svg class="pg-map-route" viewBox="0 0 1000 562" preserveAspectRatio="none" aria-hidden="true"><polyline points="160,124 380,112 790,124 840,270 730,438 470,450 170,394 590,79"/></svg>${nodes}<div class="pg-map-legend"><span><i class="cleared"></i>已完成</span><span><i class="current"></i>当前目标</span><span><i class="locked"></i>未解锁</span></div></div></section><div class="pg-map-fallback" aria-label="道馆文字列表">${fallback}</div>`, '道馆巡礼 · 点击地图节点开始挑战');
  bindHubNavigation();
  body().querySelectorAll<HTMLButtonElement>('[data-gym-id]').forEach((button) => button.addEventListener('click', () => {
    const gym = gymById(button.dataset.gymId ?? '');
    if (gym) renderGymDetail(gym);
  }));
}

function renderGymDetail(gym: GymConfig): void {
  selectedGym = gym;
  const art = safeImageUrl(gym.opponent.spriteUrl);
  const record = progress?.gymRecords[gym.id];
  renderFrame(`<div class="pg-section-heading"><div><span>GYM ${String(gym.order).padStart(2, '0')}</span><h3>${escapeHtml(gym.name)}</h3><p>${escapeHtml(gym.description)}</p></div><button class="pg-button" id="pg-back-hub">返回路线</button></div><section class="pg-gym-detail" style="--gym-accent:${gym.accent}"><div><span>${escapeHtml(gym.badgeName)}</span><h2>${escapeHtml(typeLabel(gym.themeType))}系馆主正在等待</h2><p>等级随本场队伍自适应 · ${record ? `${record.wins} 胜 / ${record.attempts} 战` : '尚无记录'}</p><div class="pg-rule-options"><button class="pg-rule" data-gym-size="1"><b>1v1</b><small>练习，不授予徽章</small></button><button class="pg-rule" data-gym-size="3" ${carriedPokemon.length < 3 ? 'disabled' : ''}><b>3v3</b><small>正式徽章战</small></button><button class="pg-rule" data-gym-size="6" ${carriedPokemon.length < 6 ? 'disabled' : ''}><b>6v6</b><small>完整馆主阵容</small></button></div></div>${art ? `<img src="${escapeHtml(art)}" alt="${escapeHtml(gym.opponent.name)}">` : ''}</section>`);
  body().querySelector<HTMLButtonElement>('#pg-back-hub')?.addEventListener('click', () => renderHub('gyms'));
  body().querySelectorAll<HTMLButtonElement>('[data-gym-size]').forEach((button) => button.addEventListener('click', () => {
    void beginPreparation({ purpose: 'gym', size: Number(button.dataset.gymSize) as BattleSize, gymId: gym.id });
  }));
}

async function beginPreparation(context: PreparationContext): Promise<void> {
  preparation = context;
  if (context.purpose === 'training') trainingEnemies = [];
  selectedTeam = [];
  preparedTeam = [];
  preparingIndex = 0;
  renderLoading('正在重新读取当前携带精灵……');
  try {
    carriedPokemon = await fetchCarriedPokemonWithDomFallback();
    renderRosterSelection();
  } catch (error) {
    renderError(error instanceof Error ? error.message : '读取携带精灵失败', () => { void beginPreparation(context); });
  }
}

function communityPokemonCard(pokemon: CommunityPokemon, index: number): string {
  const selectedIndex = selectedTeam.indexOf(pokemon);
  const label = pokemon.nickname !== pokemon.name ? `${pokemon.nickname}（${pokemon.name}）` : pokemon.name;
  const sprite = safeImageUrl(pokemon.spriteUrl);
  return `<button class="pg-card ${selectedIndex >= 0 ? 'selected' : ''}" data-pokemon-index="${index}">${selectedIndex >= 0 ? `<span class="pg-selection-order">${selectedIndex + 1}</span>` : ''}<div class="pg-pokemon">${sprite ? `<img class="pg-sprite" src="${escapeHtml(sprite)}" alt="">` : '<div class="pg-sprite pg-sprite-placeholder">?</div>'}<div><div class="pg-name">${escapeHtml(label)}</div><div class="pg-meta">No.${pokemon.pokedexNo} · LV.${pokemon.level}</div>${typeBadges(pokemon.types)}</div></div>${hpBar(pokemon.hpCurrent, pokemon.hpMax)}<div class="pg-meta">HP ${pokemon.hpCurrent}/${pokemon.hpMax}</div><div class="pg-stats">${[['攻击', pokemon.stats.attack], ['防御', pokemon.stats.defense], ['特攻', pokemon.stats.specialAttack], ['特防', pokemon.stats.specialDefense], ['速度', pokemon.stats.speed]].map(([name, value]) => `<span class="pg-stat">${name}<strong>${value}</strong></span>`).join('')}</div></button>`;
}

function renderRosterSelection(): void {
  if (!preparation) return;
  const ready = selectedTeam.length === preparation.size;
  const title = preparation.purpose === 'adventure' ? '登记连战六人队'
    : preparation.purpose === 'tournament' ? '登记本轮大赛队伍'
      : preparation.purpose === 'training' ? `配置训练场 ${preparation.size} 人队伍` : `准备挑战 ${selectedGym.name}`;
  renderFrame(`<div class="pg-section-heading"><div><span>TEAM REGISTRATION</span><h3>${escapeHtml(title)}</h3><p>按顺序选择 ${preparation.size} 只；开战后成员和技能将锁定。</p></div><button class="pg-button" id="pg-cancel-preparation">取消</button></div><div class="pg-grid">${carriedPokemon.map(communityPokemonCard).join('')}</div><div class="pg-team-footer"><span class="pg-muted">已选择 ${selectedTeam.length}/${preparation.size}</span><button class="pg-button primary" id="pg-prepare-moves" ${ready ? '' : 'disabled'}>逐只配置技能 →</button></div>`);
  body().querySelector<HTMLButtonElement>('#pg-cancel-preparation')?.addEventListener('click', () => renderHub(preparation?.purpose === 'gym' ? 'gyms' : preparation?.purpose === 'adventure' ? 'adventure' : preparation?.purpose === 'tournament' ? 'tournament' : 'training'));
  body().querySelectorAll<HTMLButtonElement>('[data-pokemon-index]').forEach((button) => button.addEventListener('click', () => {
    const pokemon = carriedPokemon[Number(button.dataset.pokemonIndex)];
    if (!pokemon) return;
    const selectedIndex = selectedTeam.indexOf(pokemon);
    if (selectedIndex >= 0) selectedTeam.splice(selectedIndex, 1);
    else if (preparation!.size === 1) selectedTeam = [pokemon];
    else if (selectedTeam.length < preparation!.size) selectedTeam.push(pokemon);
    renderRosterSelection();
  }));
  body().querySelector<HTMLButtonElement>('#pg-prepare-moves')?.addEventListener('click', () => {
    if (selectedTeam.length !== preparation?.size) return;
    preparedTeam = [];
    preparingIndex = 0;
    selectedPokemon = selectedTeam[0];
    void loadMovesForSelectedPokemon();
  });
}

async function loadMovesForSelectedPokemon(): Promise<void> {
  if (!selectedPokemon) return;
  renderLoading(`正在读取 ${selectedPokemon.nickname || selectedPokemon.name} 的技能……`);
  try {
    const response = await sendMoveRequest(selectedPokemon);
    moveOptions = response.options;
    selectedArtworkUrl = safeImageUrl(response.artworkUrl) ?? safeImageUrl(selectedPokemon.spriteUrl);
    selectedMoveIds = new Set(response.defaults);
    renderMoveSelection(response.source);
  } catch {
    moveOptions = fillMoves([], selectedPokemon.types);
    selectedArtworkUrl = safeImageUrl(selectedPokemon.spriteUrl);
    selectedMoveIds = new Set(moveOptions.map((move) => move.id));
    renderMoveSelection('fallback');
  }
}

function renderMoveSelection(source: MoveOptionsResponse['source']): void {
  if (!selectedPokemon || !preparation) return;
  const label = selectedPokemon.nickname || selectedPokemon.name;
  const artwork = safeImageUrl(selectedArtworkUrl ?? selectedPokemon.spriteUrl);
  const fallback = safeImageUrl(selectedPokemon.spriteUrl);
  const last = preparingIndex === selectedTeam.length - 1;
  const sourceLabel = source === 'fallback' ? '本地技能' : source === 'mixed' ? 'PokeAPI · 含本地补足' : 'PokeAPI';
  const moves = moveOptions.map((move) => `<button class="${selectedMoveIds.has(move.id) ? 'selected' : ''}" data-move-id="${escapeHtml(move.id)}"><strong>${escapeHtml(move.displayName)}${move.source === 'fallback' ? '<em>本地补足</em>' : ''}</strong><small>${escapeHtml(typeLabel(move.type))} · ${escapeHtml(moveSummary(move))} · 命中 ${move.accuracy}%</small>${moveTooltipMarkup(move)}</button>`).join('');
  const progressMarkup = selectedTeam.map((pokemon, index) => `<span class="${index < preparingIndex ? 'done' : index === preparingIndex ? 'active' : ''}">${index + 1}<b>${escapeHtml(pokemon.nickname || pokemon.name)}</b></span>`).join('');
  renderFrame(`<div class="pg-section-heading"><div><span>MOVE SET · ${preparingIndex + 1}/${selectedTeam.length}</span><h3>配置我方技能</h3><p>选择四个技能；将鼠标悬停在技能上可查看详细效果。${preparation.purpose === 'adventure' ? '连战开始后无法更改。' : '本场战斗结束后解除锁定。'}</p></div><button class="pg-button" id="pg-back-roster">重新选队</button></div><div class="pg-preparation-progress">${progressMarkup}</div><article class="pg-training-enemy pg-player-move-card"><header>${artwork ? `<img src="${escapeHtml(artwork)}" ${fallback ? `data-fallback-src="${escapeHtml(fallback)}"` : ''} alt="">` : '<i>?</i>'}<span><strong>${escapeHtml(label)}</strong><small>No.${selectedPokemon.pokedexNo} · LV.${selectedPokemon.level}</small>${typeBadges(selectedPokemon.types)}</span><b class="pg-player-slot">第 ${preparingIndex + 1} 位</b></header><div class="pg-training-enemy-moves">${moves}</div><footer class="pg-player-loadout-footer"><span>${selectedMoveIds.size}/4 技能 · ${sourceLabel}</span><button class="pg-button primary" id="pg-confirm-loadout" ${selectedMoveIds.size === 4 ? '' : 'disabled'}>${last ? '确认登记 →' : '保存并配置下一只 →'}</button></footer></article>`);
  body().querySelector<HTMLButtonElement>('#pg-back-roster')?.addEventListener('click', renderRosterSelection);
  body().querySelectorAll<HTMLButtonElement>('[data-move-id]').forEach((button) => button.addEventListener('click', () => {
    const id = button.dataset.moveId ?? '';
    if (selectedMoveIds.has(id)) selectedMoveIds.delete(id);
    else if (selectedMoveIds.size < 4) selectedMoveIds.add(id);
    renderMoveSelection(source);
  }));
  body().querySelector<HTMLButtonElement>('#pg-confirm-loadout')?.addEventListener('click', confirmLoadout);
}

function toBattlePokemon(fighter: PreparedFighter): BattlePokemon {
  const pokemon = fighter.pokemon;
  return {
    instanceId: `community-${pokemon.sourceId}`, name: pokemon.nickname || pokemon.name, level: Math.max(1, Math.min(100, pokemon.level)),
    types: pokemon.types.map(normalizeType), stats: { ...pokemon.stats }, maxHp: Math.max(1, pokemon.hpMax, pokemon.stats.hp),
    hp: Math.max(1, pokemon.hpMax, pokemon.stats.hp), spriteUrl: fighter.artworkUrl ?? pokemon.spriteUrl,
    moves: fighter.moves.slice(0, 4),
  };
}

function trainingPokemonToBattle(
  response: TrainingPokemonResponse, level: number, index: number, prefix: string, selectedIds = response.moves.defaults,
): BattlePokemon {
  const safeLevel = Math.max(1, Math.round(level));
  const stats = opponentStats(safeLevel, response.profile.battleRole, response.profile.speedBias);
  const selected = new Set(selectedIds);
  return {
    instanceId: `${prefix}-${response.profile.pokedexNo}-${index}`,
    name: response.profile.name,
    level: safeLevel,
    types: response.profile.types.map(normalizeType),
    stats,
    maxHp: stats.hp,
    hp: stats.hp,
    spriteUrl: response.profile.spriteUrl,
    moves: fillMoves(response.moves.options.filter((move) => selected.has(move.id)), response.profile.types),
    battleRole: response.profile.battleRole,
    speedBias: response.profile.speedBias,
  };
}

function startTrainingBattle(
  players: BattlePokemon[], opponents: BattlePokemon[], mode: TrainingMode, seed: number,
): void {
  const levels = opponents.map((pokemon) => pokemon.level);
  engine = new BattleEngine(players, opponents, seed, { opponentControl: mode === 'self' ? 'manual' : 'ai' });
  matchContext = {
    kind: 'training', targetId: `training-${mode}`, battleSize: players.length, trainingMode: mode, trainingSeed: seed,
    trainingFallbackMoves: opponents.flatMap((pokemon) => pokemon.moves).filter((move) => move.source === 'fallback').length,
    difficulty: progress?.settings.battleDifficulty ?? 'easy', playerBenchmark: calculateTeamBenchmark(players),
    opponentLevelMin: Math.min(...levels), opponentLevelMax: Math.max(...levels),
  };
  matchSettled = false;
  animationLocked = false;
  pendingManualPlayerAction = null;
  renderBattle();
}

async function startAiTraining(players: BattlePokemon[], size: BattleSize): Promise<void> {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const difficulty = progress?.settings.battleDifficulty ?? 'easy';
  const levels = distributeOpponentLevels(calculateTeamBenchmark(players), difficulty, size);
  renderLoading(`正在按随机种子 ${seed} 生成 AI 队伍……`);
  try {
    const responses = await sendRandomTrainingTeam(size, levels, seed);
    const opponents = responses.map((response, index) => trainingPokemonToBattle(response, levels[index], index, 'training-ai'));
    startTrainingBattle(players, opponents, 'ai', seed);
  } catch (error) {
    renderError(error instanceof Error ? error.message : 'AI 随机队伍生成失败', () => { void startAiTraining(players, size); });
  }
}

function renderTrainingEnemyBuilder(): void {
  if (!preparation || preparation.purpose !== 'training') return;
  const ready = trainingEnemies.length === preparation.size && trainingEnemies.every((enemy) => enemy.selectedMoveIds.size === 4);
  const cards = trainingEnemies.map((enemy, index) => {
    const art = safeImageUrl(enemy.profile.spriteUrl);
    const fallbackCount = enemy.moves.options.filter((move) => move.source === 'fallback').length;
    const sourceLabel = enemy.moves.source === 'fallback' ? '本地备用技能' : enemy.moves.source === 'mixed' ? `PokeAPI · ${fallbackCount} 个本地补足` : 'PokeAPI';
    return `<article class="pg-training-enemy"><header>${art ? `<img src="${escapeHtml(art)}" alt="">` : '<i>?</i>'}<span><strong>${escapeHtml(enemy.profile.name)}</strong><small>No.${enemy.profile.pokedexNo} · LV.${enemy.level}</small>${typeBadges(enemy.profile.types)}</span><button data-training-remove="${index}" aria-label="移除">×</button></header><div class="pg-training-enemy-moves">${enemy.moves.options.map((move) => `<button class="${enemy.selectedMoveIds.has(move.id) ? 'selected' : ''}" data-training-enemy="${index}" data-training-move="${escapeHtml(move.id)}"><strong>${escapeHtml(move.displayName)}${move.source === 'fallback' ? '<em>本地补足</em>' : ''}</strong><small>${escapeHtml(moveSummary(move))}</small>${moveTooltipMarkup(move)}</button>`).join('')}</div><footer>${enemy.selectedMoveIds.size}/4 技能 · ${sourceLabel}</footer></article>`;
  }).join('');
  const canAdd = trainingEnemies.length < preparation.size;
  renderFrame(`${hubNavigation('training')}<div class="pg-section-heading"><div><span>SELF PRACTICE · OPPONENT SETUP</span><h3>配置敌方 ${preparation.size} 人队伍</h3><p>按全国图鉴编号或 PokeAPI 英文名称搜索；等级在加入队伍后锁定，需修改时可移除重选。</p></div><button class="pg-button" id="pg-training-reselect-player">重选我方</button></div><form class="pg-training-search" id="pg-training-search"><label><span>宝可梦编号 / 英文名</span><input name="query" placeholder="例如 25 或 pikachu" required ${canAdd ? '' : 'disabled'}></label><label><span>等级</span><input name="level" type="number" min="1" max="100" value="50" required ${canAdd ? '' : 'disabled'}></label><button class="pg-button primary" ${canAdd ? '' : 'disabled'}>搜索并加入</button></form><div class="pg-training-enemy-list">${cards || '<div class="pg-history-empty">尚未添加敌方宝可梦。</div>'}</div><div class="pg-team-footer"><span class="pg-muted">敌方队伍 ${trainingEnemies.length}/${preparation.size} · 每只选择四个技能</span><button class="pg-button primary" id="pg-start-self-training" ${ready ? '' : 'disabled'}>开始自我修行 →</button></div>`, '训练场 · 配置敌方队伍');
  bindHubNavigation();
  body().querySelector<HTMLButtonElement>('#pg-training-reselect-player')?.addEventListener('click', renderRosterSelection);
  body().querySelector<HTMLFormElement>('#pg-training-search')?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!preparation || trainingEnemies.length >= preparation.size) return;
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement)) return;
    const data = new FormData(form);
    const query = String(data.get('query') ?? '').trim();
    const level = Math.max(1, Math.min(100, Number(data.get('level') ?? 50)));
    renderLoading(`正在从 PokeAPI 查询 ${query}……`);
    void sendTrainingPokemon(query, level).then((response) => {
      trainingEnemies.push({ ...response, level, selectedMoveIds: new Set(response.moves.defaults) });
      renderTrainingEnemyBuilder();
    }).catch((error) => renderError(error instanceof Error ? error.message : '宝可梦查询失败', renderTrainingEnemyBuilder));
  });
  body().querySelectorAll<HTMLButtonElement>('[data-training-remove]').forEach((button) => button.addEventListener('click', () => {
    trainingEnemies.splice(Number(button.dataset.trainingRemove), 1);
    renderTrainingEnemyBuilder();
  }));
  body().querySelectorAll<HTMLButtonElement>('[data-training-enemy][data-training-move]').forEach((button) => button.addEventListener('click', () => {
    const enemy = trainingEnemies[Number(button.dataset.trainingEnemy)];
    const id = button.dataset.trainingMove ?? '';
    if (!enemy) return;
    if (enemy.selectedMoveIds.has(id)) enemy.selectedMoveIds.delete(id);
    else if (enemy.selectedMoveIds.size < 4) enemy.selectedMoveIds.add(id);
    renderTrainingEnemyBuilder();
  }));
  body().querySelector<HTMLButtonElement>('#pg-start-self-training')?.addEventListener('click', () => {
    if (!preparation || !ready) return;
    const players = preparedTeam.map(toBattlePokemon);
    const opponents = trainingEnemies.map((enemy, index) => trainingPokemonToBattle(
      enemy, enemy.level, index, 'training-self', [...enemy.selectedMoveIds],
    ));
    startTrainingBattle(players, opponents, 'self', crypto.getRandomValues(new Uint32Array(1))[0]);
  });
}

function confirmLoadout(): void {
  if (!selectedPokemon || selectedMoveIds.size !== 4) return;
  preparedTeam.push({ pokemon: selectedPokemon, artworkUrl: selectedArtworkUrl, moves: moveOptions.filter((move) => selectedMoveIds.has(move.id)) });
  if (preparedTeam.length < selectedTeam.length) {
    preparingIndex += 1;
    selectedPokemon = selectedTeam[preparingIndex];
    selectedArtworkUrl = undefined;
    void loadMovesForSelectedPokemon();
    return;
  }
  void finishPreparation();
}

async function finishPreparation(): Promise<void> {
  if (!preparation) return;
  const players = preparedTeam.map(toBattlePokemon);
  if (preparation.purpose === 'gym') {
    const gym = gymById(preparation.gymId ?? '');
    if (gym) startBattle(players, gymRoster(gym, preparation.size), { kind: 'gym', targetId: gym.id, battleSize: preparation.size });
    return;
  }
  if (preparation.purpose === 'adventure') {
    renderLoading('正在生成本次随机八馆路线……');
    try {
      progress = await sendCampaign({
        type: 'START_ADVENTURE', seed: crypto.getRandomValues(new Uint32Array(1))[0],
        recoveryMode: preparation.adventureRecoveryMode, opponentSize: preparation.adventureFormat, roster: players,
        battleDifficulty: progress?.settings.battleDifficulty ?? 'easy', levelBenchmark: calculateTeamBenchmark(players),
      });
      adventureSelection = [];
      renderAdventureHub();
    } catch (error) {
      renderError(error instanceof Error ? error.message : '连战创建失败', () => { void finishPreparation(); });
    }
    return;
  }
  if (preparation.purpose === 'training') {
    if (preparation.trainingMode === 'ai') {
      await startAiTraining(players, preparation.size);
    } else {
      trainingEnemies = [];
      renderTrainingEnemyBuilder();
    }
    return;
  }
  const run = progress?.tournament.activeRun;
  const opponent = run ? currentTournamentOpponent(run) : undefined;
  if (run && opponent) startBattle(
    players, tournamentTeam(opponent),
    { kind: 'tournament', targetId: opponent.id, battleSize: 6 }, undefined, run.battleDifficulty,
  );
}

function renderAdventureHub(): void {
  if (!progress) return;
  const unlocked = progress.badges.length === gyms.length;
  const run = progress.adventure.activeRun;
  if (!unlocked) {
    renderFrame(`${hubNavigation('adventure')}<div class="pg-locked-feature"><span>LOCKED</span><h2>八馆连战尚未开放</h2><p>集齐八枚道馆徽章后，才能登记固定六人队并挑战随机八馆路线。</p><b>${progress.badges.length}/8 徽章</b></div>`);
    bindHubNavigation();
    return;
  }
  if (!run || run.status !== 'active') {
    const archive = progress.adventure.archivedRuns.slice(0, 5).map((item) => `<div class="pg-archive-row"><strong>${item.status === 'completed' ? '通关' : '失败'} · ${item.opponentSize}v${item.opponentSize}</strong><span>${item.recoveryMode === 'full-rest' ? '充分休整' : '艰苦补给'} · ${Math.min(item.gymIndex, 8)}/8 · ${new Date(item.startedAt).toLocaleDateString()}</span></div>`).join('');
    renderFrame(`${hubNavigation('adventure')}<section class="pg-hub-hero adventure"><div><span>EIGHT GYM GAUNTLET</span><h2>随机八馆连战</h2><p>登记六只精灵后全程锁定。倒下的精灵不能复活，任意一战失败则本次连战结束。</p></div><b>${progress.adventure.completions}<small>次通关</small></b></section><div class="pg-adventure-setup"><div><span>休息方式</span><button class="pg-choice ${adventureRecoveryMode === 'full-rest' ? 'active' : ''}" data-adventure-recovery="full-rest">充分休整 · 幸存者回满</button><button class="pg-choice ${adventureRecoveryMode === 'scarce-supplies' ? 'active' : ''}" data-adventure-recovery="scarce-supplies">艰苦补给 · 恢复 50% 最大 HP</button></div><div><span>馆主规模</span><button class="pg-choice ${adventureFormat === 3 ? 'active' : ''}" data-adventure-format="3">固定 3v3</button><button class="pg-choice ${adventureFormat === 6 ? 'active' : ''}" data-adventure-format="6">固定 6v6</button></div></div>${run ? `<div class="pg-run-summary ${run.status}"><strong>${run.status === 'completed' ? '上次连战完成' : '上次连战失败'}</strong><span>推进 ${Math.min(run.gymIndex, 8)}/8 · ${run.score} 分</span></div>` : ''}<button class="pg-button primary pg-large-action" id="pg-register-adventure">登记六人队并开始</button>${archive ? `<div class="pg-archive"><h4>最近连战</h4>${archive}</div>` : ''}`);
    bindHubNavigation();
    body().querySelectorAll<HTMLButtonElement>('[data-adventure-recovery]').forEach((button) => button.addEventListener('click', () => { adventureRecoveryMode = button.dataset.adventureRecovery as AdventureRecoveryMode; renderAdventureHub(); }));
    body().querySelectorAll<HTMLButtonElement>('[data-adventure-format]').forEach((button) => button.addEventListener('click', () => { adventureFormat = Number(button.dataset.adventureFormat) as 3 | 6; renderAdventureHub(); }));
    body().querySelector<HTMLButtonElement>('#pg-register-adventure')?.addEventListener('click', () => { void beginPreparation({ purpose: 'adventure', size: 6, adventureRecoveryMode, adventureFormat }); });
    return;
  }

  const gym = gymById(run.gymOrder[run.gymIndex]);
  if (!gym) return;
  const alive = run.roster.filter((pokemon) => pokemon.hp > 0);
  const required = Math.min(run.opponentSize, alive.length);
  adventureSelection = adventureSelection.filter((id) => alive.some((pokemon) => pokemon.instanceId === id)).slice(0, required);
  if (!adventureSelection.length) adventureSelection = alive.slice(0, required).map((pokemon) => pokemon.instanceId ?? '');
  const route = run.gymOrder.map((id, index) => `<span class="${index < run.gymIndex ? 'done' : index === run.gymIndex ? 'active' : ''}">${index + 1}<b>${escapeHtml(gymById(id)?.name ?? id)}</b></span>`).join('');
  const roster = run.roster.map((pokemon) => {
    const selected = adventureSelection.includes(pokemon.instanceId ?? '');
    const art = safeImageUrl(pokemon.spriteUrl);
    return `<button class="pg-adventure-fighter ${selected ? 'selected' : ''} ${pokemon.hp <= 0 ? 'fainted' : ''}" data-adventure-fighter="${escapeHtml(pokemon.instanceId)}" ${pokemon.hp <= 0 ? 'disabled' : ''}>${art ? `<img src="${escapeHtml(art)}" alt="">` : ''}<span><strong>${escapeHtml(pokemon.name)}</strong><small>HP ${pokemon.hp}/${pokemon.maxHp}</small>${hpBar(pokemon.hp, pokemon.maxHp)}</span><i>${pokemon.hp <= 0 ? '倒下' : selected ? '出战' : '后备'}</i></button>`;
  }).join('');
  const lockedLevels = distributeOpponentLevels(run.levelBenchmark, run.battleDifficulty, run.opponentSize);
  renderFrame(`${hubNavigation('adventure')}<div class="pg-section-heading"><div><span>GAUNTLET · ${run.gymIndex + 1}/8</span><h3>下一站：${escapeHtml(gym.name)}</h3><p>${run.recoveryMode === 'full-rest' ? '充分休整' : '艰苦补给'} · ${battleDifficultyLabels[run.battleDifficulty]} · 对手 LV.${Math.min(...lockedLevels)}–${Math.max(...lockedLevels)}</p></div><button class="pg-button" id="pg-abandon-adventure">放弃连战</button></div><div class="pg-route-strip">${route}</div><div class="pg-adventure-roster">${roster}</div><div class="pg-team-footer"><span class="pg-muted">本场选择 ${adventureSelection.length}/${required} 只，对方 ${run.opponentSize} 只</span><button class="pg-button primary" id="pg-start-adventure-battle" ${adventureSelection.length === required ? '' : 'disabled'}>进入 ${adventureSelection.length}v${run.opponentSize} →</button></div>`, `八馆连战 · 第 ${run.gymIndex + 1} 战`);
  bindHubNavigation();
  body().querySelectorAll<HTMLButtonElement>('[data-adventure-fighter]').forEach((button) => button.addEventListener('click', () => {
    const id = button.dataset.adventureFighter ?? '';
    const index = adventureSelection.indexOf(id);
    if (index >= 0) adventureSelection.splice(index, 1);
    else if (adventureSelection.length < required) adventureSelection.push(id);
    renderAdventureHub();
  }));
  body().querySelector<HTMLButtonElement>('#pg-start-adventure-battle')?.addEventListener('click', () => {
    const players = adventureSelection.map((id) => run.roster.find((pokemon) => pokemon.instanceId === id)).filter((pokemon): pokemon is BattlePokemon => Boolean(pokemon));
    startBattle(players, gymRoster(gym, run.opponentSize), { kind: 'adventure', targetId: gym.id, battleSize: run.opponentSize }, run.levelBenchmark, run.battleDifficulty);
  });
  body().querySelector<HTMLButtonElement>('#pg-abandon-adventure')?.addEventListener('click', async () => {
    progress = await sendCampaign({ type: 'ABANDON_ADVENTURE' });
    renderAdventureHub();
  });
}

function bracketMarkup(run: TournamentRun): string {
  const entrantMarkup = (id: string, winnerId?: string) => {
    const entrant = run.entrants.find((candidate) => candidate.id === id);
    if (!entrant) return '<span>待定</span>';
    if (entrant.isPlayer) return `<span class="pg-bracket-entrant player ${winnerId === id ? 'winner' : ''}"><i>我</i><b>${escapeHtml(entrant.name)}</b></span>`;
    const team = entrant.signatureTeamIds.map(tournamentPokemonById).filter((pokemon): pokemon is BattlePokemon => Boolean(pokemon));
    const ace = tournamentPokemonById(entrant.aceId ?? '') ?? team[team.length - 1];
    const aceArt = safeImageUrl(ace?.spriteUrl);
    const preview = team.map((pokemon) => {
      const art = safeImageUrl(pokemon.spriteUrl);
      const isAce = pokemon.instanceId === entrant.aceId;
      return `<div class="pg-preview-pokemon ${isAce ? 'ace' : ''}">${art ? `<img src="${escapeHtml(art)}" alt="">` : ''}<span><strong>${escapeHtml(pokemon.name)}</strong><small>${pokemon.types.map(typeLabel).join(' · ')}</small></span>${isAce ? '<i>王牌</i>' : ''}</div>`;
    }).join('');
    return `<button class="pg-bracket-entrant ${winnerId === id ? 'winner' : ''}" style="--trainer-color:${escapeHtml(entrant.themeColor)}" type="button">${aceArt ? `<img src="${escapeHtml(aceArt)}" alt="">` : '<i>?</i>'}<b>${escapeHtml(entrant.name)}</b><div class="pg-team-preview" role="tooltip"><header><span>招牌六人队</span><strong>${escapeHtml(entrant.name)}</strong></header><div>${preview}</div></div></button>`;
  };
  const labels = ['十六强', '八强', '半决赛', '决赛'];
  return `<div class="pg-bracket">${labels.map((label, round) => {
    const expected = 8 / (2 ** round);
    const matches = run.rounds[round] ?? [];
    return `<section><h4>${label}</h4>${Array.from({ length: expected }, (_, index) => {
      const match = matches[index];
      if (!match) return '<div class="pg-bracket-match pending"><span>待定</span><span>待定</span></div>';
      return `<div class="pg-bracket-match ${match.isPlayerMatch ? 'player' : ''}">${entrantMarkup(match.entrantAId, match.winnerId)}${entrantMarkup(match.entrantBId, match.winnerId)}</div>`;
    }).join('')}</section>`;
  }).join('')}</div>`;
}

function renderTournamentHub(): void {
  if (!progress) return;
  if (progress.badges.length < gyms.length) {
    renderFrame(`${hubNavigation('tournament')}<div class="pg-locked-feature"><span>LOCKED</span><h2>冠军大赛尚未开放</h2><p>获得全部八枚徽章后，将永久取得冠军大赛报名资格。</p><b>${progress.badges.length}/8 徽章</b></div>`);
    bindHubNavigation();
    return;
  }
  const run = progress.tournament.activeRun;
  if (!run || run.status !== 'active') {
    const archive = progress.tournament.archivedRuns.slice(0, 5).map((item) => `<div class="pg-archive-row"><strong>${item.status === 'champion' ? '冠军' : `止步第 ${item.currentRound + 1} 轮`}</strong><span>16 人签表 · ${new Date(item.startedAt).toLocaleDateString()}</span></div>`).join('');
    renderFrame(`${hubNavigation('tournament')}<section class="pg-hub-hero tournament"><div><span>CHAMPIONSHIP</span><h2>冠军大赛</h2><p>每届随机生成完整 16 人签表。固定 6v6，轮间满血并可重新组队，落败即淘汰。</p></div><b>${progress.tournament.championships}<small>次冠军</small></b></section>${run ? `<div class="pg-run-summary ${run.status}"><strong>${run.status === 'champion' ? '上一届成功夺冠' : '上一届止步淘汰赛'}</strong><span>累计报名 ${progress.tournament.entries} 届</span></div>` : ''}<button class="pg-button primary pg-large-action" id="pg-new-tournament">报名新一届大赛</button>${archive ? `<div class="pg-archive"><h4>历届成绩</h4>${archive}</div>` : ''}`);
    bindHubNavigation();
    body().querySelector<HTMLButtonElement>('#pg-new-tournament')?.addEventListener('click', async () => {
      renderLoading('正在进行 16 人随机抽签……');
      try {
        progress = await sendCampaign({ type: 'START_TOURNAMENT', seed: crypto.getRandomValues(new Uint32Array(1))[0], battleDifficulty: progress?.settings.battleDifficulty ?? 'easy' });
        renderTournamentHub();
      } catch (error) { renderError(error instanceof Error ? error.message : '大赛创建失败', renderTournamentHub); }
    });
    return;
  }
  const opponent = currentTournamentOpponent(run);
  renderFrame(`${hubNavigation('tournament')}<div class="pg-section-heading"><div><span>ROUND ${run.currentRound + 1}/4</span><h3>${['十六强赛', '八强赛', '半决赛', '冠军决赛'][run.currentRound]}</h3><p>本轮对手：${escapeHtml(opponent?.name ?? '待定')} · 悬浮或点击选手头像可查看招牌队</p></div><button class="pg-button primary" id="pg-prepare-tournament">准备本轮 6v6</button></div>${bracketMarkup(run)}`, `冠军大赛 · ${['十六强', '八强', '半决赛', '决赛'][run.currentRound]}`);
  bindHubNavigation();
  body().querySelector<HTMLButtonElement>('#pg-prepare-tournament')?.addEventListener('click', () => { void beginPreparation({ purpose: 'tournament', size: 6 }); });
}

function historyModeName(entry: BattleHistoryEntry): string {
  if (entry.mode === 'gym') return gymById(entry.targetId)?.name ?? '道馆战';
  if (entry.mode === 'adventure') return '八馆连战';
  return '冠军大赛';
}

function snapshotTeamMarkup(team: BattlePokemonSnapshot[], emptyMessage: string): string {
  if (!team.length) return `<div class="pg-history-empty">${escapeHtml(emptyMessage)}</div>`;
  return `<div class="pg-snapshot-team">${team.map((pokemon) => {
    const art = safeImageUrl(pokemon.spriteUrl);
    return `<article class="pg-snapshot-card ${pokemon.fainted ? 'fainted' : ''}">${art ? `<img src="${escapeHtml(art)}" alt="">` : '<div class="pg-snapshot-placeholder">?</div>'}<div class="pg-snapshot-copy"><header><span><strong>${escapeHtml(pokemon.name)}</strong><small>LV.${pokemon.level}</small></span>${typeBadges(pokemon.types)}</header><div class="pg-snapshot-hp"><span>HP ${pokemon.hp}/${pokemon.maxHp}</span>${hpBar(pokemon.hp, pokemon.maxHp)}</div><div class="pg-snapshot-moves">${pokemon.moves.map((move) => `<span title="${escapeHtml(moveEffectSummary(move))}">${escapeHtml(move.displayName)}<i>${escapeHtml(typeLabel(move.type))}</i></span>`).join('')}</div></div><b>${pokemon.fainted ? '倒下' : '幸存'}</b></article>`;
  }).join('')}</div>`;
}

function achievementAwardsMarkup(
  achievements: BattleAchievementAward[] | undefined, context: 'result' | 'history' | 'training',
): string {
  if (!achievements?.length) return '';
  const bonus = achievements.reduce((total, achievement) => total + achievement.points, 0);
  const heading = context === 'training' ? '训练场成就预览' : '本场勋章';
  const suffix = context === 'training' ? '正式战斗可获得' : '成就奖励';
  return `<section class="pg-achievement-awards ${context}"><header><span>${heading}</span><b>${suffix} +${bonus}</b></header><div>${achievements.map((achievement) => `<article><i>${escapeHtml(achievement.symbol)}</i><span><strong>${escapeHtml(achievement.title)}</strong><small>${escapeHtml(achievement.description)}</small></span><b>+${achievement.points}</b></article>`).join('')}</div></section>`;
}

function historyDetailMarkup(entry: BattleHistoryEntry): string {
  const score = entry.scoreBreakdown
    ? `<div class="pg-history-score-breakdown">${entry.scoreBreakdown.items.map((item) => `<span><b>${escapeHtml(item.label)}</b><small>${escapeHtml(item.detail)}</small><strong>${item.earned}</strong></span>`).join('')}</div>`
    : '<div class="pg-history-legacy">旧版本仅保存综合分数，没有保存评分明细。</div>';
  const achievements = achievementAwardsMarkup(entry.achievements, 'history');
  const scoreDetail = entry.achievementBonus ? `基础 ${entry.baseScore ?? entry.score - entry.achievementBonus} + 成就 ${entry.achievementBonus}` : `${entry.turns} 回合`;
  return `<div class="pg-history-detail"><div class="pg-history-detail-head ${entry.won ? 'win' : 'loss'}"><div><span>${entry.won ? 'VICTORY' : 'DEFEAT'}</span><strong>${escapeHtml(historyModeName(entry))}</strong><small>${battleDifficultyLabels[entry.difficulty]} · 对手 LV.${entry.opponentLevelMin}–${entry.opponentLevelMax} · ${scoreDetail}</small></div><b>${entry.score}<small>总分</small></b></div>${score}${achievements}<section><h4>我的参战队伍</h4>${snapshotTeamMarkup(entry.playerTeamSnapshot, '旧版本未保存玩家阵容。')}</section><section><h4>对手阵容</h4>${snapshotTeamMarkup(entry.opponentTeamSnapshot, '旧版本未保存对手阵容。')}</section></div>`;
}

function renderHistory(): void {
  if (!progress) return;
  const entries = progress.battleResults.slice(0, 20).map((entry, index) => `<article class="pg-history-entry"><button class="pg-history-row" data-history-index="${index}" aria-expanded="false"><span class="${entry.won ? 'win' : 'loss'}">${entry.won ? '胜' : '负'}</span><div><strong>${escapeHtml(historyModeName(entry))}</strong><small>${entry.battleSize}v${entry.battleSize} · ${battleDifficultyLabels[entry.difficulty]} · 对手 LV.${entry.opponentLevelMin}–${entry.opponentLevelMax} · ${entry.turns} 回合 · ${new Date(entry.savedAt).toLocaleString()}</small></div><b>${entry.score}</b><i>展开</i></button>${historyDetailMarkup(entry)}</article>`).join('');
  renderFrame(`${hubNavigation('history')}<section class="pg-stats-board"><div><strong>${progress.badges.length}</strong><span>永久徽章</span></div><div><strong>${progress.adventure.completions}</strong><span>连战通关</span></div><div><strong>${progress.tournament.championships}</strong><span>冠军次数</span></div><div><strong>${progress.battleResults.length}</strong><span>保存战绩</span></div></section><div class="pg-section-heading"><div><span>LOCAL HISTORY</span><h3>最近战绩</h3><p>点击任意记录，查看当场双方阵容、技能和最终状态。</p></div></div><div class="pg-history-list">${entries || '<div class="pg-muted">还没有战斗记录。</div>'}</div>`);
  bindHubNavigation();
  body().querySelectorAll<HTMLButtonElement>('[data-history-index]').forEach((button) => button.addEventListener('click', () => {
    const entry = button.closest<HTMLElement>('.pg-history-entry');
    if (!entry) return;
    const expanded = entry.classList.toggle('expanded');
    button.setAttribute('aria-expanded', String(expanded));
    const label = button.querySelector<HTMLElement>('i');
    if (label) label.textContent = expanded ? '收起' : '展开';
  }));
}

function fighterStatus(pokemon: BattlePokemon, opponent = false, frame?: BattleFrame): string {
  const ratio = Math.max(0, Math.min(100, pokemon.hp / Math.max(1, pokemon.maxHp) * 100));
  const damaged = (frame?.type === 'damage' || frame?.type === 'residual') && frame.targetInstanceId === pokemon.instanceId;
  const beforeRatio = damaged ? Math.max(0, Math.min(100, (frame.hpBefore ?? pokemon.hp) / Math.max(1, pokemon.maxHp) * 100)) : ratio;
  const status = pokemon.status ? { burn: '灼伤', poison: '中毒', paralysis: '麻痹', sleep: '睡眠', freeze: '冰冻' }[pokemon.status] : '';
  return `<div class="pg-fighter-status ${opponent ? 'opponent' : 'player'}"><div class="pg-fighter-title"><div><span>${opponent ? 'OPPONENT' : 'YOUR POKÉMON'}</span><strong>${escapeHtml(pokemon.name)}</strong></div><b>LV.${pokemon.level}</b></div><div class="pg-fighter-tags">${typeBadges(pokemon.types)}${status ? `<em class="pg-battle-ailment ${pokemon.status}">${status}</em>` : ''}</div><div class="pg-hp-label"><span>HP</span><strong>${pokemon.hp}/${pokemon.maxHp}</strong></div><div class="pg-hp-battle ${damaged ? 'dropping' : ''}" style="--hp-before:${beforeRatio}%;--hp-after:${ratio}%"><span style="width:${ratio}%"></span></div></div>`;
}

function arenaPokemon(pokemon: BattlePokemon, opponent = false): string {
  const art = safeImageUrl(pokemon.spriteUrl);
  return `<div class="pg-arena-pokemon ${opponent ? 'opponent' : 'player'}"><div class="pg-platform"></div>${art ? `<img class="pg-battle-sprite" src="${escapeHtml(art)}" alt="">` : '<div class="pg-battle-sprite pg-sprite-placeholder">?</div>'}</div>`;
}

function teamStrip(team: BattlePokemon[], activeIndex: number, opponent = false): string {
  return `<div class="pg-team-strip ${opponent ? 'opponent' : 'player'}"><span>${opponent ? '对手队伍' : '我的队伍'}</span><div>${team.map((pokemon, index) => { const art = safeImageUrl(pokemon.spriteUrl); return `<i class="${index === activeIndex ? 'active' : ''} ${pokemon.hp <= 0 ? 'fainted' : ''}">${art ? `<img src="${escapeHtml(art)}" alt="">` : index + 1}</i>`; }).join('')}</div></div>`;
}

function switchChoices(state: BattleState, forced: boolean): string {
  return `<div class="pg-switch-panel ${forced ? 'forced' : ''}"><div class="pg-switch-title"><span>${forced ? 'REPLACEMENT' : 'SWITCH'}</span><strong>${forced ? '请选择下一只精灵' : '主动换人（消耗一回合）'}</strong></div><div class="pg-switch-grid">${state.playerTeam.map((pokemon, index) => {
    if (index === state.activePlayerIndex || pokemon.hp <= 0) return '';
    const art = safeImageUrl(pokemon.spriteUrl);
    return `<button class="pg-switch-choice" data-switch-index="${index}">${art ? `<img src="${escapeHtml(art)}" alt="">` : ''}<span><strong>${escapeHtml(pokemon.name)}</strong><small>HP ${pokemon.hp}/${pokemon.maxHp}</small></span><i>换上</i></button>`;
  }).join('')}</div></div>`;
}

function opponentSwitchChoices(state: BattleState, forced: boolean): string {
  return `<div class="pg-switch-panel ${forced ? 'forced' : ''}"><div class="pg-switch-title"><span>${forced ? 'OPPONENT REPLACEMENT' : 'OPPONENT SWITCH'}</span><strong>${forced ? '请选择敌方下一只精灵' : '让敌方主动换人'}</strong></div><div class="pg-switch-grid">${state.opponentTeam.map((pokemon, index) => {
    if (index === state.activeOpponentIndex || pokemon.hp <= 0) return '';
    const art = safeImageUrl(pokemon.spriteUrl);
    return `<button class="pg-switch-choice" data-opponent-switch-index="${index}">${art ? `<img src="${escapeHtml(art)}" alt="">` : ''}<span><strong>${escapeHtml(pokemon.name)}</strong><small>HP ${pokemon.hp}/${pokemon.maxHp}</small></span><i>换上</i></button>`;
  }).join('')}</div></div>`;
}

function manualActionPanel(state: BattleState): string {
  const playerAction = pendingManualPlayerAction;
  const choosingOpponent = playerAction !== null;
  const actor: 'player' | 'opponent' = choosingOpponent ? 'opponent' : 'player';
  const pokemon = actor === 'player' ? state.player : state.opponent;
  const team = actor === 'player' ? state.playerTeam : state.opponentTeam;
  const activeIndex = actor === 'player' ? state.activePlayerIndex : state.activeOpponentIndex;
  const pendingLabel = playerAction?.type === 'move'
    ? state.player.moves.find((move) => move.id === playerAction.moveId)?.displayName ?? '技能'
    : '主动换人';
  const selectedText = playerAction
    ? `<small>我方行动已锁定：${escapeHtml(pendingLabel)}</small>`
    : '<small>先选择我方行动，再选择敌方行动</small>';
  const moves = pokemon.moves.map((move) => `<button class="pg-command" data-manual-actor="${actor}" data-manual-move="${escapeHtml(move.id)}"><span class="pg-command-type">${escapeHtml(typeLabel(move.type))}</span><strong>${escapeHtml(move.displayName)}</strong><small>${move.category === 'status' ? '变化招式' : `${move.category === 'physical' ? '物理' : '特殊'} · 威力 ${move.power}`} · 命中 ${move.accuracy}%</small><i>选择</i>${moveTooltipMarkup(move)}</button>`).join('');
  const switches = team.length > 1 ? `<div class="pg-switch-panel"><div class="pg-switch-title"><span>SWITCH</span><strong>${actor === 'player' ? '我方' : '敌方'}主动换人（消耗本回合行动）</strong></div><div class="pg-switch-grid">${team.map((candidate, index) => {
    if (index === activeIndex || candidate.hp <= 0) return '';
    const art = safeImageUrl(candidate.spriteUrl);
    return `<button class="pg-switch-choice" data-manual-actor="${actor}" data-manual-switch="${index}">${art ? `<img src="${escapeHtml(art)}" alt="">` : ''}<span><strong>${escapeHtml(candidate.name)}</strong><small>HP ${candidate.hp}/${candidate.maxHp}</small></span><i>换上</i></button>`;
  }).join('')}</div></div>` : '';
  const sideLabel = `<em class="pg-manual-side ${actor === 'player' ? 'player' : 'opponent'}">${actor === 'player' ? '我方' : '敌方'}</em>`;
  return `<div class="pg-command-heading"><div><span>${actor === 'player' ? 'YOUR ACTION' : 'OPPONENT ACTION'}</span><strong>选择${sideLabel}本回合行动</strong></div>${selectedText}</div><div class="pg-command-grid">${moves}</div>${switches}${choosingOpponent ? '<button class="pg-button pg-manual-back" id="pg-manual-action-back">重新选择我方行动</button>' : ''}`;
}

function startBattle(
  players: BattlePokemon[], opponents: BattlePokemon[],
  context: Pick<MatchContext, 'kind' | 'targetId' | 'battleSize'>,
  lockedBenchmark?: number, lockedDifficulty?: BattleDifficulty,
): void {
  const difficulty = lockedDifficulty ?? progress?.settings.battleDifficulty ?? 'easy';
  const playerBenchmark = lockedBenchmark ?? calculateTeamBenchmark(players);
  const scaled = scaleOpponentTeam(opponents, playerBenchmark, difficulty);
  engine = new BattleEngine(players, scaled.team);
  matchContext = {
    ...context, difficulty, playerBenchmark,
    opponentLevelMin: scaled.range.min, opponentLevelMax: scaled.range.max,
  };
  matchSettled = false;
  animationLocked = false;
  renderBattle();
}

function renderBattle(displayState?: BattleState, frame?: BattleFrame): void {
  if (!engine || !matchContext) return;
  const state = displayState ?? engine.state;
  const manualTraining = matchContext.kind === 'training' && matchContext.trainingMode === 'self';
  const log = state.events.slice(-8).map((event, index, events) => `<div class="${index === events.length - 1 ? 'latest' : ''}"><span>${String(index + 1).padStart(2, '0')}</span>${escapeHtml(event.message)}</div>`).join('');
  const commands = `<div class="pg-command-heading"><div><span>COMMAND</span><strong>选择本回合行动</strong></div><small>悬停技能查看效果 · 对手只参考已经见过的招式</small></div><div class="pg-command-grid">${state.player.moves.map((move) => `<button class="pg-command" data-battle-move="${escapeHtml(move.id)}" ${animationLocked ? 'disabled' : ''}><span class="pg-command-type">${escapeHtml(typeLabel(move.type))}</span><strong>${escapeHtml(move.displayName)}</strong><small>${move.category === 'status' ? '变化招式' : `${move.category === 'physical' ? '物理' : '特殊'} · 威力 ${move.power}`} · 命中 ${move.accuracy}%</small><i>选择</i>${moveTooltipMarkup(move)}</button>`).join('')}</div>${state.playerTeam.length > 1 ? switchChoices(state, false) : ''}`;
  const action = animationLocked ? '<div class="pg-battle-playing"><span></span><strong>行动演出中…</strong></div>'
    : state.ended ? `<div class="pg-battle-ended"><span>本场战斗已经结束</span><button class="pg-button primary" id="pg-settle-match">${matchContext.kind === 'training' ? '查看训练结果' : '结算并保存'} →</button></div>`
      : state.waitingForPlayerSwitch ? switchChoices(state, true)
        : state.waitingForOpponentSwitch ? opponentSwitchChoices(state, true)
          : manualTraining ? manualActionPanel(state) : commands;
  const frameClass = frame ? `pg-frame-${frame.type} pg-frame-${frame.actor ?? 'neutral'}` : '';
  const battleTitle = matchContext.kind === 'gym' || matchContext.kind === 'adventure'
    ? gymById(matchContext.targetId)?.name ?? '道馆战'
    : matchContext.kind === 'tournament' ? '冠军大赛' : matchContext.trainingMode === 'self' ? '自我修行' : '实战演练';
  const fallbackNotice = matchContext.trainingFallbackMoves ? ` · ${matchContext.trainingFallbackMoves} 个敌方技能由本地补足` : '';
  renderFrame(`<div class="pg-battle-view ${frameClass}"><div class="pg-battle-top"><div><span>${state.playerTeam.length} VS ${state.opponentTeam.length} · ${matchContext.kind.toUpperCase()} · ${battleDifficultyLabels[matchContext.difficulty]}</span><strong>${escapeHtml(battleTitle)}</strong><small>对手等级 LV.${matchContext.opponentLevelMin}–${matchContext.opponentLevelMax}${matchContext.trainingSeed !== undefined ? ` · SEED ${matchContext.trainingSeed}` : ''}${fallbackNotice}</small></div><div class="pg-round"><small>ROUND</small><b>${String(state.turn + (state.ended ? 0 : 1)).padStart(2, '0')}</b></div></div><div class="pg-team-overview">${teamStrip(state.opponentTeam, state.activeOpponentIndex, true)}${teamStrip(state.playerTeam, state.activePlayerIndex)}</div><section class="pg-arena"><div class="pg-arena-glow"></div><div class="pg-arena-grid"></div><div class="pg-status-opponent">${fighterStatus(state.opponent, true, frame)}</div><div class="pg-status-player">${fighterStatus(state.player, false, frame)}</div>${arenaPokemon(state.opponent, true)}${arenaPokemon(state.player)}</section><section class="pg-battle-console"><div class="pg-log"><div class="pg-log-title"><span>LIVE</span> 战斗播报</div>${log || '<div class="latest"><span>00</span>战斗开始！</div>'}</div><div class="pg-actions">${action}</div></section></div>`, matchContext.kind === 'training' ? '训练场 · 本场结果不会保存' : '队伍已锁定 · 战斗进行中');
  body().querySelectorAll<HTMLButtonElement>('[data-battle-move]').forEach((button) => button.addEventListener('click', () => {
    if (!engine || animationLocked) return;
    void playBattleResolution(engine.playTurn(button.dataset.battleMove ?? ''));
  }));
  body().querySelectorAll<HTMLButtonElement>('[data-switch-index]').forEach((button) => button.addEventListener('click', () => {
    if (!engine || animationLocked) return;
    void playBattleResolution(engine.switchPlayer(Number(button.dataset.switchIndex)));
  }));
  body().querySelectorAll<HTMLButtonElement>('[data-opponent-switch-index]').forEach((button) => button.addEventListener('click', () => {
    if (!engine || animationLocked) return;
    void playBattleResolution(engine.switchOpponent(Number(button.dataset.opponentSwitchIndex)));
  }));
  const chooseManualAction = (actor: 'player' | 'opponent', action: BattleAction) => {
    if (!engine || animationLocked) return;
    if (actor === 'player') {
      pendingManualPlayerAction = action;
      renderBattle();
      return;
    }
    if (!pendingManualPlayerAction) return;
    const playerAction = pendingManualPlayerAction;
    pendingManualPlayerAction = null;
    void playBattleResolution(engine.playManualTurn(playerAction, action));
  };
  body().querySelectorAll<HTMLButtonElement>('[data-manual-actor][data-manual-move]').forEach((button) => button.addEventListener('click', () => {
    chooseManualAction(button.dataset.manualActor as 'player' | 'opponent', { type: 'move', moveId: button.dataset.manualMove ?? '' });
  }));
  body().querySelectorAll<HTMLButtonElement>('[data-manual-actor][data-manual-switch]').forEach((button) => button.addEventListener('click', () => {
    chooseManualAction(button.dataset.manualActor as 'player' | 'opponent', { type: 'switch', teamIndex: Number(button.dataset.manualSwitch) });
  }));
  body().querySelector<HTMLButtonElement>('#pg-manual-action-back')?.addEventListener('click', () => {
    pendingManualPlayerAction = null;
    renderBattle();
  });
  body().querySelector<HTMLButtonElement>('#pg-settle-match')?.addEventListener('click', () => { void settleMatch(); });
}

async function playBattleResolution(resolution: { state: BattleState; frames: BattleFrame[] }): Promise<void> {
  if (animationLocked) return;
  const activeEngine = engine;
  animationLocked = true;
  for (const frame of resolution.frames) {
    if (!appRoot || engine !== activeEngine) return;
    renderBattle(frame.state, frame);
    await new Promise((resolve) => window.setTimeout(resolve, frame.delayMs));
  }
  if (engine === activeEngine && appRoot) {
    animationLocked = false;
    renderBattle(resolution.state);
  }
}

async function settleMatch(): Promise<void> {
  if (!engine || !matchContext || matchSettled) return;
  const result = engine.result({ awardAchievements: matchContext.kind !== 'training' });
  if (matchContext.kind === 'training') {
    matchSettled = true;
    renderMatchResult(result);
    return;
  }
  renderLoading('正在保存本场结果……');
  try {
    const metadata: BattleMetadata = {
      difficulty: matchContext.difficulty, playerBenchmark: matchContext.playerBenchmark,
      opponentLevelMin: matchContext.opponentLevelMin, opponentLevelMax: matchContext.opponentLevelMax,
    };
    if (matchContext.kind === 'gym') progress = await sendCampaign({ type: 'RECORD_GYM_BATTLE', gymId: matchContext.targetId, battleSize: matchContext.battleSize, result, metadata });
    else if (matchContext.kind === 'adventure') progress = await sendCampaign({ type: 'COMPLETE_ADVENTURE_BATTLE', result, metadata });
    else progress = await sendCampaign({ type: 'COMPLETE_TOURNAMENT_BATTLE', result, metadata });
    matchSettled = true;
    renderMatchResult(result);
  } catch (error) {
    renderError(error instanceof Error ? error.message : '保存战斗结果失败', () => { void settleMatch(); });
  }
}

function renderMatchResult(result: BattleResult): void {
  if (!matchContext) return;
  const destination: HubTab = matchContext.kind === 'gym' ? 'gyms' : matchContext.kind === 'adventure' ? 'adventure' : matchContext.kind === 'tournament' ? 'tournament' : 'training';
  const extra = matchContext.kind === 'training' ? '训练结果仅供本次查看，没有写入徽章、赛事或历史战绩。' : matchContext.kind === 'gym' && result.won && matchContext.battleSize === 1 ? '练习赛获胜，本场不授予徽章。' : matchContext.kind === 'adventure' ? (progress?.adventure.activeRun?.status === 'active' ? '幸存状态已保存，下一馆可以重新安排出战顺序。' : progress?.adventure.activeRun?.status === 'completed' ? '八馆连战完成，奖杯已经记录。' : '本次八馆连战结束。') : matchContext.kind === 'tournament' ? (progress?.tournament.activeRun?.status === 'champion' ? '冠军加冕：你成为了本届冠军！' : progress?.tournament.activeRun?.status === 'eliminated' ? '本届赛事已经结束。' : '晋级成功，下一轮可以重新组队。') : result.won ? '道馆挑战完成。' : '整备队伍后可以再次发起挑战。';
  const fallbackItems = [
    { label: '战斗结果', detail: result.won ? '取得胜利' : '本场落败', earned: result.won ? 40 : 0, maximum: 40 },
    { label: '综合表现', detail: `${result.turns} 回合`, earned: result.score - (result.won ? 40 : 0), maximum: 60 },
  ];
  const items = result.scoreBreakdown?.items ?? fallbackItems;
  const ledger = items.map((item) => `<div class="pg-result-ledger-row"><span><strong>${escapeHtml(item.label)}</strong><small>${escapeHtml(item.detail)} · 最高 ${item.maximum}</small></span><b>${item.earned}</b></div>`).join('');
  const stats = result.achievementStats;
  const achievements = achievementAwardsMarkup(result.achievements, matchContext.kind === 'training' ? 'training' : 'result');
  const trainingStats = matchContext.kind === 'training' && stats ? `<div class="pg-training-result-stats"><span><b>${stats.playerCriticalHits}</b><small>我方会心</small></span><span><b>${stats.playerMisses}</b><small>我方未命中</small></span><span><b>${stats.superEffectiveHits}</b><small>效果拔群</small></span><span><b>${stats.playerVoluntarySwitches}</b><small>主动换人</small></span><span><b>${stats.playerDamageTaken}</b><small>承受伤害</small></span><span><b>${stats.playerSurvivors}/${result.playerTeamSnapshot.length}</b><small>最终幸存</small></span></div>` : '';
  const trainingEvents = matchContext.kind === 'training' ? `<div class="pg-training-event-summary"><span>事件摘要</span>${result.events.filter((event) => ['critical', 'miss', 'damage', 'faint', 'switch', 'status'].includes(event.type)).slice(-12).map((event) => `<p>${escapeHtml(event.message)}</p>`).join('') || '<p>本场没有可摘要的特殊事件。</p>'}</div>` : '';
  const lineup = (team: BattlePokemonSnapshot[], label: string) => `<div class="pg-result-lineup"><span>${label}</span><div>${team.map((pokemon) => { const art = safeImageUrl(pokemon.spriteUrl); return `<i class="${pokemon.fainted ? 'fainted' : ''}" title="${escapeHtml(pokemon.name)} · HP ${pokemon.hp}/${pokemon.maxHp}">${art ? `<img src="${escapeHtml(art)}" alt="">` : '?'}<b>${pokemon.hp}</b></i>`; }).join('')}</div></div>`;
  const totalDetail = matchContext.kind === 'training' ? '训练场不计成就奖励' : `基础 ${result.baseScore ?? result.score} + 成就 ${result.achievementBonus ?? 0}`;
  renderFrame(`<section class="pg-result-report ${result.won ? 'victory' : 'defeat'}"><header><div><span>${matchContext.kind === 'training' ? 'TRAINING REPORT' : result.won ? 'VICTORY REPORT' : 'BATTLE REPORT'}</span><h2>${result.won ? '本场胜利' : '本场落败'}</h2><p>${escapeHtml(extra)}</p></div><div class="pg-result-seal"><small>SCORE</small><strong>${result.score}</strong></div></header><div class="pg-result-ledger">${ledger}${achievements}<div class="pg-result-total"><span>${matchContext.kind === 'training' ? '训练表现评分' : '联盟战斗总分'}<small>${totalDetail}</small></span><strong>${result.score}</strong></div></div>${trainingStats}${trainingEvents}<div class="pg-result-teams">${lineup(result.playerTeamSnapshot, '我的队伍')}${lineup(result.opponentTeamSnapshot, '对手队伍')}</div><footer><span>${battleDifficultyLabels[matchContext.difficulty]} · 对手 LV.${matchContext.opponentLevelMin}–${matchContext.opponentLevelMax}</span><button class="pg-button primary" id="pg-result-continue">返回${destination === 'gyms' ? '道馆地图' : destination === 'adventure' ? '连战休息点' : destination === 'tournament' ? '大赛签表' : '训练场'} →</button></footer></section>`, matchContext.kind === 'training' ? '训练报告 · 本场未保存' : '联盟战报 · 结算已保存');
  body().querySelector<HTMLButtonElement>('#pg-result-continue')?.addEventListener('click', () => renderHub(destination));
}

async function loadApp(): Promise<void> {
  try {
    const [pokemon, campaign] = await Promise.all([
      fetchCarriedPokemonWithDomFallback(), sendCampaign({ type: 'LOAD_CAMPAIGN' }),
    ]);
    carriedPokemon = pokemon;
    progress = campaign;
    renderHub('home');
  } catch (error) {
    renderError(error instanceof Error ? error.message : '挑战中心加载失败，请确认已经登录社区。', () => { renderLoading('正在重新加载……'); void loadApp(); });
  }
}

function findContentBoundary(nav: HTMLElement): { anchor: HTMLElement; following: HTMLElement[] } {
  let anchor = nav;
  while (anchor.parentElement && anchor.parentElement !== document.body) {
    const siblings = [...anchor.parentElement.children];
    const following = siblings.slice(siblings.indexOf(anchor) + 1).filter((element): element is HTMLElement => element instanceof HTMLElement && !['SCRIPT', 'STYLE'].includes(element.tagName));
    if (following.some((element) => element.scrollHeight >= 100 || element.childElementCount >= 3)) return { anchor, following };
    anchor = anchor.parentElement;
  }
  return { anchor: nav, following: [] };
}

function openGym(): void {
  if (appRoot) { appRoot.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  injectStyle();
  if (!navigationContainer) return;
  const boundary = findContentBoundary(navigationContainer);
  hiddenPageNodes = boundary.following.map((element) => ({ element, display: element.style.display }));
  hiddenPageNodes.forEach(({ element }) => { element.style.display = 'none'; });
  appRoot = document.createElement('div');
  appRoot.id = 'pg-root';
  replaceMarkup(appRoot, '<section class="pg-panel" aria-label="伪·道馆挑战中心"><header class="pg-header"><div><div class="pg-eyebrow">PSEUDO GYM LEAGUE</div><div class="pg-title">伪·道馆挑战中心</div><div class="pg-subtitle" id="pg-subtitle">正在初始化挑战档案……</div></div><button class="pg-close" id="pg-close"><span>←</span> 返回</button></header><main class="pg-body" id="pg-content"></main></section>');
  boundary.anchor.insertAdjacentElement('afterend', appRoot);
  gymNavEntry?.classList.add('pg-nav-active');
  renderLoading('正在读取携带精灵与挑战档案……');
  void loadApp();
}

function closeGym(): void {
  appRoot?.remove();
  appRoot = null;
  hiddenPageNodes.forEach(({ element, display }) => { element.style.display = display; });
  hiddenPageNodes = [];
  gymNavEntry?.classList.remove('pg-nav-active');
  preparation = null;
  engine = null;
  matchContext = null;
  animationLocked = false;
}

function createNavEntry(official: HTMLElement): HTMLElement {
  const anchor = document.createElement(official.tagName.toLowerCase() === 'button' ? 'button' : 'a');
  anchor.className = `${official.className} pg-nav-entry`;
  anchor.textContent = '伪·道馆';
  if (anchor instanceof HTMLAnchorElement) anchor.href = '#pseudo-gym';
  anchor.addEventListener('click', (event) => { event.preventDefault(); openGym(); });
  gymNavEntry = anchor;
  return anchor;
}

function findNavigationContainer(official: HTMLElement): HTMLElement | null {
  const known = new Set(['我的精灵', '精灵中心', '道具商店', '精灵图鉴', '道馆']);
  let candidate = official.parentElement;
  while (candidate && candidate !== document.body) {
    if ([...candidate.querySelectorAll<HTMLElement>('a,button')].filter((element) => known.has(element.textContent?.trim() ?? '')).length >= 3) return candidate;
    candidate = candidate.parentElement;
  }
  return official.parentElement;
}

function installNavEntry(): boolean {
  if (document.querySelector('.pg-nav-entry')) return true;
  const official = [...document.querySelectorAll<HTMLElement>('a,button')].find((element) => element.textContent?.trim() === '道馆');
  if (!official) return false;
  navigationContainer = findNavigationContainer(official);
  if (!navigationContainer) return false;
  const host = official.closest('li');
  if (host?.parentElement) {
    const item = host.cloneNode(false) as HTMLElement;
    item.appendChild(createNavEntry(official));
    host.parentElement.insertBefore(item, host.nextSibling);
  } else official.insertAdjacentElement('afterend', createNavEntry(official));
  return true;
}

function boot(): void {
  if (location.hostname !== 'www.tuilixy.net') return;
  if (installNavEntry()) return;
  const observer = new MutationObserver(() => { if (installNavEntry()) observer.disconnect(); });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.setTimeout(() => observer.disconnect(), 10000);
}

boot();
