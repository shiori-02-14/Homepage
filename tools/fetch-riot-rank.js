#!/usr/bin/env node
/**
 * パス太#SIORI のランクを data/riot-rank.json に保存する。
 *
 * League of Legends と TFT は RIOT_API_KEY があると公式 Riot API を使う。
 *   https://developer.riotgames.com/ の開発用キー（24時間で失効）か、
 *   本番キーを環境変数 RIOT_API_KEY に入れる。
 * キーが無いときは、同じランクが載っている公開プロフィールから補う。
 *
 * VALORANT の個人ランクは公式 API が返さないので、公開プロフィールの
 * competitiveTier を使う。
 *
 * ローカル: node tools/fetch-riot-rank.js
 *          RIOT_API_KEY=RGAPI-... node tools/fetch-riot-rank.js
 */
const fs = require('fs');
const path = require('path');

const GAME_NAME = 'パス太';
const TAG_LINE = 'SIORI';
const LOL_PLATFORM = 'jp1';
const ACCOUNT_REGION = 'asia';

const HTML_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml',
  'Accept-Language': 'ja,en;q=0.8',
};

const NUMBER_TO_RANK = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' };

const VALORANT_TIERS = {
  0: ['UNRANKED', null],
  3: ['IRON', 'I'],
  4: ['IRON', 'II'],
  5: ['IRON', 'III'],
  6: ['BRONZE', 'I'],
  7: ['BRONZE', 'II'],
  8: ['BRONZE', 'III'],
  9: ['SILVER', 'I'],
  10: ['SILVER', 'II'],
  11: ['SILVER', 'III'],
  12: ['GOLD', 'I'],
  13: ['GOLD', 'II'],
  14: ['GOLD', 'III'],
  15: ['PLATINUM', 'I'],
  16: ['PLATINUM', 'II'],
  17: ['PLATINUM', 'III'],
  18: ['DIAMOND', 'I'],
  19: ['DIAMOND', 'II'],
  20: ['DIAMOND', 'III'],
  21: ['ASCENDANT', 'I'],
  22: ['ASCENDANT', 'II'],
  23: ['ASCENDANT', 'III'],
  24: ['IMMORTAL', 'I'],
  25: ['IMMORTAL', 'II'],
  26: ['IMMORTAL', 'III'],
  27: ['RADIANT', null],
};

const VALORANT_TIER_TABLE = '03621f52-342b-cf4e-4f86-9350a49c6d04';

const outPath = path.join(__dirname, '../data/riot-rank.json');
const jsPath = path.join(__dirname, '../data/riot-rank.js');

const riotIdSlug = `${GAME_NAME}-${TAG_LINE}`;

const lolProfileUrl = () => `https://op.gg/lol/summoners/jp/${encodeURIComponent(riotIdSlug)}`;
const valorantProfileUrl = () => `https://op.gg/valorant/profile/${encodeURIComponent(riotIdSlug)}`;
const tftProfileUrl = () => `https://op.gg/tft/summoners/jp/${encodeURIComponent(riotIdSlug)}`;

const lolEmblemUrl = (tier) => {
  const name = String(tier || '').toLowerCase();
  if (!name || name === 'unranked') return null;
  return `https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-emblem/emblem-${name}.png`;
};

const fetchText = async (url, headers) => {
  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${url}`);
  }
  return response.text();
};

const fetchJson = async (url, headers) => {
  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`${response.status} ${url} ${detail.slice(0, 240)}`);
  }
  return response.json();
};

const riotGet = async (url, key) => {
  const response = await fetch(url, {
    headers: { 'X-Riot-Token': key },
    signal: AbortSignal.timeout(20000),
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Riot API ${response.status}: ${detail.slice(0, 240)}`);
  }
  return response.json();
};

