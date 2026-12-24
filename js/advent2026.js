(() => {
'use strict';

/**
 * 公開したら href を足すとリンクになります。title は公開記事のタイトルで上書きできます。
 * 例: 1: { href: 'articles/xxx.html', title: 'タイトル', image: 'assets/...', platform: 'local' }
 * サムネイルは、公開済み記事のタイトルか href から自動で取ります。image があればそれを優先します。
 * platform: local | qiita | note | zenn
 */
const ADVENT_ARTICLES = Object.fromEntries(
  Array.from({ length: 25 }, (_, index) => [index + 1, { title: 'タイトル未定' }])
);

ADVENT_ARTICLES[1] = {
  title: '一人アドカレ（2026）やってみる。',
  href: 'https://note.com/shiori_02_14_/n/n9c6f66987918',
  image: 'https://assets.st-note.com/production/uploads/images/335939889/rectangle_large_type_2_05e290a4453266128b4807e4d43c5ce9.png?width=640',
  platform: 'note',
};

ADVENT_ARTICLES[2] = {
  title: 'AI丸投げnoteで錬金術',
  href: 'https://note.com/shiori_02_14_/n/nb297f83005ff',
  image: 'https://assets.st-note.com/production/uploads/images/343295764/rectangle_large_type_2_89c3e72dbf3448dd107554e807efc67e.png?width=640',
  platform: 'note',
};

ADVENT_ARTICLES[3] = {
  title: '〇〇は過小評価されている！',
  href: 'https://note.com/shiori_02_14_/n/n3274218c9e7b',
  image: 'https://assets.st-note.com/production/uploads/images/335794150/rectangle_large_type_2_f0267d00619f3697fc61395ffdadf2d9.png?width=640',
  platform: 'note',
};
ADVENT_ARTICLES[4] = {
  title: '〇〇に課金しろ',
  href: 'https://note.com/shiori_02_14_/n/nf12c9232eae0',
  image: 'https://assets.st-note.com/production/uploads/images/344327214/rectangle_large_type_2_0c0d505a591bd8738e555c35851a2c5c.png?width=640',
  platform: 'note',
};
ADVENT_ARTICLES[5] = {
  title: '滑らない話',
  href: 'https://note.com/shiori_02_14_/n/ne61cec102bb7',
  image: 'https://assets.st-note.com/production/uploads/images/344961925/rectangle_large_type_2_cf49891ae55d9ba88e7e7ab7dd7863d9.png?width=640',
  platform: 'note',
};
ADVENT_ARTICLES[6] = {
  title: 'Macの選び方（令和最新版）',
  href: 'https://qiita.com/shiori_02_14_/items/3a182431ffa34c755078',
  image: 'https://qiita-user-contents.imgix.net/https%3A%2F%2Fqiita-user-contents.imgix.net%2Fhttps%253A%252F%252Fcdn.qiita.com%252Fassets%252Fpublic%252Farticle-ogp-background-afbab5eb44e0b055cce1258705637a91.png%3Fixlib%3Drb-4.1.1%26w%3D1200%26blend64%3DaHR0cHM6Ly9xaWl0YS11c2VyLXByb2ZpbGUtaW1hZ2VzLmltZ2l4Lm5ldC9odHRwcyUzQSUyRiUyRnFpaXRhLWltYWdlLXN0b3JlLnMzLmFwLW5vcnRoZWFzdC0xLmFtYXpvbmF3cy5jb20lMkYwJTJGNDE5OTM5MiUyRnByb2ZpbGUtaW1hZ2VzJTJGMTc5MTk3NTg0Nj9peGxpYj1yYi00LjEuMSZhcj0xJTNBMSZmaXQ9Y3JvcCZtYXNrPWVsbGlwc2UmYmc9RkZGRkZGJmZtPXBuZzMyJnM9YTE5MjkxMzNmYWNiZTkwZWY3ZjY4ZjkwMzFmMzAwNDc%26blend-x%3D120%26blend-y%3D467%26blend-w%3D82%26blend-h%3D82%26blend-mode%3Dnormal%26s%3D9d666eb65a382fa9d1b3774f2f047a8b?ixlib=rb-4.1.1&w=1200&fm=jpg&mark64=aHR0cHM6Ly9xaWl0YS11c2VyLWNvbnRlbnRzLmltZ2l4Lm5ldC9-dGV4dD9peGxpYj1yYi00LjEuMSZ3PTk2MCZoPTMyNCZ0eHQ9TWFjJUUzJTgxJUFFJUU5JTgxJUI4JUUzJTgxJUIzJUU2JTk2JUI5JUVGJUJDJTg4JUU0JUJCJUE0JUU1JTkyJThDJUU2JTlDJTgwJUU2JTk2JUIwJUU3JTg5JTg4JUVGJUJDJTg5JnR4dC1hbGlnbj1sZWZ0JTJDdG9wJnR4dC1jb2xvcj0lMjMxRTIxMjEmdHh0LWZvbnQ9SGlyYWdpbm8lMjBTYW5zJTIwVzYmdHh0LXNpemU9NTYmdHh0LXBhZD0wJnM9ODQ1YzYyM2M2YTU0NmQ2NjlkMzExNDJjZWZjODcxYmQ&mark-x=120&mark-y=112&blend64=aHR0cHM6Ly9xaWl0YS11c2VyLWNvbnRlbnRzLmltZ2l4Lm5ldC9-dGV4dD9peGxpYj1yYi00LjEuMSZ3PTgzOCZoPTU4JnR4dD0lNDBzaGlvcmlfMDJfMTRfJnR4dC1jb2xvcj0lMjMxRTIxMjEmdHh0LWZvbnQ9SGlyYWdpbm8lMjBTYW5zJTIwVzYmdHh0LXNpemU9MzYmdHh0LXBhZD0wJnM9MTMyMjRlNzQ3ODUxYTFjOGE3YTgxYzU2NmZmMGRiOGQ&blend-x=242&blend-y=480&blend-w=838&blend-h=46&blend-fit=crop&blend-crop=left%2Cbottom&blend-mode=normal&s=9a218ea733943f48b35d9f5cc48c1b0c',
  platform: 'qiita',
};
ADVENT_ARTICLES[7] = {
  title: 'ラーメン二郎のすゝめ',
  href: 'https://note.com/shiori_02_14_/n/ncaf9f69f3306',
  image: 'https://assets.st-note.com/production/uploads/images/340494628/rectangle_large_type_2_d213f8c04206e6cce4cd94331223ffe6.png?width=640',
  platform: 'note',
};
ADVENT_ARTICLES[11] = {
  title: '再現料理にチャレンジ Part1',
  href: 'https://note.com/shiori_02_14_/n/n35c8e9b9690c',
  image: 'https://assets.st-note.com/production/uploads/images/345850326/rectangle_large_type_2_4f179748cd690124479918745ee2e88e.png?width=640',
  platform: 'note',
};
ADVENT_ARTICLES[12] = {
  title: 'アキバ飯。',
  href: 'https://note.com/shiori_02_14_/n/n45ed6a6cccee',
  image: 'https://assets.st-note.com/production/uploads/images/346787735/rectangle_large_type_2_9472ac14404b779494b8e834d7c52657.png?width=640',
  platform: 'note',
};
ADVENT_ARTICLES[13] = {
  title: '技育祭2026【秋】に行ってみた',
  href: 'https://note.com/shiori_02_14_/n/nb525edd78208',
  image: 'https://assets.st-note.com/production/uploads/images/347043136/rectangle_large_type_2_5a837f06810825a053bec0143e6bfcfe.png?width=640',
  platform: 'note',
};
ADVENT_ARTICLES[14] = {
  title: 'Twitter/タラーを冷笑するな☝️',
  href: 'https://note.com/shiori_02_14_/n/nf7e9b03602c3',
  image: 'https://assets.st-note.com/production/uploads/images/347947076/rectangle_large_type_2_7d5626d8d73d0d7e2be94bca70c58161.png?width=640',
  platform: 'note',
};
ADVENT_ARTICLES[15] = {
  title: '～死ぬまでにしたい100のこと〜',
  href: 'https://note.com/shiori_02_14_/n/n6088d4d4d795',
  image: 'https://assets.st-note.com/production/uploads/images/352069122/rectangle_large_type_2_b5890472d6bbbee9eb6eb5d58258f3bd.jpg?width=640',
  platform: 'note',
};
ADVENT_ARTICLES[16] = {
  title: 'ほろよいTier',
  href: 'https://note.com/shiori_02_14_/n/n16eb4ef20c0e',
  image: 'https://assets.st-note.com/production/uploads/images/352098124/rectangle_large_type_2_869a5faf09de0760c4ccc82aa76bf717.jpg?width=640',
  platform: 'note',
};
ADVENT_ARTICLES[17] = {
  title: 'ハッカソン←意味ある？笑',
  href: 'https://qiita.com/shiori_02_14_/items/88697cca4588173f8283',
  image: 'https://qiita-user-contents.imgix.net/https%3A%2F%2Fqiita-user-contents.imgix.net%2Fhttps%253A%252F%252Fcdn.qiita.com%252Fassets%252Fpublic%252Fadvent-calendar-ogp-background-7940cd1c8db80a7ec40711d90f43539e.jpg%3Fixlib%3Drb-4.1.1%26w%3D1200%26blend64%3DaHR0cHM6Ly9xaWl0YS11c2VyLXByb2ZpbGUtaW1hZ2VzLmltZ2l4Lm5ldC9odHRwcyUzQSUyRiUyRnFpaXRhLWltYWdlLXN0b3JlLnMzLmFwLW5vcnRoZWFzdC0xLmFtYXpvbmF3cy5jb20lMkYwJTJGNDE5OTM5MiUyRnByb2ZpbGUtaW1hZ2VzJTJGMTc5MTk3NTg0Nj9peGxpYj1yYi00LjEuMSZhcj0xJTNBMSZmaXQ9Y3JvcCZtYXNrPWVsbGlwc2UmYmc9RkZGRkZGJmZtPXBuZzMyJnM9YTE5MjkxMzNmYWNiZTkwZWY3ZjY4ZjkwMzFmMzAwNDc%26blend-x%3D120%26blend-y%3D467%26blend-w%3D82%26blend-h%3D82%26blend-mode%3Dnormal%26s%3D9115c376ab19c73f914e417039cb911b?ixlib=rb-4.1.1&w=1200&fm=jpg&mark64=aHR0cHM6Ly9xaWl0YS11c2VyLWNvbnRlbnRzLmltZ2l4Lm5ldC9-dGV4dD9peGxpYj1yYi00LjEuMSZ3PTk2MCZoPTMyNCZ0eHQ9JUUzJTgzJThGJUUzJTgzJTgzJUUzJTgyJUFCJUUzJTgyJUJEJUUzJTgzJUIzJUUyJTg2JTkwJUU2JTg0JThGJUU1JTkxJUIzJUUzJTgxJTgyJUUzJTgyJThCJUVGJUJDJTlGJUU3JUFDJTkxJnR4dC1hbGlnbj1sZWZ0JTJDdG9wJnR4dC1jb2xvcj0lMjMzQTNDM0MmdHh0LWZvbnQ9SGlyYWdpbm8lMjBTYW5zJTIwVzYmdHh0LXNpemU9NTYmdHh0LXBhZD0wJnM9YjA3YjNkM2ExYTk1NDA1MDgyNzMwNDNhMzg3ZDE2ZjY&mark-x=120&mark-y=112&blend64=aHR0cHM6Ly9xaWl0YS11c2VyLWNvbnRlbnRzLmltZ2l4Lm5ldC9-dGV4dD9peGxpYj1yYi00LjEuMSZ3PTgzOCZoPTU4JnR4dD0lNDBzaGlvcmlfMDJfMTRfJnR4dC1jb2xvcj0lMjMzQTNDM0MmdHh0LWZvbnQ9SGlyYWdpbm8lMjBTYW5zJTIwVzYmdHh0LXNpemU9MzYmdHh0LXBhZD0wJnM9ZDZhNWMxYTE1ZmU1ZDc4ODcyMGI3ZWZiZDM4Yzk1ZTI&blend-x=242&blend-y=480&blend-w=838&blend-h=46&blend-fit=crop&blend-crop=left%2Cbottom&blend-mode=normal&s=9b43aa8ad9ce2b7350fd530a3f92c198',
  platform: 'qiita',
};
ADVENT_ARTICLES[18] = {
  title: '同窓会で使う席替えツールを作った話',
  href: 'https://zenn.dev/shiori_02_14/articles/reunion-seat-tool-memorial',
  image: 'https://res.cloudinary.com/zenn/image/upload/s--wzZ1kvZ1--/c_fit%2Cg_north_west%2Cl_text:notosansjp-medium.otf_55:%25E5%2590%258C%25E7%25AA%2593%25E4%25BC%259A%25E3%2581%25A7%25E4%25BD%25BF%25E3%2581%2586%25E5%25B8%25AD%25E6%259B%25BF%25E3%2581%2588%25E3%2583%2584%25E3%2583%25BC%25E3%2583%25AB%25E3%2582%2592%25E4%25BD%259C%25E3%2581%25A3%25E3%2581%259F%25E8%25A9%25B1%2Cw_1010%2Cx_90%2Cy_100/g_south_west%2Cl_text:notosansjp-medium.otf_37:%25E3%2581%2597%25E3%2581%258A%25E3%2582%258A%2520%2Cx_203%2Cy_121/g_south_west%2Ch_90%2Cl_fetch:aHR0cHM6Ly9zdGF0aWMuemVubi5zdHVkaW8vdXNlci11cGxvYWQvYXZhdGFyL2U5YzkwNTk1YmMuanBlZw==%2Cr_max%2Cw_90%2Cx_87%2Cy_95/v1627283836/default/og-base-w1200-v2.png?_a=BACMTiAE',
  platform: 'zenn',
};
ADVENT_ARTICLES[19] = {
  title: 'クレカデッキ',
  href: 'https://note.com/shiori_02_14_/n/n209c9e19b500',
  image: 'https://assets.st-note.com/production/uploads/images/353990018/rectangle_large_type_2_2119dd714fe1e7d3b253f280363ad9ac.png?width=640',
  platform: 'note',
};
ADVENT_ARTICLES[21] = {
  title: 'Twitterで自己分析してみた',
  href: 'https://qiita.com/shiori_02_14_/items/552e3f9f6c8180bf8413',
  image: 'https://qiita-user-contents.imgix.net/https%3A%2F%2Fqiita-user-contents.imgix.net%2Fhttps%253A%252F%252Fcdn.qiita.com%252Fassets%252Fpublic%252Farticle-ogp-background-afbab5eb44e0b055cce1258705637a91.png%3Fixlib%3Drb-4.1.1%26w%3D1200%26blend64%3DaHR0cHM6Ly9xaWl0YS11c2VyLXByb2ZpbGUtaW1hZ2VzLmltZ2l4Lm5ldC9odHRwcyUzQSUyRiUyRnFpaXRhLWltYWdlLXN0b3JlLnMzLmFwLW5vcnRoZWFzdC0xLmFtYXpvbmF3cy5jb20lMkYwJTJGNDE5OTM5MiUyRnByb2ZpbGUtaW1hZ2VzJTJGMTc5MTk3NTg0Nj9peGxpYj1yYi00LjEuMSZhcj0xJTNBMSZmaXQ9Y3JvcCZtYXNrPWVsbGlwc2UmYmc9RkZGRkZGJmZtPXBuZzMyJnM9YTE5MjkxMzNmYWNiZTkwZWY3ZjY4ZjkwMzFmMzAwNDc%26blend-x%3D120%26blend-y%3D467%26blend-w%3D82%26blend-h%3D82%26blend-mode%3Dnormal%26s%3D9d666eb65a382fa9d1b3774f2f047a8b?ixlib=rb-4.1.1&w=1200&fm=jpg&mark64=aHR0cHM6Ly9xaWl0YS11c2VyLWNvbnRlbnRzLmltZ2l4Lm5ldC9-dGV4dD9peGxpYj1yYi00LjEuMSZ3PTk2MCZoPTMyNCZ0eHQ9VHdpdHRlciVFMyU4MSVBNyVFOCU4NyVBQSVFNSVCNyVCMSVFNSU4OCU4NiVFNiU5RSU5MCVFMyU4MSU5NyVFMyU4MSVBNiVFMyU4MSVCRiVFMyU4MSU5RiZ0eHQtYWxpZ249bGVmdCUyQ3RvcCZ0eHQtY29sb3I9JTIzMUUyMTIxJnR4dC1mb250PUhpcmFnaW5vJTIwU2FucyUyMFc2JnR4dC1zaXplPTU2JnR4dC1wYWQ9MCZzPTM4YzYxMDRhOTU1NWEyOGRmYjNhNmYyYjY2NDc4NTcx&mark-x=120&mark-y=112&blend64=aHR0cHM6Ly9xaWl0YS11c2VyLWNvbnRlbnRzLmltZ2l4Lm5ldC9-dGV4dD9peGxpYj1yYi00LjEuMSZ3PTgzOCZoPTU4JnR4dD0lNDBzaGlvcmlfMDJfMTRfJnR4dC1jb2xvcj0lMjMxRTIxMjEmdHh0LWZvbnQ9SGlyYWdpbm8lMjBTYW5zJTIwVzYmdHh0LXNpemU9MzYmdHh0LXBhZD0wJnM9MTMyMjRlNzQ3ODUxYTFjOGE3YTgxYzU2NmZmMGRiOGQ&blend-x=242&blend-y=480&blend-w=838&blend-h=46&blend-fit=crop&blend-crop=left%2Cbottom&blend-mode=normal&s=7524e189079c5dcf4b35db9de9fa7a44',
  platform: 'qiita',
};
ADVENT_ARTICLES[24] = {
  title: 'イブの夜なにしてる？',
  href: 'https://note.com/shiori_02_14_/n/na2b20dea049e',
  image: 'https://assets.st-note.com/production/uploads/images/354905265/rectangle_large_type_2_fdb65d9b6f1fcc3485dda03edfc25be4.png?width=640',
  platform: 'note',
};

const ADVENT_DAYS = 25;
const VIEW_STORAGE_KEY = 'advent2026-view';
const VALID_VIEWS = new Set(['grid', 'list']);

const UNPUBLISHED_THUMB = 'assets/media/advent/unpublished.jpg?v=20261130c';

const PLATFORM_BADGE = {
  local: { label: 'Local', className: 'badge--local' },
  qiita: { label: 'Qiita', className: 'badge--qiita' },
  note: { label: 'note', className: 'badge--note' },
  zenn: { label: 'Zenn', className: 'badge--zenn' },
};

const getJstDate = () => {
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  return new Date(utc + 9 * 3600000);
};

const getTodayAdventDay = (jst) => {
  if (jst.getFullYear() !== 2026 || jst.getMonth() !== 11) return 0;
  const day = jst.getDate();
  return day >= 1 && day <= ADVENT_DAYS ? day : 0;
};

const isAdventSeason = (jst) => getTodayAdventDay(jst) > 0;

const isDayUnlocked = (day, jst) => {
  const year = jst.getFullYear();
  const month = jst.getMonth();
  const date = jst.getDate();

  if (year > 2026) return true;
  if (year < 2026) return false;
  if (month > 11) return true;
  if (month < 11) return false;
  return date >= day;
};

/** 12月前は登録済み記事をプレビュー表示 */
const isBeforeAdventSeason = (jst) => {
  const year = jst.getFullYear();
  const month = jst.getMonth();
  return year < 2026 || (year === 2026 && month < 11);
};

const escapeHtml = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const resolveArticleMeta = (article) => {
  if (!article) return article;

  const local = window.__LOCAL_ARTICLES__?.find((item) => item.link === article.href);
  return {
    ...article,
    title: article.title || local?.title || '',
    image: article.image || local?.imageUrl || lookupManifestImage(article.href) || '',
    platform: article.platform || local?.source || '',
  };
};

const formatAdventDate = (day) => {
  const dd = String(day).padStart(2, '0');
  return {
    display: `Day ${day}`,
    datetime: `2026-12-${dd}`,
  };
};

const getPlatformBadge = (platform) => (
  PLATFORM_BADGE[platform] || { label: 'Day', className: 'badge--local' }
);

const createPadCell = () => {
  const item = document.createElement('li');
  item.className = 'advent-cell advent-cell--pad';
  item.setAttribute('aria-hidden', 'true');
  return item;
};

const createCalendarCell = (day, article, status) => {
  const meta = article ? resolveArticleMeta(article) : null;
  const title = meta?.title?.trim() || '';
  const isOpen = status === 'open' && Boolean(meta?.href);
  const item = document.createElement('li');
  item.className = 'advent-cell';
  item.dataset.day = String(day);
  if (title) item.classList.add('advent-cell--entry');
  if (isOpen) item.classList.add('advent-cell--open');
  if (status === 'ready') item.classList.add('advent-cell--ready');

  const image = String(meta?.image || '').trim();
  const unpublished = Boolean(title) && !isOpen && !image;
  if (image) item.classList.add('advent-cell--has-thumb');
  const label = title ? `12月${day}日 — ${title}${unpublished ? '（未公開）' : ''}` : `12月${day}日`;
  const thumb = image
    ? `<span class="advent-cell__thumb"><img src="${escapeHtml(image)}" alt="" /></span>`
    : '';
  const statusHtml = unpublished ? '<span class="advent-cell__status">未公開</span>' : '';
  const body = `
    <span class="advent-cell__date">${day}</span>
    ${thumb}
    ${statusHtml}
  `;

  if (isOpen) {
    item.innerHTML = `<a class="advent-cell__body" href="${escapeHtml(meta.href)}" aria-label="${escapeHtml(label)}">${body}</a>`;
  } else {
    item.innerHTML = `<div class="advent-cell__body" aria-label="${escapeHtml(label)}">${body}</div>`;
  }

  return item;
};

const createListCard = ({ day, article }) => {
  const meta = article ? resolveArticleMeta(article) : null;
  const title = meta?.title?.trim() || 'タイトル未定';

  const date = formatAdventDate(day);
  const isOpen = Boolean(meta?.href);
  const badge = meta?.platform ? getPlatformBadge(meta.platform) : null;
  const item = document.createElement('li');
  item.className = `card card--article${isOpen ? '' : ' card--upcoming'}`;
  item.dataset.day = String(day);

  const thumbHtml = isOpen && meta?.image
    ? `<div class="card__thumb"><img src="${escapeHtml(meta.image)}" alt="" width="272" height="153" loading="lazy" decoding="async" /></div>`
    : `<div class="card__thumb card__thumb--unpublished"><img src="${UNPUBLISHED_THUMB}" alt="" width="956" height="506" loading="lazy" decoding="async" /></div>`;
  const badgeHtml = badge
    ? `<span class="badge ${badge.className} badge--corner">${escapeHtml(badge.label)}</span>`
    : '';
  const body = `
    ${thumbHtml}
    <div class="card__content">
      <div class="card__head">
        <time class="card__date" datetime="${date.datetime}">${date.display}</time>
        ${badgeHtml}
      </div>
      <h3>${escapeHtml(title)}</h3>
    </div>
  `;

  if (isOpen) {
    item.innerHTML = `<a class="card__link" href="${escapeHtml(meta.href)}">${body}</a>`;
  } else {
    item.innerHTML = `<div class="card__link">${body}</div>`;
  }

  return item;
};

const updateProgress = (publishedCount) => {
  const el = document.getElementById('advent-progress');
  if (!el) return;
  el.textContent = `${publishedCount} / ${ADVENT_DAYS} 公開済み`;
};

const getStoredView = () => {
  try {
    const value = localStorage.getItem(VIEW_STORAGE_KEY);
    return VALID_VIEWS.has(value) ? value : 'grid';
  } catch {
    return 'grid';
  }
};

const buildDayState = (day, jst) => {
  const article = ADVENT_ARTICLES[day];
  const unlocked = isDayUnlocked(day, jst);
  const canPreview = unlocked || isBeforeAdventSeason(jst);

  if (article?.href) {
    if (canPreview) {
      return {
        published: true,
        grid: () => createCalendarCell(day, article, 'open'),
        list: () => createListCard({ day, article }),
      };
    }
    return {
      published: true,
      grid: () => createCalendarCell(day, article, 'locked'),
      list: () => createListCard({ day, article }),
    };
  }

  if (unlocked) {
    return {
      published: false,
      grid: () => createCalendarCell(day, article, 'ready'),
      list: () => createListCard({ day, article }),
    };
  }

  return {
    published: false,
    grid: () => createCalendarCell(day, article, 'locked'),
    list: () => createListCard({ day, article }),
  };
};

const normalizeTitle = (value) => String(value || '')
  .replace(/\s+/g, '')
  .replace(/[～〜]/g, '~')
  .toLowerCase();

const lookupManifestImage = (link) => {
  const images = window.__ARTICLE_IMAGES__;
  if (!images || !link) return '';
  const key = String(link).trim().replace(/\/$/, '');
  return images[key] || images[link] || '';
};

const mountListThumb = (day, imageUrl) => {
  const card = document.querySelector(`#advent-list [data-day="${day}"]`);
  const slot = card?.querySelector('.card__thumb');
  if (!slot || !imageUrl || slot.querySelector('img')) return;
  slot.classList.remove('card__thumb--placeholder');
  card.querySelector('.advent-entry__status')?.remove();
  const img = document.createElement('img');
  img.alt = '';
  img.width = 272;
  img.height = 153;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.src = imageUrl;
  slot.appendChild(img);
};

const mountCellThumb = (day, imageUrl) => {
  mountListThumb(day, imageUrl);
  const cell = document.querySelector(`#advent-grid [data-day="${day}"]`);
  const body = cell?.querySelector('.advent-cell__body');
  if (!cell || !body || !imageUrl || cell.querySelector('.advent-cell__thumb')) return;
  cell.classList.add('advent-cell--has-thumb');
  cell.querySelector('.advent-cell__status')?.remove();
  const thumb = document.createElement('span');
  thumb.className = 'advent-cell__thumb';
  const img = document.createElement('img');
  img.alt = '';
  img.src = imageUrl;
  thumb.appendChild(img);
  body.appendChild(thumb);
};

const fetchJson = async (url, timeoutMs = 6000) => {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    if (!response.ok) throw new Error(String(response.status));
    return await response.json();
  } finally {
    window.clearTimeout(timer);
  }
};

const extractOgpImage = (html) => {
  const patterns = [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i
  ];
  for (const pattern of patterns) {
    const match = String(html || '').match(pattern);
    if (!match?.[1]) continue;
    const url = match[1].replace(/&amp;/g, '&').trim();
    if (url.startsWith('http')) return url;
  }
  return '';
};

const fetchOgpImage = async (pageUrl) => {
  const seeded = lookupManifestImage(pageUrl);
  if (seeded) return seeded;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(`https://r.jina.ai/${pageUrl}`, {
      signal: controller.signal,
      cache: 'no-store',
      headers: {
        'X-Return-Format': 'html',
        Accept: 'text/html'
      }
    });
    if (!response.ok) return '';
    return extractOgpImage(await response.text());
  } catch (_) {
    return '';
  } finally {
    window.clearTimeout(timer);
  }
};

