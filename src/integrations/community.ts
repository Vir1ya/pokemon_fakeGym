import type { CommunityPokemon, Stats } from '../domain/types';

const statLabels: Record<string, keyof Omit<Stats, 'hp'>> = {
  攻击: 'attack', 防御: 'defense', 特攻: 'specialAttack', 特防: 'specialDefense', 速度: 'speed',
};

function numberFromText(text: string, fallback = 0): number {
  const value = Number.parseInt(text.replace(/[^0-9-]/g, ''), 10);
  return Number.isFinite(value) ? value : fallback;
}

function absoluteUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  return value.startsWith('//') ? `https:${value}` : value;
}

function parseHp(element: Element, sourceId: number): { current: number; max: number } {
  const hpElement = element.querySelector(`#mypmhp_${sourceId}`);
  const content = hpElement?.getAttribute('data-tippy-content') ?? '';
  const match = content.match(/HP\s*:\s*(\d+)\s*\/\s*(\d+)/i);
  return match ? { current: Number(match[1]), max: Number(match[2]) } : { current: 0, max: 1 };
}

function parsePokemonElement(element: Element): CommunityPokemon | null {
  const idElement = element.querySelector('[id^="mypmid_"]');
  const idMatch = idElement?.id.match(/^mypmid_(\d+)$/);
  if (!idMatch) return null;

  const sourceId = Number(idMatch[1]);
  const nameElement = element.querySelector(`[id="mypmid_${sourceId}_name"]`);
  const name = nameElement?.textContent?.trim() ?? '未知精灵';
  const dexText = element.querySelector('h3')?.textContent ?? '';
  const dexMatch = dexText.match(/No\.?\s*(\d+)/i);
  if (!dexMatch) return null;

  const levelText = element.querySelector(`#mypmlevel_${sourceId} .progress-text`)?.textContent ?? '';
  const level = numberFromText(levelText, 1);
  const hp = parseHp(element, sourceId);
  const stats: Stats = { hp: hp.max, attack: 0, defense: 0, specialAttack: 0, specialDefense: 0, speed: 0 };

  for (const statElement of element.querySelectorAll('span')) {
    const label = statElement.querySelector('em')?.textContent?.trim();
    if (!label) continue;
    const statKey = statLabels[label];
    if (statKey) stats[statKey] = numberFromText(statElement.textContent ?? '');
  }

  const typeElements = element.querySelectorAll('h3 img[alt]');
  const types = [...typeElements].map((img) => img.getAttribute('alt')?.trim() ?? '').filter(Boolean);
  const natureText = element.querySelector('.alert')?.textContent?.trim() ?? '';
  const natureParts = natureText.split('。');
  const spriteElement = element.querySelector('.mg_img img');
  const spriteUrl = absoluteUrl(spriteElement?.getAttribute('src') ?? undefined) ??
    absoluteUrl(spriteElement?.getAttribute('onerror')?.match(/src=['"]([^'"]+)/)?.[1]);

  return {
    sourceId,
    pokedexNo: Number(dexMatch[1]),
    name,
    nickname: name,
    level,
    hpCurrent: hp.current,
    hpMax: hp.max,
    stats,
    types,
    nature: natureParts[0] || undefined,
    natureDescription: natureParts[1] || undefined,
    shiny: Boolean(element.querySelector('h3 .color3 svg')),
    spriteUrl,
  };
}

export function parseCarriedPokemonHtml(html: string): CommunityPokemon[] {
  const document = new DOMParser().parseFromString(html, 'text/html');
  const elements = [...document.querySelectorAll('li')];
  return elements.map(parsePokemonElement).filter((pokemon): pokemon is CommunityPokemon => pokemon !== null);
}

export function parseCarriedPokemonDocument(document: Document): CommunityPokemon[] {
  const container = document.querySelector('#mypms');
  if (!container) return [];
  return [...container.querySelectorAll('li')]
    .map(parsePokemonElement)
    .filter((pokemon): pokemon is CommunityPokemon => pokemon !== null);
}

export function parseGetPmsResponse(responseText: string): CommunityPokemon[] {
  const xml = new DOMParser().parseFromString(responseText, 'application/xml');
  const cdata = xml.querySelector('root')?.textContent?.trim();
  return parseCarriedPokemonHtml(cdata || responseText);
}

export async function fetchCarriedPokemon(): Promise<CommunityPokemon[]> {
  const endpoint = 'https://www.tuilixy.net/plugin.php?id=pokemonxy&op=getpms';
  const response = await fetch(endpoint, {
    credentials: 'include',
    headers: { Accept: 'application/xml,text/xml,text/html;q=0.9' },
  });
  if (!response.ok) throw new Error(`携带精灵接口请求失败：HTTP ${response.status}`);
  const text = await response.text();
  const pokemon = parseGetPmsResponse(text);
  if (pokemon.length === 0) throw new Error('接口没有返回可识别的携带精灵，可能需要先登录社区');
  return pokemon;
}

export async function fetchCarriedPokemonWithDomFallback(): Promise<CommunityPokemon[]> {
  try {
    return await fetchCarriedPokemon();
  } catch (error) {
    const fallback = parseCarriedPokemonDocument(document);
    if (fallback.length > 0) return fallback;
    throw error;
  }
}