const walk = (node, predicate) => {
  if (!node || typeof node !== 'object') return null;
  if (predicate(node)) return node;
  const values = Array.isArray(node) ? node : Object.values(node);
  for (const value of values) {
    const found = walk(value, predicate);
    if (found) return found;
  }
  return null;
};

const parseLolDescription = (description) => {
  const division = description.match(/current SOLORANKED rank is\s+([a-z]+)\s+(\d+)\s+Division\s+\d+\s+(\d+)\s+LP\s+with\s+(\d+)\s+wins,\s+(\d+)\s+losses/i);
  if (division) {
    return [{
      queueType: 'RANKED_SOLO_5x5',
      tier: division[1].toUpperCase(),
      rank: NUMBER_TO_RANK[Number(division[2])] || null,
      leaguePoints: Number(division[3]),
      wins: Number(division[4]),
      losses: Number(division[5]),
      hotStreak: false,
    }];
  }

  const apex = description.match(/current SOLORANKED rank is\s+(master|grandmaster|challenger)\s+(\d+)\s+LP\s+with\s+(\d+)\s+wins,\s+(\d+)\s+losses/i);
  if (apex) {
    return [{
      queueType: 'RANKED_SOLO_5x5',
      tier: apex[1].toUpperCase(),
      rank: null,
      leaguePoints: Number(apex[2]),
      wins: Number(apex[3]),
      losses: Number(apex[4]),
      hotStreak: false,
    }];
  }

  return [];
};

const rankedEntries = (entries) => (entries || [])
  .filter((entry) => entry.queueType === 'RANKED_SOLO_5x5' || entry.queueType === 'RANKED_FLEX_SR')
  .map((entry) => ({
    queueType: entry.queueType,
    tier: entry.tier,
    rank: entry.rank || null,
    leaguePoints: entry.leaguePoints,
    wins: entry.wins,
    losses: entry.losses,
    hotStreak: Boolean(entry.hotStreak),
  }));

const fetchLolFromRiot = async (key) => {
  const account = await riotGet(
    `https://${ACCOUNT_REGION}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(GAME_NAME)}/${encodeURIComponent(TAG_LINE)}`,
    key,
  );
  if (!account?.puuid) {
    throw new Error(`Riot ID ${GAME_NAME}#${TAG_LINE} が見つかりません。`);
  }

  const [summoner, entries] = await Promise.all([
    riotGet(`https://${LOL_PLATFORM}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/${encodeURIComponent(account.puuid)}`, key).catch((error) => {
      console.warn(`Summoner lookup skipped: ${error.message}`);
      return null;
    }),
    riotGet(`https://${LOL_PLATFORM}.api.riotgames.com/lol/league/v4/entries/by-puuid/${encodeURIComponent(account.puuid)}`, key),
  ]);

  return {
    source: 'riot-api',
    puuid: account.puuid,
    gameName: account.gameName || GAME_NAME,
    tagLine: account.tagLine || TAG_LINE,
    level: summoner?.summonerLevel ?? null,
    profileIconId: summoner?.profileIconId ?? null,
    entries: rankedEntries(entries),
  };
};

const fetchLolFromPublic = async () => {
  const html = await fetchText(lolProfileUrl(), HTML_HEADERS);
  const script = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!script) throw new Error('LoL profile JSON-LD was missing.');
  const linkedData = JSON.parse(script[1]);
  const descriptionNode = walk(linkedData, (node) => typeof node.description === 'string' && node.description.includes('SOLORANKED'));
  const puuidNode = walk(linkedData, (node) => node.name === 'puuid' && typeof node.value === 'string');
  const description = descriptionNode?.description || '';
  if (!description.includes(GAME_NAME) && !html.includes(GAME_NAME)) {
    throw new Error('LoL profile did not match the Riot ID.');
  }

  const iconMatch = html.match(/profileIcon(\d+)/);

  return {
    source: 'public-profile',
    puuid: puuidNode?.value || null,
    gameName: GAME_NAME,
    tagLine: TAG_LINE,
    level: null,
    profileIconId: iconMatch ? Number(iconMatch[1]) : null,
    entries: parseLolDescription(description),
  };
};

