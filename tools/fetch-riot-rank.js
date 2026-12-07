#!/usr/bin/env node
/**
 * パス太#SIORI のランクを data/riot-rank.json に保存する。
 *
 * League of Legends と TFT は RIOT_API_KEY があると公式 Riot API を使う。
 *   https://developer.riotgames.com/ の開発用キー（24時間で失効）か、
 *   本番キーを環境変数 RIOT_API_KEY に入れる。
 * キーが無いときは、同じランクが載っている公開プロフィールから補う。
 *
 * VALORANT は Tracker.gg の公開プロフィールを使う。
 * 公式の Tracker API キーがあるときは TRN_API_KEY を渡す。
 * キーが無く、サイト側にブロックされたときは前回の VALORANT を残す。
 *
 * 表示するランクは、取れた範囲での最高（ピーク）を優先する。
 * LoL は今シーズンの Top tier、TFT は今セットと過去セットの最高、
 * VALORANT は Tracker の competitive ピーク。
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

const TIER_SCORE = {
  IRON: 1,
  BRONZE: 2,
  SILVER: 3,
  GOLD: 4,
  PLATINUM: 5,
  EMERALD: 6,
  DIAMOND: 7,
  MASTER: 8,
  GRANDMASTER: 9,
  CHALLENGER: 10,
};
const DIVISION_SCORE = { IV: 1, III: 2, II: 3, I: 4 };

const rankScore = (tier, division, leaguePoints) => {
  const tierScore = TIER_SCORE[tier];
  if (!tierScore) return -1;
  const divisionScore = division ? (DIVISION_SCORE[division] || 0) : 5;
  const points = Number.isFinite(leaguePoints) ? leaguePoints : 0;
  return tierScore * 1000000 + divisionScore * 10000 + points;
};

const parseTierLabel = (label) => {
  const match = String(label || '').trim().match(/^(Iron|Bronze|Silver|Gold|Platinum|Emerald|Diamond|Master|Grandmaster|Challenger)(?:\s+([1-4]))?$/i);
  if (!match) return null;
  return {
    tier: match[1].toUpperCase(),
    rank: match[2] ? NUMBER_TO_RANK[Number(match[2])] : null,
  };
};

const parseLolPeak = (html) => {
  const marker = 'previous season will be recorded.';
  const start = html.indexOf(marker);
  if (start < 0) return null;
  const next = html.indexOf(marker, start + marker.length);
  const section = html.slice(start, next > start ? next : start + 3000);
  const badge = section.indexOf('>Top tier<');
  if (badge < 0) return null;
  const windowHtml = section.slice(Math.max(0, badge - 700), badge);
  const tier = [...windowHtml.matchAll(/<strong class="text-sm">([^<]+)<\/strong>/g)].pop();
  const lp = [...windowHtml.matchAll(/(\d+)(?:<!-- -->)?\s*LP/g)].pop();
  if (!tier || !lp) return null;
  const parsed = parseTierLabel(tier[1]);
  if (!parsed) return null;
  return { ...parsed, leaguePoints: Number(lp[1]) };
};

const extractJsonArray = (text, key) => {
  const token = `"${key}":`;
  const start = text.indexOf(token);
  if (start < 0) return null;
  const bracket = text.indexOf('[', start + token.length);
  if (bracket < 0 || bracket - start > 24) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = bracket; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === '[') depth += 1;
    else if (char === ']') {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(bracket, index + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
};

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
const valorantTrackerPage = () => `https://tracker.gg/valorant/profile/riot/${encodeURIComponent(`${GAME_NAME}#${TAG_LINE}`)}/overview`;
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
    peak: parseLolPeak(html),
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

const valorantTierFromStat = (stat) => {
  if (!stat) return null;
  const named = parseTierLabel(stat.metadata?.tierName || stat.displayValue);
  const iconId = Number(String(stat.metadata?.iconUrl || '').match(/tiersv2\/(\d+)/)?.[1]);
  const fromIcon = VALORANT_TIERS[iconId];
  const tier = named?.tier || fromIcon?.[0];
  if (!tier || tier === 'UNRANKED') return null;
  const rank = named ? named.rank : (fromIcon?.[1] ?? null);
  const tierId = fromIcon ? iconId : Number(Object.entries(VALORANT_TIERS).find(([, value]) => value[0] === tier && value[1] === rank)?.[0]);
  return {
    tier,
    rank,
    tierId: Number.isFinite(tierId) ? tierId : null,
  };
};

const fetchValorantFromTracker = async () => {
  const riotId = encodeURIComponent(`${GAME_NAME}#${TAG_LINE}`);
  const apiKey = process.env.TRN_API_KEY || '';
  const url = apiKey
    ? `https://public-api.tracker.gg/v2/valorant/standard/profile/riot/${riotId}`
    : `https://api.tracker.gg/api/v2/valorant/standard/profile/riot/${riotId}`;
  const headers = {
    Accept: 'application/json',
    'User-Agent': HTML_HEADERS['User-Agent'],
    Referer: 'https://tracker.gg/',
    Origin: 'https://tracker.gg',
  };
  if (apiKey) headers['TRN-Api-Key'] = apiKey;

  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    throw new Error(`Tracker ${response.status}`);
  }
  const payload = await response.json();
  const data = payload?.data;
  const segments = data?.segments || [];
  const season = segments.find((segment) => (
    segment.type === 'season'
    && segment.attributes?.playlist === 'competitive'
    && segment.stats?.rank
  ));
  const peakStat = segments.find((segment) => segment.type === 'peak-rating' && segment.attributes?.playlist === 'competitive')?.stats?.peakRating
    || season?.stats?.peakRank;
  const current = valorantTierFromStat(season?.stats?.rank);
  const peak = valorantTierFromStat(peakStat);
  const shown = peak && rankScore(peak.tier, peak.rank, 0) > rankScore(current?.tier, current?.rank, 0)
    ? peak
    : current;
  if (!shown) throw new Error('Tracker competitive rank was missing.');

  const cardId = String(data.platformInfo?.avatarUrl || '').match(/playercards\/([0-9a-f-]+)/i)?.[1] || null;
  const wins = season?.stats?.matchesWon?.value;
  const losses = season?.stats?.matchesLost?.value;
  return {
    source: 'tracker',
    tier: shown.tier,
    rank: shown.rank,
    peak: Boolean(peak && shown === peak),
    wins: Number.isFinite(wins) ? wins : null,
    losses: Number.isFinite(losses) ? losses : null,
    level: Number.isFinite(data.metadata?.accountLevel) ? data.metadata.accountLevel : null,
    region: String(data.metadata?.activeShard || 'ap').toUpperCase(),
    emblemUrl: shown.tierId ? await valorantEmblemUrl(shown.tierId) : null,
    avatarUrl: await valorantAvatarUrl(cardId),
    href: valorantTrackerPage(),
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

  return entries.map((entry) => {
    const peak = info.peak;
    const usePeak = Boolean(
      peak
      && entry.queueType === 'RANKED_SOLO_5x5'
      && rankScore(peak.tier, peak.rank, peak.leaguePoints) > rankScore(entry.tier, entry.rank, entry.leaguePoints),
    );
    const sameStep = usePeak && peak.tier === entry.tier && peak.rank === entry.rank;
    const shown = usePeak ? peak : entry;
    return {
      id: entry.queueType ? `lol-${entry.queueType}` : 'lol',
      game: 'lol',
      name: 'League of Legends',
      queueType: entry.queueType,
      region: 'JP',
      tier: shown.tier,
      rank: shown.rank,
      leaguePoints: shown.leaguePoints,
      pointsUnit: 'LP',
      wins: usePeak && !sameStep ? null : entry.wins,
      losses: usePeak && !sameStep ? null : entry.losses,
      hotStreak: usePeak && !sameStep ? false : entry.hotStreak,
      level: info.level,
      peak: usePeak || undefined,
      emblemUrl: lolEmblemUrl(shown.tier),
      href: lolProfileUrl(),
      source: info.source,
    };
  });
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

  const slice = text.slice(index, index + 5000);
  const level = Number(slice.match(/"level":(\d+)/)?.[1]);
  const iconId = Number(slice.match(/"profileIconId":(\d+)/)?.[1]);
  const ranked = slice.match(/"queueType":"RANKED_TFT","tier":(?:"([A-Z]+)"|null),"division":(?:"([IV]+)"|null),"points":(\d+|null),"pointsType":"[^"]*","imageUrl":"([^"]*)","top4Count":(\d+|null),"games":(\d+|null)/);
  if (!ranked) throw new Error('TFT rank payload was missing.');

  const tier = ranked[1] || 'UNRANKED';
  const top4 = ranked[5] === 'null' ? null : Number(ranked[5]);
  const gamesPlayed = ranked[6] === 'null' ? null : Number(ranked[6]);

  const previousSeasons = extractJsonArray(slice, 'previousSeasons') || [];
  const bestPast = previousSeasons.reduce((best, season) => {
    const past = (season.ranks || []).find((item) => item.queueType === 'RANKED_TFT');
    if (!past?.tier || past.tier === 'UNRANKED') return best;
    const setNumber = String(season.setName || '').match(/(\d+)/)?.[1] || null;
    const pastTop4 = typeof past.top4Count === 'number' ? past.top4Count : null;
    const pastGames = typeof past.games === 'number' ? past.games : null;
    const candidate = {
      tier: past.tier,
      rank: past.division || null,
      leaguePoints: typeof past.points === 'number' ? past.points : null,
      wins: pastTop4,
      losses: Number.isFinite(pastTop4) && Number.isFinite(pastGames) ? pastGames - pastTop4 : null,
      emblemUrl: past.imageUrl || tftEmblemFallback(past.tier),
      peakNote: setNumber ? `セット${setNumber}` : null,
    };
    if (!best || rankScore(candidate.tier, candidate.rank, candidate.leaguePoints) > rankScore(best.tier, best.rank, best.leaguePoints)) {
      return candidate;
    }
    return best;
  }, null);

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
    bestPast,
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

const toTftGame = (info) => {
  const past = info.bestPast;
  const usePast = Boolean(past) && rankScore(past.tier, past.rank, past.leaguePoints) > rankScore(info.tier, info.rank, info.leaguePoints);
  const shown = usePast ? past : info;
  return {
    id: 'tft',
    game: 'tft',
    name: 'TFT',
    queueType: shown.tier === 'UNRANKED' ? null : 'RANKED_TFT',
    region: 'JP',
    tier: shown.tier,
    rank: shown.rank,
    leaguePoints: shown.leaguePoints,
    pointsUnit: 'LP',
    wins: shown.wins,
    losses: shown.losses,
    hotStreak: usePast ? false : info.hotStreak,
    level: info.level,
    record: 'top4',
    peak: usePast || undefined,
    peakNote: usePast ? past.peakNote : undefined,
    emblemUrl: shown.emblemUrl,
    href: tftProfileUrl(),
    source: info.source,
  };
};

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
  wins: Number.isFinite(info.wins) ? info.wins : null,
  losses: Number.isFinite(info.losses) ? info.losses : null,
  hotStreak: false,
  level: info.level,
  peak: info.peak || undefined,
  emblemUrl: info.tier === 'UNRANKED' ? null : info.emblemUrl,
  href: info.href || valorantTrackerPage(),
  source: info.source,
});

const canonical = (data) => {
  const { updatedAt, ...rest } = data;
  return JSON.stringify(rest);
};

const main = async () => {
  const key = process.env.RIOT_API_KEY || '';
  const valorantPromise = fetchValorantFromTracker().catch((error) => {
    console.error(`VALORANT tracker fetch failed: ${error.message}`);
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
      const html = await fetchText(lolProfileUrl(), HTML_HEADERS);
      lolInfo.peak = parseLolPeak(html);
    } catch (error) {
      console.warn(`LoL peak lookup skipped: ${error.message}`);
    }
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

  const previous = fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, 'utf8')) : null;
  const [valorantInfo, tftPublic] = await Promise.all([valorantPromise, tftPublicPromise]);
  const previousValorant = previous?.games?.find((game) => game.game === 'valorant') || null;
  if (tftInfo) {
    tftInfo.emblemUrl = tftPublic?.emblemUrl || tftInfo.emblemUrl;
    tftInfo.level = tftInfo.level ?? tftPublic?.level ?? null;
    tftInfo.bestPast = tftPublic?.bestPast || null;
  } else {
    tftInfo = tftPublic;
  }
  if (lolInfo && lolInfo.level == null && tftInfo?.level != null) {
    lolInfo.level = tftInfo.level;
  }

  const games = [];
  if (valorantInfo) {
    games.push(toValorantGame(valorantInfo));
  } else if (previousValorant) {
    console.warn('Keeping the previous VALORANT snapshot.');
    games.push(previousValorant);
  }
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
    || previous?.avatarUrl
    || (lolInfo ? await lolIconUrl(lolInfo.profileIconId) : null);

  const output = {
    updatedAt: new Date().toISOString(),
    gameName: lolInfo?.gameName || GAME_NAME,
    tagLine: lolInfo?.tagLine || TAG_LINE,
    puuid: lolInfo?.puuid || null,
    avatarUrl,
    games,
  };

  if (previous && canonical(previous) === canonical(output)) {
    console.log('Rank is unchanged.');
    games.forEach((game) => console.log(`- ${game.name}: ${game.tier} ${game.rank || ''}${game.peak ? ' (peak)' : ''}`.trim()));
    return;
  }

  const jsonText = `${JSON.stringify(output, null, 2)}\n`;
  fs.writeFileSync(outPath, jsonText, 'utf8');
  fs.writeFileSync(jsPath, `window.__RIOT_RANK__ = ${JSON.stringify(output, null, 2)};\n`, 'utf8');
  console.log(`Saved ${games.length} rank${games.length === 1 ? '' : 's'}.`);
  games.forEach((game) => console.log(`- ${game.name}: ${game.tier} ${game.rank || ''}${game.peak ? ' (peak)' : ''} (${game.source})`.trim()));
  console.log(`→ ${outPath}`);
  console.log(`→ ${jsPath}`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