const collectKnownArticles = async () => {
  const items = [];
  const push = (title, link, imageUrl) => {
    const name = String(title || '').trim();
    const href = String(link || '').trim();
    if (!name || !href) return;
    items.push({
      title: name,
      link: href,
      imageUrl: String(imageUrl || '').trim() || lookupManifestImage(href)
    });
  };

  (window.__LOCAL_ARTICLES__ || []).forEach((item) => {
    push(item.title, item.link, item.imageUrl);
  });
  (window.__NOTE_FEED__ || []).forEach((item) => {
    push(item.title, item.link, item.imageUrl);
  });

  try {
    const qiita = await fetchJson('https://qiita.com/api/v2/users/shiori_02_14_/items?per_page=100');
    if (Array.isArray(qiita)) {
      qiita.forEach((item) => push(item.title, item.url, ''));
    }
  } catch (_) {}

  try {
    const zenn = await fetchJson('https://zenn.dev/api/articles?username=shiori_02_14&order=latest', 4000);
    const articles = Array.isArray(zenn?.articles) ? zenn.articles : [];
    articles.forEach((item) => {
      const path = item.path || (item.slug ? `/shiori_02_14/articles/${item.slug}` : '');
      push(item.title, path ? `https://zenn.dev${path}` : '', '');
    });
  } catch (_) {}

  return items;
};