const valorantEmblemUrl = async (tierId) => {
  try {
    const payload = await fetchJson('https://valorant-api.com/v1/competitivetiers', {
      Accept: 'application/json',
      'User-Agent': 'shiori-homepage-riot-rank',
    });
    const table = payload.data?.[payload.data.length - 1];
    const tier = table?.tiers?.find((item) => item.tier === tierId);
    if (tier?.largeIcon) return tier.largeIcon;
  } catch (error) {
    console.warn(`VALORANT emblem lookup skipped: ${error.message}`);
  }
  return `https://media.valorant-api.com/competitivetiers/${VALORANT_TIER_TABLE}/${tierId}/largeicon.png`;
};

const valorantAvatarUrl = async (cardId) => {
  if (!cardId) return null;
  try {
    const payload = await fetchJson(`https://valorant-api.com/v1/playercards/${cardId}`, {
      Accept: 'application/json',
      'User-Agent': 'shiori-homepage-riot-rank',
    });
    return payload.data?.smallArt || payload.data?.displayIcon || null;
  } catch (error) {
    console.warn(`Player card lookup skipped: ${error.message}`);
    return `https://media.valorant-api.com/playercards/${cardId.toLowerCase()}/smallart.png`;
  }
};

const lolIconUrl = async (iconId) => {
  if (iconId == null) return null;
  try {
    const versions = await fetchJson('https://ddragon.leagueoflegends.com/api/versions.json', {
      Accept: 'application/json',
      'User-Agent': 'shiori-homepage-riot-rank',
    });
    if (versions?.[0]) {
      return `https://ddragon.leagueoflegends.com/cdn/${versions[0]}/img/profileicon/${iconId}.png`;
    }
  } catch (error) {
    console.warn(`Data Dragon lookup skipped: ${error.message}`);
  }
  return `https://raw.communitydragon.org/latest/game/assets/ux/summonericons/profileicon${iconId}.png`;
};

