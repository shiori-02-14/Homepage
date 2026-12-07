(() => {
  const root = document.getElementById('profile-riot');
  if (!root) return;

  const data = window.__RIOT_RANK__;
  const stack = root.querySelector('.profile-riot-stack');
  const empty = root.querySelector('.profile-riot__empty');
  const updated = root.querySelector('.profile-riot__updated');
  if (!stack) return;

  const DIVISION = { I: '1', II: '2', III: '3', IV: '4' };
  const TIER_JA = {
    IRON: 'アイアン',
    BRONZE: 'ブロンズ',
    SILVER: 'シルバー',
    GOLD: 'ゴールド',
    PLATINUM: 'プラチナ',
    EMERALD: 'エメラルド',
    DIAMOND: 'ダイヤモンド',
    ASCENDANT: 'アセンダント',
    IMMORTAL: 'イモータル',
    RADIANT: 'レディアント',
    MASTER: 'マスター',
    GRANDMASTER: 'グランドマスター',
    CHALLENGER: 'チャレンジャー',
  };
  const GAME_LABEL = {
    valorant: 'VALORANT',
    lol: 'LoL',
    tft: 'TFT',
  };
  const QUEUE_LABEL = {
    RANKED_SOLO_5x5: 'ソロ/デュオ',
    RANKED_FLEX_SR: 'フレックス',
    competitive: 'コンペティティブ',
    RANKED_TFT: 'ランク',
  };

  const winRate = (game) => {
    if (!Number.isFinite(game.wins) || !Number.isFinite(game.losses)) return null;
    const total = game.wins + game.losses;
    if (!total) return null;
    return Math.round((game.wins / total) * 100);
  };

  const lpFill = (game) => {
    if (!Number.isFinite(game.leaguePoints)) return null;
    return Math.min(100, Math.max(0, game.leaguePoints));
  };

  const tierLabel = (game) => {
    if (!game.tier || game.tier === 'UNRANKED') return 'アンランク';
    const name = TIER_JA[game.tier] || game.tier;
    const division = DIVISION[game.rank];
    return division ? `${name} ${division}` : name;
  };

  const formatUpdated = (iso) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const text = new Intl.DateTimeFormat('ja-JP', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).format(date);
    return `${text} 更新`;
  };

  const renderBlock = (game) => {
    const link = document.createElement('a');
    link.className = 'profile-riot-block';
    link.href = game.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.dataset.tier = String(game.tier || 'unranked').toLowerCase();
    if (game.game) link.dataset.game = game.game;

    const rate = winRate(game);
    const lp = lpFill(game);
    if (lp != null) link.style.setProperty('--riot-lp', `${lp}%`);

    if (game.emblemUrl) {
      const frame = document.createElement('span');
      frame.className = 'profile-riot__emblem-frame';
      const emblem = document.createElement('img');
      emblem.className = game.game === 'lol' ? 'profile-riot__emblem profile-riot__emblem--wide' : 'profile-riot__emblem';
      emblem.src = game.emblemUrl;
      emblem.alt = '';
      emblem.width = 96;
      emblem.height = 96;
      emblem.decoding = 'async';
      emblem.loading = 'lazy';
      emblem.referrerPolicy = 'no-referrer';
      frame.append(emblem);
      link.append(frame);
    }

    const copy = document.createElement('span');
    copy.className = 'profile-riot__copy';

    const gameName = document.createElement('span');
    gameName.className = 'profile-riot__game';
    gameName.append(document.createTextNode(GAME_LABEL[game.game] || game.name || ''));
    if (game.peak) {
      const peak = document.createElement('span');
      peak.className = 'profile-riot__peak';
      peak.textContent = 'ピーク';
      gameName.append(peak);
    }
    copy.append(gameName);

    const tier = document.createElement('span');
    tier.className = 'profile-riot__tier';
    tier.textContent = tierLabel(game);
    copy.append(tier);

    const bits = [];
    if (Number.isFinite(game.leaguePoints)) bits.push(`${game.leaguePoints} ${game.pointsUnit || 'LP'}`);
    if (game.record === 'top4') {
      if (rate != null) bits.push(`Top 4 ${rate}%`);
    } else if (Number.isFinite(game.wins) && Number.isFinite(game.losses)) {
      bits.push(`${game.wins}勝 ${game.losses}敗`);
      if (rate != null) bits.push(`勝率 ${rate}%`);
    }
    if (game.hotStreak) bits.push('連勝中');
    if (bits.length) {
      const stats = document.createElement('span');
      stats.className = 'profile-riot__stats';
      stats.textContent = bits.join(' · ');
      copy.append(stats);
    }

    const placeText = [game.peakNote || QUEUE_LABEL[game.queueType] || '', game.region].filter(Boolean).join(' · ');
    if (placeText) {
      const place = document.createElement('span');
      place.className = 'profile-riot__place';
      place.textContent = placeText;
      copy.append(place);
    }

    if (lp != null) {
      const bar = document.createElement('span');
      bar.className = 'profile-riot__bar';
      bar.setAttribute('aria-hidden', 'true');
      bar.append(document.createElement('span'));
      copy.append(bar);
    }

    link.append(copy);
    return link;
  };

  if (!data || !Array.isArray(data.games) || !data.games.length) {
    if (empty && !stack.children.length) empty.hidden = false;
    return;
  }

  if (updated) updated.textContent = formatUpdated(data.updatedAt);

  stack.replaceChildren(...data.games.map(renderBlock));
  if (empty) empty.hidden = true;
})();