const hydrateAdventThumbs = async () => {
  const known = await collectKnownArticles();
  const byTitle = new Map();
  known.forEach((item) => {
    const key = normalizeTitle(item.title);
    if (key && !byTitle.has(key)) byTitle.set(key, item);
  });

  const jobs = [];
  for (let day = 1; day <= ADVENT_DAYS; day += 1) {
    const article = ADVENT_ARTICLES[day];
    if (!article?.title || article.image) {
      if (article?.image) mountCellThumb(day, article.image);
      continue;
    }
    const matched = byTitle.get(normalizeTitle(article.title));
    const link = String(article.href || matched?.link || '').trim();
    const directImage = matched?.imageUrl || lookupManifestImage(link);
    if (directImage) {
      mountCellThumb(day, directImage);
      continue;
    }
    if (/^https?:\/\//i.test(link)) jobs.push({ day, link });
  }

  let index = 0;
  const worker = async () => {
    while (index < jobs.length) {
      const job = jobs[index];
      index += 1;
      const imageUrl = await fetchOgpImage(job.link);
      if (imageUrl) mountCellThumb(job.day, imageUrl);
    }
  };
  const workers = Math.min(3, jobs.length);
  if (workers > 0) {
    await Promise.all(Array.from({ length: workers }, worker));
  }
};

const syncSeasonalAdventUi = (jst) => {
  const inSeason = isAdventSeason(jst);
  document.querySelectorAll('.advent-banner').forEach((banner) => {
    banner.hidden = !inSeason;
  });
};

const renderTodayPanel = (jst) => {
  const root = document.getElementById('advent-today');
  if (!root) return;

  const day = getTodayAdventDay(jst);
  if (!day) {
    root.hidden = true;
    root.replaceChildren();
    return;
  }

  const meta = resolveArticleMeta(ADVENT_ARTICLES[day]);
  const published = Boolean(meta?.href);
  const title = meta?.title?.trim() || 'タイトル未定';
  const image = String(meta?.image || '').trim() || UNPUBLISHED_THUMB;
  const badge = published && meta?.platform ? getPlatformBadge(meta.platform) : null;
  const onCalendarPage = Boolean(document.getElementById('advent-grid'));
  const href = published ? meta.href : (onCalendarPage ? '#advent-grid' : 'advent2026.html');
  const cta = published ? '記事を読む →' : 'カレンダーを見る →';
  const status = published ? `12月${day}日の記事` : `12月${day}日の記事はまだ公開されていません`;
  const badgeHtml = badge
    ? `<span class="badge ${badge.className}">${escapeHtml(badge.label)}</span>`
    : '';
  const calendarLink = (!onCalendarPage && published)
    ? '<a class="advent-today__calendar" href="advent2026.html">カレンダーを見る →</a>'
    : '';

  root.hidden = false;
  root.innerHTML = `
    <a class="advent-today__card" href="${escapeHtml(href)}">
      <span class="advent-today__thumb">
        <img src="${escapeHtml(image)}" alt="" />
      </span>
      <span class="advent-today__body">
        <span class="advent-today__eyebrow">本日のアドカレ</span>
        <span class="advent-today__day">Day ${day}</span>
        <span class="advent-today__title">${escapeHtml(published ? title : status)}</span>
        <span class="advent-today__meta">
          ${badgeHtml}
          <span class="advent-today__status">${escapeHtml(published ? status : '公開されたらここに出ます')}</span>
        </span>
        <span class="advent-today__cta">${cta}</span>
      </span>
    </a>
    ${calendarLink}
  `;
};

const markTodayCell = (jst) => {
  const day = getTodayAdventDay(jst);
  if (!day) return;
  const cell = document.querySelector(`#advent-grid [data-day="${day}"]`);
  if (!cell) return;
  cell.classList.add('advent-cell--today');
  const date = cell.querySelector('.advent-cell__date');
  if (date && !cell.querySelector('.advent-cell__today')) {
    const mark = document.createElement('span');
    mark.className = 'advent-cell__today';
    mark.textContent = '今日';
    date.after(mark);
  }
};

const initAdvent2026 = () => {
  const jst = getJstDate();
  syncSeasonalAdventUi(jst);
  renderTodayPanel(jst);

  const grid = document.getElementById('advent-grid');
  const list = document.getElementById('advent-list');
  if (!grid || !list) return;

  const dayStates = [];
  let publishedCount = 0;

  for (let day = 1; day <= ADVENT_DAYS; day += 1) {
    const state = buildDayState(day, jst);
    if (state.published) publishedCount += 1;
    dayStates.push(state);
  }

  const gridFragment = document.createDocumentFragment();
  const leadingBlanks = new Date(Date.UTC(2026, 11, 1)).getUTCDay();
  for (let index = 0; index < leadingBlanks; index += 1) {
    gridFragment.appendChild(createPadCell());
  }
  dayStates.forEach((state) => {
    gridFragment.appendChild(state.grid());
  });
  const trailingBlanks = (leadingBlanks + ADVENT_DAYS) % 7;
  if (trailingBlanks) {
    for (let index = 0; index < 7 - trailingBlanks; index += 1) {
      gridFragment.appendChild(createPadCell());
    }
  }
  grid.appendChild(gridFragment);

  const listFragment = document.createDocumentFragment();
  dayStates.forEach((state) => {
    const row = state.list();
    if (row) listFragment.appendChild(row);
  });
  list.appendChild(listFragment);

  updateProgress(publishedCount);
  markTodayCell(jst);
  void hydrateAdventThumbs();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAdvent2026, { once: true });
} else {
  initAdvent2026();
}
})();