const fetchValorantFromPublic = async () => {
  const html = await fetchText(valorantProfileUrl(), HTML_HEADERS);
  const text = html.replace(/\\"/g, '"');
  const marker = `"gameName":"${GAME_NAME}","tagLine":"${TAG_LINE}"`;
  const index = text.indexOf(marker);
  if (index < 0) throw new Error('VALORANT profile was not found.');

  const slice = text.slice(index, index + 1200);
  const tierId = Number(slice.match(/"competitiveTier":(\d+)/)?.[1]);
  const level = Number(slice.match(/"level":(\d+)/)?.[1]);
  const region = slice.match(/"region":"([a-z]+)"/i)?.[1] || 'ap';
  const cardId = slice.match(/"playerCardId":"([0-9a-f-]+)"/i)?.[1] || null;
  const mapped = VALORANT_TIERS[tierId];
  if (!mapped) throw new Error(`Unknown VALORANT tier id ${tierId}.`);

  const [tier, rank] = mapped;
  return {
    source: 'public-profile',
    tierId,
    level: Number.isFinite(level) ? level : null,
    region: region.toUpperCase(),
    cardId,
    tier,
    rank,
    emblemUrl: await valorantEmblemUrl(tierId),
    avatarUrl: await valorantAvatarUrl(cardId),
  };
};

const toLolGames = (info) => {
  const entries = info.entries.length ? info.entries : [{
    queueType: null,
    tier: 'UNRANKED',
    rank: null,
    leaguePoints: null,
    wins: null,
    losses: null,
    hotStreak: false,
  }];

  return entries.map((entry) => ({
    id: entry.queueType ? `lol-${entry.queueType}` : 'lol',
    game: 'lol',
    name: 'League of Legends',
    queueType: entry.queueType,
    region: 'JP',
    tier: entry.tier,
    rank: entry.rank,
    leaguePoints: entry.leaguePoints,
    pointsUnit: 'LP',
    wins: entry.wins,
    losses: entry.losses,
    hotStreak: entry.hotStreak,
    level: info.level,
    emblemUrl: lolEmblemUrl(entry.tier),
    href: lolProfileUrl(),
    source: info.source,
  }));
};

const tftEmblemFallback = (tier) => {
  if (!tier || tier === 'UNRANKED') return null;
  const label = `${tier.charAt(0)}${tier.slice(1).toLowerCase()}`;
  return `https://c-tft-api.op.gg/img/set/18/tft-regalia/TFT_Regalia_${label}.png`;
};

const fetchTftFromPublic = async () => {
  const html = await fetchText(tftProfileUrl(), HTML_HEADERS);
  const text = html.replace(/\\"/g, '"');
  const marker = `"gameName":"${GAME_NAME}","tagLine":"${TAG_LINE}"`;
  const index = text.indexOf(marker);
  if (index < 0) throw new Error('TFT profile was not found.');

  const slice = text.slice(index, index + 1600);
  const level = Number(slice.match(/"level":(\d+)/)?.[1]);
  const iconId = Number(slice.match(/"profileIconId":(\d+)/)?.[1]);
  const ranked = slice.match(/"queueType":"RANKED_TFT","tier":(?:"([A-Z]+)"|null),"division":(?:"([IV]+)"|null),"points":(\d+|null),"pointsType":"[^"]*","imageUrl":"([^"]*)","top4Count":(\d+|null),"games":(\d+|null)/);
  if (!ranked) throw new Error('TFT rank payload was missing.');

  const tier = ranked[1] || 'UNRANKED';
  const top4 = ranked[5] === 'null' ? null : Number(ranked[5]);
  const gamesPlayed = ranked[6] === 'null' ? null : Number(ranked[6]);

  return {
    source: 'public-profile',
    level: Number.isFinite(level) ? level : null,
    profileIconId: Number.isFinite(iconId) ? iconId : null,
    tier,
    rank: ranked[2] || null,
    leaguePoints: ranked[3] === 'null' ? null : Number(ranked[3]),
    wins: top4,
    losses: Number.isFinite(top4) && Number.isFinite(gamesPlayed) ? gamesPlayed - top4 : null,
    hotStreak: false,
    emblemUrl: tier === 'UNRANKED' ? null : (ranked[4] || tftEmblemFallback(tier)),
  };
};

const fetchTftFromRiot = async (key, puuid) => {
  const entries = await riotGet(
    `https://${LOL_PLATFORM}.api.riotgames.com/tft/league/v1/by-puuid/${encodeURIComponent(puuid)}`,
    key,
  );
  const ranked = (entries || []).find((entry) => entry.queueType === 'RANKED_TFT') || null;
  return {
    source: 'riot-api',
    level: null,
    profileIconId: null,
    tier: ranked?.tier || 'UNRANKED',
    rank: ranked?.rank || null,
    leaguePoints: ranked ? ranked.leaguePoints : null,
    wins: ranked ? ranked.wins : null,
    losses: ranked ? ranked.losses : null,
    hotStreak: Boolean(ranked?.hotStreak),
    emblemUrl: tftEmblemFallback(ranked?.tier),
  };
};

const toTftGame = (info) => ({
  id: 'tft',
  game: 'tft',
  name: 'TFT',
  queueType: info.tier === 'UNRANKED' ? null : 'RANKED_TFT',
  region: 'JP',
  tier: info.tier,
  rank: info.rank,
  leaguePoints: info.leaguePoints,
  pointsUnit: 'LP',
  wins: info.wins,
  losses: info.losses,
  hotStreak: info.hotStreak,
  level: info.level,
  record: 'top4',
  emblemUrl: info.emblemUrl,
  href: tftProfileUrl(),
  source: info.source,
});

const toValorantGame = (info) => ({
  id: 'valorant',
  game: 'valorant',
  name: 'VALORANT',
  queueType: info.tier === 'UNRANKED' ? null : 'competitive',
  region: info.region,
  tier: info.tier,
  rank: info.rank,
  leaguePoints: null,
  pointsUnit: 'RR',
  wins: null,
  losses: null,
  hotStreak: false,
  level: info.level,
  emblemUrl: info.tier === 'UNRANKED' ? null : info.emblemUrl,
  href: valorantProfileUrl(),
  source: info.source,
});

const canonical = (data) => {
  const { updatedAt, ...rest } = data;
  return JSON.stringify(rest);
};

const main = async () => {
  const key = process.env.RIOT_API_KEY || '';
  const valorantPromise = fetchValorantFromPublic().catch((error) => {
    console.error(`VALORANT rank fetch failed: ${error.message}`);
    return null;
  });
  const tftPublicPromise = fetchTftFromPublic().catch((error) => {
    console.error(`TFT rank fetch failed: ${error.message}`);
    return null;
  });

  let lolInfo = null;
  let tftInfo = null;
  if (key) {
    lolInfo = await fetchLolFromRiot(key);
    try {
      tftInfo = await fetchTftFromRiot(key, lolInfo.puuid);
    } catch (error) {
      console.error(`TFT Riot API failed: ${error.message}`);
    }
  } else {
    try {
      lolInfo = await fetchLolFromPublic();
    } catch (error) {
      console.error(`LoL rank fetch failed: ${error.message}`);
    }
  }

  const [valorantInfo, tftPublic] = await Promise.all([valorantPromise, tftPublicPromise]);
  if (tftInfo) {
    tftInfo.emblemUrl = tftPublic?.emblemUrl || tftInfo.emblemUrl;
    tftInfo.level = tftInfo.level ?? tftPublic?.level ?? null;
  } else {
    tftInfo = tftPublic;
  }
  if (lolInfo && lolInfo.level == null && tftInfo?.level != null) {
    lolInfo.level = tftInfo.level;
  }

  const games = [];
  if (valorantInfo) games.push(toValorantGame(valorantInfo));
  if (lolInfo) games.push(...toLolGames(lolInfo));
  if (tftInfo) games.push(toTftGame(tftInfo));

  if (!games.length) {
    if (!key && fs.existsSync(outPath)) {
      console.error('Rank fetch failed. Keeping the existing snapshot.');
      return;
    }
    throw new Error('No rank data to save.');
  }

  const avatarUrl = valorantInfo?.avatarUrl
    || (lolInfo ? await lolIconUrl(lolInfo.profileIconId) : null);

  const output = {
    updatedAt: new Date().toISOString(),
    gameName: lolInfo?.gameName || GAME_NAME,
    tagLine: lolInfo?.tagLine || TAG_LINE,
    puuid: lolInfo?.puuid || null,
    avatarUrl,
    games,
  };

  const previous = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, 'utf8')) : null;
  if (previous && canonical(previous) === canonical(output)) {
    console.log('Rank is unchanged.');
    games.forEach((game) => console.log(`- ${game.name}: ${game.tier} ${game.rank || ''}`.trim()));
    return;
  }

  const jsonText = `${JSON.stringify(output, null, 2)}\n`;
  fs.writeFileSync(outPath, jsonText, 'utf8');
  fs.writeFileSync(jsPath, `window.__RIOT_RANK__ = ${JSON.stringify(output, null, 2)};\n`, 'utf8');
  console.log(`Saved ${games.length} rank${games.length === 1 ? '' : 's'}.`);
  games.forEach((game) => console.log(`- ${game.name}: ${game.tier} ${game.rank || ''} (${game.source})`.trim()));
  console.log(`→ ${outPath}`);
  console.log(`→ ${jsPath}`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
