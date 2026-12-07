#!/usr/bin/env node
/**
 * dアニメストアの公開ランキングAPIから見放題アニメ一覧を取得し、
 * data/danime-works.json と data/danime-works.js に保存する。
 *
 * ローカル実行: node tools/fetch-danime.js
 */
const fs = require('fs');
const path = require('path');

const API_BASE = 'https://animestore.docomo.ne.jp/animestore/rest/WS000103';
const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const SOURCES = [
  { rankingType: '07', label: '人気作', pages: [0, 100], length: 100 },
  { rankingType: '01', label: '注目作', pages: [0], length: 60 },
];

const upgradeThumbUrl = (url) => {
  if (!url) return '';
  return url.replace(/_6\.png(\?.*)?$/, '_2.png$1');
};

const fetchRankingSlice = async (rankingType, start, length) => {
  const url = `${API_BASE}?rankingType=${rankingType}&start=${start}&length=${length}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(`dアニメストア API HTTP ${res.status} (${url})`);
  }
  const json = await res.json();
  if (json.resultCd !== '00' || !Array.isArray(json.data?.workList)) {
    throw new Error(`dアニメストア API error resultCd=${json.resultCd} (${url})`);
  }
  return json.data.workList;
};

const main = async () => {
  const seenIds = new Set();
  const seenTitles = new Set();
  const works = [];

  for (const src of SOURCES) {
    for (const start of src.pages) {
      const list = await fetchRankingSlice(src.rankingType, start, src.length);
      for (const entry of list) {
        const workId = String(entry?.workId || '').trim();
        const info = entry?.workInfo || {};
        const title = String(info.workTitle || '').trim();
        if (!workId || !title) continue;
        if (seenIds.has(workId) || seenTitles.has(title)) continue;

        // 見放題・全年齢・アニメ作品のみに限定
        if (info.vodType !== 'svod') continue;
        if (String(info.ageLimitType ?? '0') !== '0') continue;
        if (Array.isArray(info.workTypeList) && !info.workTypeList.includes('anime')) continue;

        seenIds.add(workId);
        seenTitles.add(title);

        const rawCover = String(info.mainKeyVisualPath || '');
        works.push({
          id: workId,
          title,
          url: info.link || `https://animestore.docomo.ne.jp/animestore/ci_pc?workId=${workId}`,
          cover: upgradeThumbUrl(rawCover),
          coverFallback: rawCover,
          favorites: Number(info.favoriteCount) || 0,
          category: src.label,
        });
      }
    }
  }

  if (works.length < 20) {
    throw new Error(`Fetched too few d-Anime works: ${works.length}`);
  }

  const output = {
    updatedAt: new Date().toISOString(),
    source: 'danime-store',
    count: works.length,
    works,
  };

  const outJsonPath = path.join(__dirname, '../data/danime-works.json');
  const outJsPath = path.join(__dirname, '../data/danime-works.js');

  fs.writeFileSync(outJsonPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  fs.writeFileSync(outJsPath, `window.__DANIME_WORKS__ = ${JSON.stringify(output, null, 2)};\n`, 'utf8');

  console.log(`Saved ${works.length} d-Anime works`);
  console.log(`→ ${outJsonPath}`);
  console.log(`→ ${outJsPath}`);
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
