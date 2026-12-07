(() => {
  'use strict';

  const FORTUNE_DATA_KEY = '__SHIORI_FORTUNE_DATA__';
  const DANIME_DATA_KEY = '__DANIME_WORKS__';
  const SOUND_STORAGE_KEY = 'shiori-fortune-sound-v1';

  const FALLBACK_ANIME_LIST = [
    { id: '26610', title: '薬屋のひとりごと', url: 'https://animestore.docomo.ne.jp/animestore/ci_pc?workId=26610', cover: '', coverFallback: '', favorites: 382219 },
    { id: '24292', title: '呪術廻戦', url: 'https://animestore.docomo.ne.jp/animestore/ci_pc?workId=24292', cover: '', coverFallback: '', favorites: 323836 },
    { id: '26609', title: '葬送のフリーレン', url: 'https://animestore.docomo.ne.jp/animestore/ci_pc?workId=26609', cover: '', coverFallback: '', favorites: 320733 },
    { id: '25641', title: 'リコリス・リコイル', url: 'https://animestore.docomo.ne.jp/animestore/ci_pc?workId=25641', cover: '', coverFallback: '', favorites: 276787 },
    { id: '25814', title: 'ぼっち・ざ・ろっく！', url: 'https://animestore.docomo.ne.jp/animestore/ci_pc?workId=25814', cover: '', coverFallback: '', favorites: 224380 },
  ];

  const FORTUNE_ORDER = ['大吉', '中吉', '小吉', '吉', '末吉', '凶'];
  const FORTUNE_WEIGHTS = {
    '大吉': 3,
    '中吉': 12,
    '小吉': 15,
    '吉': 40,
    '末吉': 20,
    '凶': 10,
  };

  const FORTUNE_META = {
    '大吉': {
      key: 'daikichi',
      numbers: [1, 7, 8, 18, 28, 33, 77, 88, 99],
      tieMessage: '満ちたる良縁を境内に結びました。佳き一日となりますように。',
      tieCta: '境内に結ぶ',
    },
    '中吉': {
      key: 'chukichi',
      numbers: [3, 5, 11, 15, 21, 35, 55, 68, 72],
      tieMessage: '穏やかなご縁を境内に結びました。良き風が吹きますように。',
      tieCta: '境内に結ぶ',
    },
    '小吉': {
      key: 'shokichi',
      numbers: [6, 12, 16, 24, 31, 46, 52, 63, 81],
      tieMessage: 'ささやかな願いを境内に結びました。実りある一日となりますように。',
      tieCta: '境内に結ぶ',
    },
    '吉': {
      key: 'kichi',
      numbers: [2, 10, 14, 22, 27, 36, 48, 59, 64, 75, 84],
      tieMessage: '清らかなご縁を境内に結びました。平穏な一日となりますように。',
      tieCta: '境内に結ぶ',
    },
    '末吉': {
      key: 'suekichi',
      numbers: [9, 17, 29, 38, 41, 53, 67, 79, 91],
      tieMessage: 'これからの実りを境内に結びました。次第に運が開けますように。',
      tieCta: '境内に結ぶ',
    },
    '凶': {
      key: 'kyou',
      numbers: [4, 13, 19, 42, 44, 49, 66, 94],
      tieMessage: '厄を境内に納めました。清らかな心でもう一度どうぞ。',
      tieCta: '結んで厄払い',
    },
  };

  const LUCKY_COLORS = [
    { name: '赤', hex: '#c83e3e' },
    { name: '青', hex: '#2f6ea8' },
    { name: '黄色', hex: '#e0b83c' },
    { name: '緑', hex: '#3f8c5c' },
    { name: 'オレンジ', hex: '#de7d33' },
    { name: 'ピンク', hex: '#df7fa2' },
    { name: '紫', hex: '#7d5ba6' },
    { name: '水色', hex: '#5fa9d6' },
    { name: '白', hex: '#f7f5f0' },
    { name: '黒', hex: '#262626' },
    { name: 'グレー', hex: '#8a8e94' },
    { name: '茶色', hex: '#8c5e3c' },
    { name: 'ベージュ', hex: '#d6c3a5' },
    { name: 'ネイビー', hex: '#253a5e' },
    { name: 'ミントグリーン', hex: '#6bb89e' },
    { name: 'ゴールド', hex: '#c8a245' },
  ];

  const OMIKUJI_CATEGORIES = [
    '願い事',
    '健康',
    '恋愛',
    '待ち人',
    '失せ物',
    '旅行',
    '仕事',
    '学問',
    '勝負事',
    '金運',
  ];

  const DEFAULT_FORTUNE_DATA = {
    results: FORTUNE_ORDER,
    fallbackComment: '静かな心で一歩を踏み出せば、道は自然と開けます。',
    commentsByResult: {},
    luckyItems: ['紙のしおり', 'お守り', 'ヘアピン'],
  };

  const scriptBaseUrl = (() => {
    const current = document.currentScript;
    if (current && current.src) return new URL('.', current.src);
    return new URL('./js/', window.location.href);
  })();

  const reduceMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  const isReducedMotion = () => (
    document.documentElement.getAttribute('data-reduced-effects') === 'true'
    || Boolean(reduceMotionQuery && reduceMotionQuery.matches)
  );

  let fortuneDataPromise = null;
  const loadFortuneData = () => {
    if (globalThis[FORTUNE_DATA_KEY]) {
      return Promise.resolve(globalThis[FORTUNE_DATA_KEY]);
    }
    if (fortuneDataPromise) return fortuneDataPromise;

    fortuneDataPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('fortune-data.js', scriptBaseUrl).toString();
      script.async = true;
      script.onload = () => resolve(globalThis[FORTUNE_DATA_KEY]);
      script.onerror = () => reject(new Error('fortune-data.js load failed'));
      document.head.appendChild(script);
    });
    return fortuneDataPromise;
  };

  /* =========================================================
     おすすめアニメ取得（dアニメストア 見放題ランキングデータ）
     ========================================================= */
  let danimeDataPromise = null;
  const recentAnimeTitles = [];

  const getLoadedDanimeWorks = () => {
    const payload = globalThis[DANIME_DATA_KEY];
    if (payload && Array.isArray(payload.works) && payload.works.length) {
      return payload.works;
    }
    return null;
  };

  const loadAnimePool = () => {
    const existing = getLoadedDanimeWorks();
    if (existing) return Promise.resolve(existing);
    if (danimeDataPromise) return danimeDataPromise;

    danimeDataPromise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = new URL('../data/danime-works.js', scriptBaseUrl).toString();
      script.async = true;
      script.onload = () => resolve(getLoadedDanimeWorks() || FALLBACK_ANIME_LIST);
      script.onerror = () => resolve(FALLBACK_ANIME_LIST);
      document.head.appendChild(script);
    });
    return danimeDataPromise;
  };

  const pickRecommendedAnime = (pool) => {
    const list = Array.isArray(pool) && pool.length ? pool : FALLBACK_ANIME_LIST;
    const candidates = list.filter((item) => !recentAnimeTitles.includes(item.title));
    const picked = pickRandom(candidates.length ? candidates : list) || FALLBACK_ANIME_LIST[0];
    recentAnimeTitles.push(picked.title);
    if (recentAnimeTitles.length > 24) recentAnimeTitles.shift();
    return picked;
  };

  const formatFavoriteCount = (count) => {
    const n = Number(count) || 0;
    if (n >= 10000) {
      return `${(n / 10000).toFixed(1).replace(/\.0$/, '')}万`;
    }
    if (n > 0) {
      return n.toLocaleString('ja-JP');
    }
    return '';
  };

  const pickRandom = (items) => {
    if (!Array.isArray(items) || items.length === 0) return undefined;
    return items[Math.floor(Math.random() * items.length)];
  };

  const pickWeightedRandom = (items, weights) => {
    if (!Array.isArray(items) || items.length === 0) return undefined;
    if (!Array.isArray(weights) || weights.length !== items.length) {
      return pickRandom(items);
    }
    const total = weights.reduce((sum, w) => sum + w, 0);
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i += 1) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  };

  const toKanjiNumber = (num) => {
    const digits = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    const n = Math.max(1, Math.min(99, Math.floor(num)));
    if (n < 10) return digits[n];
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    return `${tens === 1 ? '' : digits[tens]}十${digits[ones]}`;
  };

  const formatJapaneseDate = () => {
    const now = new Date();
    try {
      const parts = new Intl.DateTimeFormat('ja-JP-u-ca-japanese', {
        era: 'long',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
      }).formatToParts(now);
      const era = parts.find((p) => p.type === 'era')?.value || '';
      const year = Number(parts.find((p) => p.type === 'year')?.value || 1);
      const month = Number(parts.find((p) => p.type === 'month')?.value || (now.getMonth() + 1));
      const day = Number(parts.find((p) => p.type === 'day')?.value || now.getDate());
      const yearStr = year === 1 ? '元' : toKanjiNumber(year);
      if (era) {
        return `${era}${yearStr}年 ${toKanjiNumber(month)}月${toKanjiNumber(day)}日`;
      }
    } catch (_) {
      // fallback
    }
    return `${now.getFullYear()}年 ${now.getMonth() + 1}月${now.getDate()}日`;
  };

  /* =========================================================
     和風サウンドシンセサイザー（Web Audio API）
     ========================================================= */
  class ShrineSoundEngine {
    constructor() {
      this.ctx = null;
      this.noiseBuffer = null;
      this.enabled = this.loadPreference();
    }

    loadPreference() {
      try {
        const saved = localStorage.getItem(SOUND_STORAGE_KEY);
        if (saved === 'off') return false;
        if (saved === 'on') return true;
      } catch (_) {
        // ignore
      }
      return true;
    }

    setEnabled(value) {
      this.enabled = Boolean(value);
      try {
        localStorage.setItem(SOUND_STORAGE_KEY, this.enabled ? 'on' : 'off');
      } catch (_) {
        // ignore
      }
    }

    ensureContext() {
      if (!this.enabled) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer && this.ctx) {
        const length = Math.floor(this.ctx.sampleRate * 0.4);
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }
      return this.ctx;
    }

    playShake(intensity = 1) {
      try {
        const ctx = this.ensureContext();
        if (!ctx || !this.noiseBuffer) return;
        const now = ctx.currentTime;
        const clamped = Math.max(0.5, Math.min(1.4, intensity));

        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1600 + Math.random() * 700, now);
        filter.Q.setValueAtTime(3.2, now);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.08 * clamped, now + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.11);

        const osc = ctx.createOscillator();
        const woodGain = ctx.createGain();
        osc.type = 'triangle';
        const baseFreq = 700 + Math.random() * 360;
        osc.frequency.setValueAtTime(baseFreq, now + 0.01);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.055);
        woodGain.gain.setValueAtTime(0.0001, now + 0.01);
        woodGain.gain.linearRampToValueAtTime(0.045 * clamped, now + 0.015);
        woodGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
        osc.connect(woodGain);
        woodGain.connect(ctx.destination);
        osc.start(now + 0.01);
        osc.stop(now + 0.07);
      } catch (_) {
        // ignore
      }
    }

    playStickTumble() {
      try {
        const ctx = this.ensureContext();
        if (!ctx || !this.noiseBuffer) return;
        const now = ctx.currentTime;

        [0, 0.068].forEach((offset, idx) => {
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer;

          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(1150 + idx * 240, now + offset);
          filter.Q.setValueAtTime(2.6, now + offset);

          const gain = ctx.createGain();
          const peak = idx === 0 ? 0.036 : 0.026;
          gain.gain.setValueAtTime(0.0001, now + offset);
          gain.gain.linearRampToValueAtTime(peak, now + offset + 0.018);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.09);

          src.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          src.start(now + offset);
          src.stop(now + offset + 0.1);
        });
      } catch (_) {
        // ignore
      }
    }

    playTubeSetDown() {
      try {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(138, now);
        osc.frequency.exponentialRampToValueAtTime(62, now + 0.085);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.055, now + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.105);
      } catch (_) {
        // ignore
      }
    }

    playStickEmerge() {
      try {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const now = ctx.currentTime;

        [1080, 1620].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          const t = now + idx * 0.04;
          osc.frequency.setValueAtTime(freq, t);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.92, t + 0.18);
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.linearRampToValueAtTime(0.065 / (idx * 0.55 + 1), t + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.24);
        });
      } catch (_) {
        // ignore
      }
    }

    playPaperUnfold() {
      try {
        const ctx = this.ensureContext();
        if (!ctx || !this.noiseBuffer) return;
        const now = ctx.currentTime;

        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(2200, now);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.048, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.26);
      } catch (_) {
        // ignore
      }
    }

    playResultChime(result) {
      try {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const now = ctx.currentTime;

        const playTone = (freq, startOffset, duration, vol = 0.056, type = 'sine') => {
          const osc = ctx.createOscillator();
          const overtone = ctx.createOscillator();
          const gain = ctx.createGain();
          const overtoneGain = ctx.createGain();

          osc.type = type;
          osc.frequency.setValueAtTime(freq, now + startOffset);
          overtone.type = 'sine';
          overtone.frequency.setValueAtTime(freq * 2.0, now + startOffset);

          gain.gain.setValueAtTime(0.0001, now + startOffset);
          gain.gain.linearRampToValueAtTime(vol, now + startOffset + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

          overtoneGain.gain.setValueAtTime(0.0001, now + startOffset);
          overtoneGain.gain.linearRampToValueAtTime(vol * 0.24, now + startOffset + 0.012);
          overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration * 0.55);

          osc.connect(gain);
          overtone.connect(overtoneGain);
          gain.connect(ctx.destination);
          overtoneGain.connect(ctx.destination);

          osc.start(now + startOffset);
          osc.stop(now + startOffset + duration + 0.05);
          overtone.start(now + startOffset);
          overtone.stop(now + startOffset + duration + 0.05);
        };

        if (result === '大吉') {
          [587.33, 659.25, 880.0, 987.77, 1174.66, 1760.0].forEach((f, idx) => {
            playTone(f, idx * 0.082, 1.45 - idx * 0.08, 0.052);
          });
        } else if (result === '中吉') {
          [587.33, 783.99, 880.0, 1174.66].forEach((f, idx) => {
            playTone(f, idx * 0.09, 1.1, 0.048);
          });
        } else if (result === '凶') {
          playTone(174.61, 0, 1.65, 0.066, 'triangle');
          playTone(185.0, 0.025, 1.35, 0.03, 'sine');
          playTone(261.63, 0.16, 1.2, 0.026, 'sine');
        } else if (result === '末吉') {
          playTone(523.25, 0, 0.95, 0.044);
          playTone(659.25, 0.12, 1.05, 0.044);
        } else {
          playTone(587.33, 0, 0.92, 0.046);
          playTone(880.0, 0.1, 1.02, 0.046);
          playTone(1174.66, 0.2, 1.12, 0.04);
        }
      } catch (_) {
        // ignore
      }
    }

    playWindChime() {
      try {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        [1318.5, 1760.0, 2093.0].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const t = now + idx * 0.11;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.0001, t);
          gain.gain.linearRampToValueAtTime(0.042, t + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 1.25);
        });
      } catch (_) {
        // ignore
      }
    }
  }

  /* =========================================================
     Canvas 2D パーティクル（アンビエント光塵・金箔・花びら・墨滲み）
     ========================================================= */
  class FortuneParticles {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.particles = [];
      this.blots = [];
      this.rafId = 0;
      this.lastTime = 0;
      this.width = 0;
      this.height = 0;
      this.inView = false;
      this.ambientTimer = 0;
      this.resize();
    }

    resize() {
      if (!this.canvas || !this.ctx) return;
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(1, rect.width);
      this.height = Math.max(1, rect.height);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    setInView(visible) {
      this.inView = Boolean(visible);
      if (this.inView && !isReducedMotion()) {
        if (!this.ambientTimer) {
          this.ambientTimer = window.setInterval(() => {
            if (!this.inView || document.hidden || isReducedMotion()) return;
            if (this.particles.length < 10) this.spawnAmbientDust();
          }, 1900);
        }
      } else if (this.ambientTimer) {
        window.clearInterval(this.ambientTimer);
        this.ambientTimer = 0;
      }
    }

    clearEffects() {
      this.particles = [];
      this.blots = [];
      if (this.ctx) this.ctx.clearRect(0, 0, this.width, this.height);
    }

    spawnAmbientDust() {
      if (!this.canvas || !this.ctx || isReducedMotion()) return;
      if (this.width < 10) this.resize();
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const isPetal = Math.random() < 0.25;
      this.particles.push({
        kind: isPetal ? 'petal' : 'diamond',
        x: Math.random() * this.width,
        y: -8,
        vx: -8 + Math.random() * 20,
        vy: 14 + Math.random() * 14,
        gravity: 0,
        drag: 1,
        size: isPetal ? 3.5 + Math.random() * 2.5 : 1.8 + Math.random() * 1.8,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.2,
        flip: Math.random() * Math.PI * 2,
        vflip: 1.4,
        swayPhase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 6.5 + Math.random() * 3,
        color: isPetal
          ? (isDark ? '#d699a2' : '#dfaeb6')
          : '#c4a35a',
        alpha: isDark ? 0.34 : 0.28,
      });
      this.startLoop();
    }

    spawnInkBleed() {
      if (!this.canvas || !this.ctx || isReducedMotion()) return;
      this.resize();
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const color = isDark ? 'rgba(110, 102, 96, 0.28)' : 'rgba(28, 28, 28, 0.14)';
      [
        { x: this.width * 0.18, y: this.height * 0.16, maxR: 72 },
        { x: this.width * 0.84, y: this.height * 0.2, maxR: 64 },
        { x: this.width * 0.5, y: this.height * 0.22, maxR: 96 },
      ].forEach((s, idx) => {
        this.blots.push({
          x: s.x,
          y: s.y,
          maxR: s.maxR,
          delay: idx * 0.08,
          life: 0,
          maxLife: 1.65,
          color,
        });
      });
      this.startLoop();
    }

    spawnBurst(result) {
      if (!this.canvas || !this.ctx || isReducedMotion()) return;
      this.resize();

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const cx = this.width * 0.5;
      const cy = Math.min(this.height * 0.28, 185);

      if (result === '大吉') {
        const goldPalette = isDark
          ? ['#f7e39c', '#d8b454', '#c4a35a', '#fff0be']
          : ['#c4a35a', '#dfb856', '#a88332', '#eed48a'];
        const petalPalette = isDark
          ? ['#eab3bb', '#f4d4d9', '#c25555']
          : ['#df8892', '#f0cbd0', '#a83232'];

        for (let i = 0; i < 60; i += 1) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 38 + Math.random() * 175;
          const isPetal = i % 3 === 0;
          this.particles.push({
            kind: isPetal ? 'petal' : 'foil',
            x: cx + (Math.random() - 0.5) * 100,
            y: cy + (Math.random() - 0.5) * 45,
            vx: Math.cos(angle) * speed * 0.9,
            vy: Math.sin(angle) * speed * 0.72 - 62,
            gravity: isPetal ? 32 : 48,
            drag: 0.985,
            size: isPetal ? 5 + Math.random() * 4.5 : 3.5 + Math.random() * 4.8,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 4.5,
            flip: Math.random() * Math.PI * 2,
            vflip: 3 + Math.random() * 4,
            swayPhase: Math.random() * Math.PI * 2,
            life: 0,
            maxLife: 2.5 + Math.random() * 1.8,
            color: pickRandom(isPetal ? petalPalette : goldPalette),
            alpha: 0.94,
          });
        }
        for (let i = 0; i < 32; i += 1) {
          const isPetal = i % 3 === 0;
          this.particles.push({
            kind: isPetal ? 'petal' : 'foil',
            x: Math.random() * this.width,
            y: -12 - Math.random() * 150,
            vx: (Math.random() - 0.5) * 32,
            vy: 26 + Math.random() * 44,
            gravity: 9,
            drag: 0.996,
            size: isPetal ? 4.5 + Math.random() * 4 : 3 + Math.random() * 4.2,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 3,
            flip: Math.random() * Math.PI * 2,
            vflip: 2.5 + Math.random() * 3.5,
            swayPhase: Math.random() * Math.PI * 2,
            life: 0,
            maxLife: 3.4 + Math.random() * 1.6,
            color: pickRandom(isPetal ? petalPalette : goldPalette),
            alpha: 0.88,
          });
        }
      } else if (result === '中吉') {
        const colors = isDark
          ? ['#dfc172', '#c25555', '#e6e2db']
          : ['#c4a35a', '#a83232', '#df9ba4'];
        for (let i = 0; i < 34; i += 1) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 28 + Math.random() * 120;
          this.particles.push({
            kind: i % 3 === 0 ? 'petal' : 'foil',
            x: cx + (Math.random() - 0.5) * 75,
            y: cy + (Math.random() - 0.5) * 35,
            vx: Math.cos(angle) * speed * 0.85,
            vy: Math.sin(angle) * speed * 0.65 - 45,
            gravity: 38,
            drag: 0.985,
            size: 3 + Math.random() * 4,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 3.5,
            flip: Math.random() * Math.PI * 2,
            vflip: 2.4 + Math.random() * 3,
            swayPhase: Math.random() * Math.PI * 2,
            life: 0,
            maxLife: 2.1 + Math.random() * 1.2,
            color: pickRandom(colors),
            alpha: 0.85,
          });
        }
      } else if (result === '凶') {
        this.spawnInkBleed();
        const inkColors = isDark
          ? ['#766f68', '#968d85', '#c25555', '#423e3a']
          : ['#1c1c1c', '#4a4540', '#8f2929', '#6e6862'];
        for (let i = 0; i < 36; i += 1) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 38 + Math.random() * 140;
          this.particles.push({
            kind: 'ink',
            x: cx + (Math.random() - 0.5) * 70,
            y: cy + (Math.random() - 0.5) * 35,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed * 0.7 - 15,
            gravity: 98,
            drag: 0.96,
            size: 2 + Math.random() * 4.8,
            rot: 0,
            vrot: 0,
            flip: 0,
            vflip: 0,
            swayPhase: 0,
            life: 0,
            maxLife: 1.5 + Math.random() * 0.95,
            color: pickRandom(inkColors),
            alpha: 0.78,
          });
        }
      } else {
        const colors = result === '末吉'
          ? (isDark ? ['#8aabb8', '#a8956a', '#c9c4bc'] : ['#3d6a8a', '#8c8780', '#c4a35a'])
          : (isDark ? ['#c25555', '#c4a35a', '#e6e2db'] : ['#a83232', '#c4a35a', '#3d6a8a']);
        for (let i = 0; i < 24; i += 1) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 24 + Math.random() * 88;
          this.particles.push({
            kind: 'diamond',
            x: cx + (Math.random() - 0.5) * 85,
            y: cy + (Math.random() - 0.5) * 35,
            vx: Math.cos(angle) * speed * 0.78,
            vy: Math.sin(angle) * speed * 0.55 - 36,
            gravity: 24,
            drag: 0.985,
            size: 2.5 + Math.random() * 3.8,
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 2.5,
            flip: 0,
            vflip: 0,
            swayPhase: Math.random() * Math.PI * 2,
            life: 0,
            maxLife: 1.8 + Math.random() * 1.0,
            color: pickRandom(colors),
            alpha: 0.75,
          });
        }
      }

      this.startLoop();
    }

    spawnShakeSparks(count = 6) {
      if (!this.canvas || !this.ctx || isReducedMotion()) return;
      this.resize();
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const cx = this.width * 0.5;
      const cy = this.height * 0.44;
      const colors = isDark ? ['#e5c570', '#c25555'] : ['#c4a35a', '#a83232'];

      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 34 + Math.random() * 75;
        this.particles.push({
          kind: 'diamond',
          x: cx + (Math.random() - 0.5) * 44,
          y: cy + (Math.random() - 0.5) * 44,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 22,
          gravity: 18,
          drag: 0.95,
          size: 2.2 + Math.random() * 2.8,
          rot: Math.random() * Math.PI,
          vrot: 2.5,
          flip: 0,
          vflip: 0,
          swayPhase: 0,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.4,
          color: pickRandom(colors),
          alpha: 0.82,
        });
      }
      this.startLoop();
    }

    startLoop() {
      if (this.rafId) return;
      this.lastTime = performance.now();
      const step = (now) => {
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.updateAndDraw(dt);
        if (this.particles.length > 0 || this.blots.length > 0) {
          this.rafId = requestAnimationFrame(step);
        } else {
          this.rafId = 0;
        }
      };
      this.rafId = requestAnimationFrame(step);
    }

    updateAndDraw(dt) {
      if (!this.ctx) return;
      this.ctx.clearRect(0, 0, this.width, this.height);

      for (let i = this.blots.length - 1; i >= 0; i -= 1) {
        const b = this.blots[i];
        b.life += dt;
        const active = b.life - b.delay;
        if (active < 0) continue;
        if (active >= b.maxLife) {
          this.blots.splice(i, 1);
          continue;
        }
        const t = active / b.maxLife;
        const eased = 1 - Math.pow(1 - t, 3);
        const radius = b.maxR * eased;
        const alpha = t < 0.25 ? t / 0.25 : 1 - (t - 0.25) / 0.75;
        const grad = this.ctx.createRadialGradient(b.x, b.y, radius * 0.15, b.x, b.y, Math.max(1, radius));
        grad.addColorStop(0, b.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        this.ctx.save();
        this.ctx.globalAlpha = Math.max(0, alpha);
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();
      }

      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife || p.y > this.height + 30) {
          this.particles.splice(i, 1);
          continue;
        }

        const dragFactor = Math.pow(p.drag, dt * 60);
        p.vx *= dragFactor;
        p.vy = p.vy * dragFactor + p.gravity * dt;

        if (p.kind === 'foil' || p.kind === 'petal') {
          p.swayPhase += dt * 3.0;
          p.x += (p.vx + Math.sin(p.swayPhase) * 16) * dt;
        } else {
          p.x += p.vx * dt;
        }
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        p.flip += p.vflip * dt;

        const progress = p.life / p.maxLife;
        const fadeOut = progress > 0.65 ? (1 - progress) / 0.35 : 1;
        const fadeIn = progress < 0.08 ? progress / 0.08 : 1;
        const alpha = Math.max(0, Math.min(1, p.alpha * fadeOut * fadeIn));

        this.ctx.save();
        this.ctx.globalAlpha = alpha;
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot);
        this.ctx.fillStyle = p.color;

        if (p.kind === 'foil') {
          const sx = Math.cos(p.flip);
          this.ctx.scale(Math.abs(sx) < 0.15 ? 0.15 : sx, 1);
          this.ctx.fillRect(-p.size * 0.6, -p.size * 0.45, p.size * 1.2, p.size * 0.9);
        } else if (p.kind === 'petal') {
          const sx = Math.cos(p.flip);
          this.ctx.scale(Math.abs(sx) < 0.25 ? 0.25 : sx, 1);
          this.ctx.beginPath();
          this.ctx.moveTo(0, -p.size);
          this.ctx.quadraticCurveTo(p.size * 0.85, -p.size * 0.2, 0, p.size);
          this.ctx.quadraticCurveTo(-p.size * 0.85, -p.size * 0.2, 0, -p.size);
          this.ctx.fill();
        } else if (p.kind === 'ink') {
          this.ctx.beginPath();
          this.ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
          this.ctx.fill();
        } else {
          this.ctx.beginPath();
          this.ctx.moveTo(0, -p.size);
          this.ctx.lineTo(p.size * 0.72, 0);
          this.ctx.lineTo(0, p.size);
          this.ctx.lineTo(-p.size * 0.72, 0);
          this.ctx.closePath();
          this.ctx.fill();
        }
        this.ctx.restore();
      }
    }
  }

  /* =========================================================
     メイン初期化
     ========================================================= */
  const initShrineFortune = () => {
    const sanctuary = document.getElementById('fortune-sanctuary');
    if (!sanctuary) return;

    const soundBtn = document.getElementById('fortune-sound-toggle');
    const canvas = document.getElementById('fortune-canvas');
    const tubeTrigger = document.getElementById('fortune-tube-trigger');
    const tubeDragEl = document.getElementById('fortune-tube-drag');
    const tubeBodyEl = sanctuary.querySelector('.fortune-tube-body');
    const tubeShadowEl = sanctuary.querySelector('.fortune-tube-shadow');
    const tubeTasselEl = sanctuary.querySelector('.fortune-tube-tassel');
    const stickGroupEl = document.getElementById('fortune-stick-group');
    const stickTextEl = document.getElementById('fortune-stick-text');
    const drawBtn = document.getElementById('fortune-btn');
    const chargeBar = document.getElementById('fortune-charge-fill');
    const stageHintEl = document.getElementById('fortune-hint');

    const paperStageEl = document.getElementById('fortune-paper-stage');
    const paperEl = document.getElementById('fortune-paper');
    const numberEl = document.getElementById('fortune-number');
    const dateEl = document.getElementById('fortune-date');
    const rankEl = document.getElementById('fortune-rank');
    const messageEl = document.getElementById('fortune-message');
    const itemsGridEl = document.getElementById('fortune-items-grid');
    const luckyItemEl = document.getElementById('fortune-lucky-item');
    const luckyColorSwatchEl = document.getElementById('fortune-lucky-color-swatch');
    const luckyColorNameEl = document.getElementById('fortune-lucky-color-name');

    const animeCardEl = document.getElementById('fortune-anime');
    const animePosterFrameEl = document.getElementById('fortune-anime-poster-frame');
    const animeCoverEl = document.getElementById('fortune-anime-cover');
    const animeTitleEl = document.getElementById('fortune-anime-title');
    const animeMetaEl = document.getElementById('fortune-anime-meta');

    if (animeCoverEl && animePosterFrameEl) {
      animeCoverEl.addEventListener('error', () => {
        const fallback = animeCoverEl.dataset.fallbackSrc || '';
        if (fallback && animeCoverEl.src !== fallback) {
          animeCoverEl.dataset.fallbackSrc = '';
          animeCoverEl.src = fallback;
          return;
        }
        animePosterFrameEl.hidden = true;
      });
    }

    const tieBtn = document.getElementById('fortune-tie-btn');
    const retryBtn = document.getElementById('fortune-retry-btn');

    const tiedMessageEl = document.getElementById('fortune-tied-message');
    const tiedLabelEl = document.getElementById('fortune-tied-slip-label');
    const tiedRetryBtn = document.getElementById('fortune-tied-retry-btn');

    const sound = new ShrineSoundEngine();
    const particles = new FortuneParticles(canvas);

    let state = 'idle'; // idle | shaking | inverting | stick | returning | revealed | tied
    let drawEpoch = 0;
    let currentDraw = null;
    let activeTimers = [];

    let activePointerId = null;
    let isPointerActive = false;
    let pointerFromTube = false;
    let pointerStartAt = 0;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let isDraggingShake = false;
    let shakeEnergy = 0;
    let lastShakeSoundAt = 0;
    let holdTimerId = 0;
    let tubeAnimRaf = 0;
    let dragTargetX = 0;
    let dragTargetY = 0;
    let dragTargetRot = 0;

    const clamp01 = (v) => (v < 0 ? 0 : (v > 1 ? 1 : v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const smoothstep = (t) => t * t * (3 - 2 * t);
    const smootherstep = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
    const easeInCubic = (t) => t * t * t;
    const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    const tubePose = {
      x: 0,
      y: 0,
      rot: 0,
      stickY: 82,
      stickOpacity: 0,
      stickInverted: false,
      tasselTheta: 0,
      tasselOmega: 0,
      prevAnchorX: 192,
      prevAnchorY: 110,
      prevAnchorVx: 0,
      prevAnchorVy: 0,
      hasPrevAnchor: false,
    };

    const stopTubeAnim = () => {
      if (tubeAnimRaf) {
        cancelAnimationFrame(tubeAnimRaf);
        tubeAnimRaf = 0;
      }
    };

    const stepTasselPhysics = (dt) => {
      const clampedDt = Math.max(0.004, Math.min(0.032, dt));
      const rad = (tubePose.rot * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const relX = 192 - 130;
      const relY = 110 - 160;
      const anchorX = 130 + tubePose.x + relX * cos - relY * sin;
      const anchorY = 160 + tubePose.y + relX * sin + relY * cos;

      let aax = 0;
      let aay = 0;
      if (tubePose.hasPrevAnchor) {
        const avx = (anchorX - tubePose.prevAnchorX) / clampedDt;
        const avy = (anchorY - tubePose.prevAnchorY) / clampedDt;
        aax = Math.max(-3200, Math.min(3200, (avx - tubePose.prevAnchorVx) / clampedDt));
        aay = Math.max(-3200, Math.min(3200, (avy - tubePose.prevAnchorVy) / clampedDt));
        tubePose.prevAnchorVx = lerp(tubePose.prevAnchorVx, avx, 0.45);
        tubePose.prevAnchorVy = lerp(tubePose.prevAnchorVy, avy, 0.45);
      } else {
        tubePose.prevAnchorVx = 0;
        tubePose.prevAnchorVy = 0;
        tubePose.hasPrevAnchor = true;
      }
      tubePose.prevAnchorX = anchorX;
      tubePose.prevAnchorY = anchorY;

      const invFactor = Math.pow(Math.sin(rad / 2), 2);
      const wEq = 13 * invFactor;
      const effStiffness = 78 * Math.max(0.55, Math.min(1.4, 1 - aay * 0.0002));
      const damping = 6.2;
      const kick = Math.max(-920, Math.min(920, aax * 0.24));

      const alpha = effStiffness * (wEq - tubePose.tasselTheta) - damping * tubePose.tasselOmega + kick;
      tubePose.tasselOmega += alpha * clampedDt;
      tubePose.tasselTheta += tubePose.tasselOmega * clampedDt;

      const diff = tubePose.tasselTheta - wEq;
      if (diff > 38) {
        tubePose.tasselTheta = wEq + 38;
        if (tubePose.tasselOmega > 0) tubePose.tasselOmega *= -0.2;
      } else if (diff < -38) {
        tubePose.tasselTheta = wEq - 38;
        if (tubePose.tasselOmega < 0) tubePose.tasselOmega *= -0.2;
      }
    };

    const renderTubePose = () => {
      const { x, y, rot, stickY, stickOpacity, stickInverted, tasselTheta } = tubePose;
      if (tubeBodyEl) {
        tubeBodyEl.setAttribute(
          'transform',
          `translate(${x.toFixed(2)}, ${y.toFixed(2)}) rotate(${rot.toFixed(2)}, 130, 160)`,
        );
      }
      if (tubeTasselEl) {
        const localTassel = tasselTheta - rot;
        tubeTasselEl.setAttribute('transform', `rotate(${localTassel.toFixed(2)}, 192, 110)`);
      }
      if (tubeShadowEl) {
        const lift = Math.max(0, -y);
        const scaleX = Math.max(0.6, Math.min(1.04, 1 - lift * 0.0065));
        const scaleY = Math.max(0.58, Math.min(1.04, 1 - lift * 0.007));
        const sx = x * 0.42;
        const opacity = Math.max(0.36, Math.min(1, 1 - lift * 0.009));
        tubeShadowEl.setAttribute(
          'transform',
          `translate(${(130 + sx).toFixed(2)}, 256) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)}) translate(-130, -256)`,
        );
        tubeShadowEl.style.opacity = opacity.toFixed(3);
      }
      if (stickGroupEl) {
        stickGroupEl.setAttribute('transform', `translate(0, ${stickY.toFixed(2)})`);
        stickGroupEl.style.opacity = stickOpacity.toFixed(3);
      }
      if (stickTextEl) {
        if (stickInverted) {
          stickTextEl.setAttribute('transform', 'rotate(180, 130, 54)');
        } else {
          stickTextEl.removeAttribute('transform');
        }
      }
    };

    const resetTubePoseToRest = () => {
      stopTubeAnim();
      tubePose.x = 0;
      tubePose.y = 0;
      tubePose.rot = 0;
      tubePose.stickY = 82;
      tubePose.stickOpacity = 0;
      tubePose.stickInverted = false;
      tubePose.tasselTheta = 0;
      tubePose.tasselOmega = 0;
      tubePose.hasPrevAnchor = false;
      sanctuary.classList.remove('is-tube-animating');
      if (tubeDragEl) tubeDragEl.style.transform = '';
      if (tubeBodyEl) tubeBodyEl.removeAttribute('transform');
      if (tubeTasselEl) tubeTasselEl.removeAttribute('transform');
      if (tubeShadowEl) {
        tubeShadowEl.removeAttribute('transform');
        tubeShadowEl.style.opacity = '';
      }
      if (stickGroupEl) {
        stickGroupEl.setAttribute('transform', 'translate(0, 82)');
        stickGroupEl.style.opacity = '0';
      }
      if (stickTextEl) stickTextEl.removeAttribute('transform');
    };

    const startSpringReturnToRest = () => {
      stopTubeAnim();
      sanctuary.classList.add('is-tube-animating');
      let lastFrame = performance.now();
      let vx = 0;
      let vy = 0;
      let vrot = 0;

      const tick = (now) => {
        const dt = Math.max(0.004, Math.min(0.032, (now - lastFrame) / 1000));
        lastFrame = now;

        const k = 150;
        const d = 16;
        vx += (-k * tubePose.x - d * vx) * dt;
        vy += (-k * tubePose.y - d * vy) * dt;
        vrot += (-k * tubePose.rot - d * vrot) * dt;
        tubePose.x += vx * dt;
        tubePose.y += vy * dt;
        tubePose.rot += vrot * dt;

        stepTasselPhysics(dt);
        renderTubePose();

        const settled = Math.abs(tubePose.x) < 0.25
          && Math.abs(tubePose.y) < 0.25
          && Math.abs(tubePose.rot) < 0.25
          && Math.abs(vx) < 1
          && Math.abs(vy) < 1
          && Math.abs(tubePose.tasselTheta) < 0.6
          && Math.abs(tubePose.tasselOmega) < 3;

        if (settled) {
          resetTubePoseToRest();
          return;
        }
        tubeAnimRaf = requestAnimationFrame(tick);
      };
      tubeAnimRaf = requestAnimationFrame(tick);
    };

    const clearTimers = () => {
      activeTimers.forEach((id) => window.clearTimeout(id));
      activeTimers = [];
    };

    const schedule = (fn, delay) => {
      const epoch = drawEpoch;
      const id = window.setTimeout(() => {
        if (epoch !== drawEpoch) return;
        fn();
      }, delay);
      activeTimers.push(id);
      return id;
    };

    const setState = (nextState) => {
      state = nextState;
      sanctuary.setAttribute('data-state', nextState);
    };

    const updateSoundUI = () => {
      if (!soundBtn) return;
      soundBtn.setAttribute('aria-pressed', String(sound.enabled));
      soundBtn.setAttribute('aria-label', sound.enabled ? '効果音をオフにする' : '効果音をオンにする');
      const label = soundBtn.querySelector('.fortune-sound-toggle__label');
      if (label) label.textContent = sound.enabled ? '音 入' : '音 切';
    };

    const buildFortuneDraw = (fortuneData, animePool) => {
      const data = fortuneData || DEFAULT_FORTUNE_DATA;
      const results = Array.isArray(data.results) && data.results.length
        ? data.results
        : FORTUNE_ORDER;
      const weights = results.map((r) => FORTUNE_WEIGHTS[r] || 10);
      const result = pickWeightedRandom(results, weights) || '吉';

      const meta = FORTUNE_META[result] || FORTUNE_META['吉'];
      const byCategory = (data.commentsByResult && data.commentsByResult[result]) || {};

      const messageList = byCategory['メッセージ'] || [];
      const mainMessage = pickRandom(messageList)
        || data.fallbackComment
        || DEFAULT_FORTUNE_DATA.fallbackComment;

      const items = OMIKUJI_CATEGORIES
        .filter((cat) => Array.isArray(byCategory[cat]) && byCategory[cat].length)
        .map((cat) => ({
          category: cat,
          text: pickRandom(byCategory[cat]) || '',
        }));

      const number = pickRandom(meta.numbers) || (Math.floor(Math.random() * 99) + 1);
      const luckyItem = pickRandom(data.luckyItems) || '紙のしおり';
      const luckyColor = pickRandom(LUCKY_COLORS) || LUCKY_COLORS[0];
      const recommendedAnime = pickRecommendedAnime(animePool);

      return {
        result,
        meta,
        numberLabel: `第${toKanjiNumber(number)}番`,
        dateLabel: formatJapaneseDate(),
        mainMessage,
        items,
        luckyItem,
        luckyColor,
        recommendedAnime,
      };
    };

    const createFortuneCell = ({ category, text }, index) => {
      const cell = document.createElement('div');
      cell.className = 'fortune-cell';
      cell.style.setProperty('--cell-index', String(index));

      const dt = document.createElement('div');
      dt.className = 'fortune-cell__label';
      dt.textContent = category;

      const dd = document.createElement('p');
      dd.className = 'fortune-cell__text';
      dd.textContent = text;

      cell.append(dt, dd);
      return cell;
    };

    const resetTilt = () => {
      if (!paperStageEl) return;
      paperStageEl.style.setProperty('--tilt-x', '0deg');
      paperStageEl.style.setProperty('--tilt-y', '0deg');
      paperStageEl.style.setProperty('--sheen-x', '50%');
      paperStageEl.style.setProperty('--sheen-y', '30%');
      paperStageEl.classList.remove('is-tilting');
    };

    const populatePaper = (draw) => {
      sanctuary.setAttribute('data-result', draw.meta.key);
      resetTilt();
      if (paperEl) {
        paperEl.classList.remove('is-unfolding', 'is-stamped', 'is-folding');
      }

      if (numberEl) numberEl.textContent = draw.numberLabel;
      if (dateEl) dateEl.textContent = draw.dateLabel;
      if (rankEl) rankEl.textContent = draw.result;

      if (messageEl) messageEl.textContent = `「${draw.mainMessage}」`;

      if (itemsGridEl) {
        itemsGridEl.innerHTML = '';
        draw.items.forEach((item, idx) => {
          itemsGridEl.appendChild(createFortuneCell(item, idx));
        });
      }

      if (luckyItemEl) luckyItemEl.textContent = draw.luckyItem;
      if (luckyColorSwatchEl) luckyColorSwatchEl.style.backgroundColor = draw.luckyColor.hex;
      if (luckyColorNameEl) luckyColorNameEl.textContent = draw.luckyColor.name;

      if (draw.recommendedAnime) {
        const anime = draw.recommendedAnime;
        if (animeCardEl) animeCardEl.href = anime.url || 'https://animestore.docomo.ne.jp/';
        if (animeTitleEl) animeTitleEl.textContent = anime.title;
        if (animeMetaEl) {
          const favText = formatFavoriteCount(anime.favorites);
          animeMetaEl.textContent = favText
            ? `dアニメストア ・ 気になる ${favText}`
            : 'dアニメストア 見放題';
        }
        if (animeCoverEl && animePosterFrameEl) {
          const primarySrc = anime.cover || anime.coverFallback || '';
          if (primarySrc) {
            animePosterFrameEl.hidden = false;
            animeCoverEl.dataset.fallbackSrc = anime.coverFallback && anime.coverFallback !== primarySrc
              ? anime.coverFallback
              : '';
            animeCoverEl.src = primarySrc;
            animeCoverEl.alt = anime.title;
          } else {
            animePosterFrameEl.hidden = true;
            animeCoverEl.dataset.fallbackSrc = '';
            animeCoverEl.removeAttribute('src');
            animeCoverEl.alt = '';
          }
        }
      }

      if (tieBtn) {
        tieBtn.textContent = draw.meta.tieCta;
        tieBtn.classList.toggle('fortune-action--emphasis', draw.result === '凶');
      }
      if (tiedMessageEl) tiedMessageEl.textContent = draw.meta.tieMessage;
      if (tiedLabelEl) tiedLabelEl.textContent = `${draw.numberLabel}・${draw.result}`;
    };

    const revealDraw = (draw, { instant = false } = {}) => {
      currentDraw = draw;
      populatePaper(draw);
      setState('revealed');

      if (instant) {
        if (paperEl) paperEl.classList.add('is-unfolding', 'is-stamped');
        return;
      }

      sound.playPaperUnfold();
      requestAnimationFrame(() => {
        if (paperEl) paperEl.classList.add('is-unfolding');
      });

      schedule(() => {
        if (paperEl) paperEl.classList.add('is-stamped');
        sound.playResultChime(draw.result);
        particles.spawnBurst(draw.result);
      }, 420);
    };

    const runDrawSequence = ({ skipShake = false } = {}) => {
      if (state === 'shaking' || state === 'inverting' || state === 'stick' || state === 'returning') return;
      clearTimers();
      stopTubeAnim();
      drawEpoch += 1;
      const epoch = drawEpoch;

      const reduced = isReducedMotion();
      const dataPromise = globalThis[FORTUNE_DATA_KEY]
        ? Promise.resolve(globalThis[FORTUNE_DATA_KEY])
        : loadFortuneData().catch(() => null);
      const animePromise = Promise.race([
        loadAnimePool(),
        new Promise((resolve) => window.setTimeout(() => resolve(getLoadedDanimeWorks() || FALLBACK_ANIME_LIST), 1400)),
      ]);

      if (reduced) {
        resetTubePoseToRest();
        Promise.all([dataPromise, animePromise]).then(([data, animePool]) => {
          if (epoch !== drawEpoch) return;
          revealDraw(buildFortuneDraw(data, animePool), { instant: true });
        });
        return;
      }

      let resolvedDraw = null;
      Promise.all([dataPromise, animePromise]).then(([data, animePool]) => {
        if (epoch !== drawEpoch) return;
        resolvedDraw = buildFortuneDraw(data, animePool);
      });

      if (chargeBar) chargeBar.style.transform = 'scaleX(0)';
      sanctuary.classList.add('is-tube-animating');
      if (tubeDragEl) tubeDragEl.style.transform = '';

      if (!skipShake) {
        tubePose.x = 0;
        tubePose.y = 0;
        tubePose.rot = 0;
        tubePose.tasselTheta = 0;
        tubePose.tasselOmega = 0;
        tubePose.hasPrevAnchor = false;
      }
      tubePose.stickY = 82;
      tubePose.stickOpacity = 0;
      tubePose.stickInverted = false;
      renderTubePose();

      const SHAKE_DUR = 960;
      const INVERT_DUR = 580;
      const STICK_DUR = 1040;
      const RETURN_DUR = 600;
      const SETTLE_DUR = 180;

      const INV_END_X = -6;
      const INV_END_Y = -38;
      const INV_END_ROT = 173;

      let phase = skipShake ? 'inverting' : 'shaking';
      let phaseStart = performance.now();
      let lastFrame = phaseStart;

      let invStartX = tubePose.x;
      let invStartY = tubePose.y;
      let invStartRot = tubePose.rot;
      let retStartX = INV_END_X;
      let retStartY = INV_END_Y;
      let retStartRot = INV_END_ROT;
      let retStartStickY = -6.5;

      let shakeSoundCount = 0;
      let tumblePlayed = false;
      let tap1Played = false;
      let stickEmergePlayed = false;
      let setDownPlayed = false;

      if (phase === 'shaking') {
        setState('shaking');
        if (stageHintEl) stageHintEl.textContent = '御神籤を振っています…';
      } else {
        setState('inverting');
        if (stageHintEl) stageHintEl.textContent = '筒を逆さにしています…';
      }

      const tick = (now) => {
        if (epoch !== drawEpoch) return;
        const dt = Math.max(0.004, Math.min(0.032, (now - lastFrame) / 1000));
        lastFrame = now;
        const pt = now - phaseStart;

        if (phase === 'shaking') {
          const liftIn = smootherstep(clamp01(pt / 150));
          const leadFlip = smootherstep(clamp01((pt - 770) / 190));
          const dip = pt < 110
            ? 2.6 * Math.sin((pt / 110) * Math.PI) * (1 - pt / 110)
            : 0;

          const baseLift = -19 * liftIn - 12 * leadFlip;
          const u = clamp01((pt - 120) / (SHAKE_DUR - 120));
          const phi = u * 6.5 * Math.PI;
          const vWave = -Math.sin(phi) - 0.18 * Math.sin(2 * phi);
          const env = smoothstep(clamp01(u / 0.14)) * (1 - 0.55 * smootherstep(clamp01((u - 0.82) / 0.18)));

          const symRock = -Math.sin(phi * 0.5) * 8.0 * env;
          const rot = symRock + 12 * leadFlip;
          const rotRad = (rot * Math.PI) / 180;
          const stroke = -vWave * env * 13.5;

          tubePose.x = stroke * Math.sin(rotRad) * 0.5 + Math.sin(phi * 0.5) * 3.0 * env;
          tubePose.y = baseLift - stroke * Math.cos(rotRad) + dip;
          tubePose.rot = rot;

          if (shakeSoundCount === 0 && pt >= 310) {
            shakeSoundCount = 1;
            sound.playShake(0.86);
            particles.spawnShakeSparks(4);
          } else if (shakeSoundCount === 1 && pt >= 570) {
            shakeSoundCount = 2;
            sound.playShake(1.02);
            particles.spawnShakeSparks(4);
          } else if (shakeSoundCount === 2 && pt >= 830) {
            shakeSoundCount = 3;
            sound.playShake(1.14);
            particles.spawnShakeSparks(5);
          }

          if (pt >= SHAKE_DUR) {
            phase = 'inverting';
            phaseStart = now;
            invStartX = tubePose.x;
            invStartY = tubePose.y;
            invStartRot = tubePose.rot;
            setState('inverting');
            if (stageHintEl) stageHintEl.textContent = '筒を逆さにしています…';
          }
        } else if (phase === 'inverting') {
          const u = clamp01(pt / INVERT_DUR);
          const ease = easeInOutCubic(u);
          const arc = Math.sin(u * Math.PI);
          const catchDip = u > 0.72 ? 2.6 * Math.sin(((u - 0.72) / 0.28) * Math.PI) : 0;
          const settleRot = u > 0.68 ? 2.8 * Math.sin(((u - 0.68) / 0.32) * Math.PI) : 0;

          tubePose.x = lerp(invStartX, INV_END_X, ease) + 7 * arc;
          tubePose.y = lerp(invStartY, INV_END_Y, ease) - 9.5 * arc + catchDip;
          tubePose.rot = lerp(invStartRot, INV_END_ROT, ease) + settleRot;

          if (!tumblePlayed && u >= 0.38) {
            tumblePlayed = true;
            sound.playStickTumble();
          }

          if (pt >= INVERT_DUR) {
            if (resolvedDraw) {
              phase = 'stick';
              phaseStart = now;
              if (stickTextEl) stickTextEl.textContent = resolvedDraw.numberLabel;
              tubePose.stickInverted = true;
              setState('stick');
            } else {
              const waitT = (pt - INVERT_DUR) / 1000;
              tubePose.x = INV_END_X;
              tubePose.y = INV_END_Y + Math.sin(waitT * 4) * 1.0;
              tubePose.rot = INV_END_ROT + Math.sin(waitT * 3) * 0.5;
            }
          }
        } else if (phase === 'stick') {
          // 逆さのまま上下に2回軽く振って棒を出す
          let shakeDy = 0;
          let shakeDrot = 0;
          if (pt < 260) {
            const p = pt / 260;
            // 持ち上げ(0..0.42) → 振り下ろし(0.42..1)
            shakeDy = -Math.sin(p * Math.PI * 2) * 8.0 * Math.sin(p * Math.PI);
            shakeDrot = -Math.sin(p * Math.PI * 2) * 2.8 * Math.sin(p * Math.PI);
          } else if (pt < 560) {
            const p = (pt - 260) / 300;
            shakeDy = -Math.sin(p * Math.PI * 2) * 7.2 * Math.sin(p * Math.PI);
            shakeDrot = -Math.sin(p * Math.PI * 2) * 2.4 * Math.sin(p * Math.PI);
          } else {
            const p = (pt - 560) / (STICK_DUR - 560);
            shakeDy = Math.sin(p * Math.PI) * -0.9;
            shakeDrot = Math.sin(p * Math.PI) * -0.35;
          }

          tubePose.x = INV_END_X + shakeDy * 0.1;
          tubePose.y = INV_END_Y + shakeDy;
          tubePose.rot = INV_END_ROT + shakeDrot;

          if (!tap1Played && pt >= 135) {
            tap1Played = true;
            sound.playShake(0.62);
          }

          if (pt < 125) {
            tubePose.stickY = 82;
            tubePose.stickOpacity = 0;
          } else if (pt < 275) {
            const p1 = clamp01((pt - 125) / 150);
            tubePose.stickY = lerp(82, 48, easeOutCubic(p1));
            tubePose.stickOpacity = clamp01((pt - 125) / 40);
          } else if (pt < 380) {
            tubePose.stickY = 48;
            tubePose.stickOpacity = 1;
          } else if (pt < 620) {
            const p2 = clamp01((pt - 380) / 240);
            tubePose.stickY = lerp(48, -6.5, easeOutCubic(p2));
            tubePose.stickOpacity = 1;
          } else {
            const p3 = clamp01((pt - 620) / 140);
            tubePose.stickY = -6.5 - 1.3 * Math.sin(p3 * Math.PI);
            tubePose.stickOpacity = 1;
          }

          if (!stickEmergePlayed && pt >= 390) {
            stickEmergePlayed = true;
            if (stageHintEl && resolvedDraw) {
              stageHintEl.textContent = `${resolvedDraw.numberLabel} が出ました`;
            }
            sound.playStickEmerge();
            particles.spawnShakeSparks(6);
          }

          if (pt >= STICK_DUR) {
            phase = 'returning';
            phaseStart = now;
            retStartX = tubePose.x;
            retStartY = tubePose.y;
            retStartRot = tubePose.rot;
            retStartStickY = tubePose.stickY;
            setState('returning');
            if (stageHintEl) stageHintEl.textContent = '筒を戻しています…';
          }
        } else if (phase === 'returning') {
          const u = clamp01(pt / RETURN_DUR);
          const ease = easeInOutCubic(u);
          const arc = Math.sin(u * Math.PI);
          const rotSettle = u > 0.72 ? -2.2 * Math.sin(((u - 0.72) / 0.28) * Math.PI) : 0;
          const landSettle = u > 0.88 ? 1.1 * Math.sin(((u - 0.88) / 0.12) * Math.PI) : 0;

          tubePose.x = lerp(retStartX, 0, ease) - 4 * arc;
          tubePose.y = lerp(retStartY, 0, ease) - 6 * arc + landSettle;
          tubePose.rot = lerp(retStartRot, 0, ease) + rotSettle;

          const su = clamp01(u / 0.40);
          tubePose.stickY = lerp(retStartStickY, 82, easeInCubic(su));
          tubePose.stickOpacity = su < 0.78 ? 1 : Math.max(0, 1 - (su - 0.78) / 0.22);
          if (su >= 1) tubePose.stickInverted = false;

          if (!setDownPlayed && u >= 0.87) {
            setDownPlayed = true;
            sound.playTubeSetDown();
          }

          if (pt >= RETURN_DUR) {
            phase = 'settle';
            phaseStart = now;
            tubePose.x = 0;
            tubePose.y = 0;
            tubePose.rot = 0;
            tubePose.stickY = 82;
            tubePose.stickOpacity = 0;
            tubePose.stickInverted = false;
          }
        } else if (phase === 'settle') {
          tubePose.x = 0;
          tubePose.y = 0;
          tubePose.rot = 0;
          if (pt >= SETTLE_DUR) {
            stopTubeAnim();
            sanctuary.classList.remove('is-tube-animating');
            if (resolvedDraw) revealDraw(resolvedDraw, { instant: false });
            return;
          }
        }

        stepTasselPhysics(dt);
        renderTubePose();
        tubeAnimRaf = requestAnimationFrame(tick);
      };

      tubeAnimRaf = requestAnimationFrame(tick);
    };

    const stopPointerInteraction = ({ keepTubePose = false } = {}) => {
      isPointerActive = false;
      activePointerId = null;
      pointerFromTube = false;
      isDraggingShake = false;
      shakeEnergy = 0;
      window.clearTimeout(holdTimerId);
      holdTimerId = 0;
      sanctuary.classList.remove('is-charging', 'is-dragging');
      if (chargeBar) chargeBar.style.transform = 'scaleX(0)';
      if (!keepTubePose) {
        stopTubeAnim();
      }
    };

    const startDragLoop = () => {
      stopTubeAnim();
      sanctuary.classList.add('is-tube-animating');
      let lastFrame = performance.now();

      const tick = (now) => {
        if (!isDraggingShake) return;
        const dt = Math.max(0.004, Math.min(0.032, (now - lastFrame) / 1000));
        lastFrame = now;
        const follow = 1 - Math.exp(-22 * dt);

        tubePose.x = lerp(tubePose.x, dragTargetX, follow);
        tubePose.y = lerp(tubePose.y, dragTargetY, follow);
        tubePose.rot = lerp(tubePose.rot, dragTargetRot, follow);

        stepTasselPhysics(dt);
        renderTubePose();
        tubeAnimRaf = requestAnimationFrame(tick);
      };

      tubeAnimRaf = requestAnimationFrame(tick);
    };

    const startHoldShakeLoop = () => {
      stopTubeAnim();
      sanctuary.classList.add('is-tube-animating');
      const holdStart = performance.now();
      let lastFrame = holdStart;
      let lastHoldSound = holdStart;
      const maxHoldMs = 1750;

      sound.playShake(0.85);
      particles.spawnShakeSparks(4);

      const tick = (now) => {
        if (!isPointerActive || isDraggingShake || state !== 'idle') return;
        const dt = Math.max(0.004, Math.min(0.032, (now - lastFrame) / 1000));
        lastFrame = now;

        const elapsed = now - holdStart;
        const ratio = clamp01(elapsed / maxHoldMs);
        if (chargeBar) chargeBar.style.transform = `scaleX(${Math.max(0.05, ratio)})`;

        const liftIn = smootherstep(clamp01(elapsed / 160));
        const baseLift = (-18 - ratio * 10) * liftIn;
        const phi = (elapsed / 255) * Math.PI * 2;
        const vWave = -Math.sin(phi) - 0.18 * Math.sin(2 * phi);
        const amp = (10 + ratio * 5.5) * liftIn;
        const rot = -Math.sin(phi * 0.5) * (6.5 + ratio * 3.5) * liftIn;
        const rotRad = (rot * Math.PI) / 180;

        tubePose.x = -vWave * amp * Math.sin(rotRad) * 0.5 + Math.sin(phi * 0.5) * 3 * liftIn;
        tubePose.y = baseLift + vWave * amp * Math.cos(rotRad);
        tubePose.rot = rot;

        if (now - lastHoldSound >= 255) {
          lastHoldSound = now;
          sound.playShake(Math.min(1.3, 0.85 + ratio * 0.4));
          particles.spawnShakeSparks(4);
        }

        stepTasselPhysics(dt);
        renderTubePose();

        if (ratio >= 1) {
          stopPointerInteraction({ keepTubePose: true });
          runDrawSequence({ skipShake: true });
          return;
        }
        tubeAnimRaf = requestAnimationFrame(tick);
      };

      tubeAnimRaf = requestAnimationFrame(tick);
    };

    const beginPointer = (event, fromTube) => {
      if (state !== 'idle') return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      isPointerActive = true;
      activePointerId = event.pointerId;
      pointerFromTube = fromTube;
      pointerStartAt = performance.now();
      startX = event.clientX;
      startY = event.clientY;
      lastX = event.clientX;
      lastY = event.clientY;
      dragTargetX = 0;
      dragTargetY = 0;
      dragTargetRot = 0;
      isDraggingShake = false;
      shakeEnergy = 0;

      holdTimerId = window.setTimeout(() => {
        if (!isPointerActive || isDraggingShake || state !== 'idle') return;
        sanctuary.classList.add('is-charging');
        if (stageHintEl) stageHintEl.textContent = '離すと筒を逆さにします…';
        startHoldShakeLoop();
      }, 240);
    };

    const handlePointerMove = (event) => {
      if (!isPointerActive || event.pointerId !== activePointerId || state !== 'idle') return;
      if (!pointerFromTube || isReducedMotion()) return;

      const totalDist = Math.hypot(event.clientX - startX, event.clientY - startY);
      if (!isDraggingShake && totalDist > 12) {
        isDraggingShake = true;
        window.clearTimeout(holdTimerId);
        holdTimerId = 0;
        sanctuary.classList.remove('is-charging');
        sanctuary.classList.add('is-dragging');
        if (stageHintEl) stageHintEl.textContent = 'そのまま上下に振ってください…';
        startDragLoop();
      }

      if (!isDraggingShake) return;

      const stepDx = event.clientX - lastX;
      const stepDy = event.clientY - lastY;
      const stepDist = Math.hypot(stepDx, stepDy);
      lastX = event.clientX;
      lastY = event.clientY;

      dragTargetX = Math.max(-28, Math.min(28, (event.clientX - startX) * 0.45));
      dragTargetY = Math.max(-32, Math.min(18, (event.clientY - startY) * 0.48 - 10));
      dragTargetRot = Math.max(-22, Math.min(26, dragTargetX * 0.65 + stepDx * 0.55));

      if (stepDist > 4) {
        shakeEnergy = Math.min(100, shakeEnergy + stepDist * 0.34);
        if (chargeBar) chargeBar.style.transform = `scaleX(${Math.max(0.06, shakeEnergy / 100)})`;

        const now = performance.now();
        if (now - lastShakeSoundAt > 140) {
          lastShakeSoundAt = now;
          sound.playShake(Math.min(1.35, 0.75 + stepDist / 45));
          particles.spawnShakeSparks(3);
        }

        if (shakeEnergy >= 100) {
          stopPointerInteraction({ keepTubePose: true });
          runDrawSequence({ skipShake: true });
        }
      }
    };

    const endPointer = (event) => {
      if (!isPointerActive || (event && event.pointerId !== activePointerId)) return;
      const elapsed = performance.now() - pointerStartAt;
      const wasCharging = sanctuary.classList.contains('is-charging');
      const wasDragging = isDraggingShake;
      const finalEnergy = shakeEnergy;
      stopPointerInteraction({ keepTubePose: wasDragging || wasCharging });

      if (state !== 'idle') return;
      if (wasDragging) {
        if (finalEnergy >= 32) {
          runDrawSequence({ skipShake: true });
        } else {
          if (stageHintEl) stageHintEl.textContent = '筒を振る、または押して引く';
          startSpringReturnToRest();
        }
        return;
      }

      if (wasCharging && elapsed >= 260) {
        runDrawSequence({ skipShake: true });
      } else {
        runDrawSequence({ skipShake: false });
      }
    };

    const cancelPointer = (event) => {
      if (!isPointerActive || (event && event.pointerId !== activePointerId)) return;
      const wasMoved = isDraggingShake || sanctuary.classList.contains('is-charging');
      stopPointerInteraction({ keepTubePose: wasMoved });
      if (state === 'idle') {
        if (stageHintEl) stageHintEl.textContent = '筒を振る、または押して引く';
        if (wasMoved) startSpringReturnToRest();
      }
    };

    const resetToIdle = ({ autoDraw = false } = {}) => {
      clearTimers();
      stopPointerInteraction();
      resetTubePoseToRest();
      drawEpoch += 1;
      particles.clearEffects();
      resetTilt();
      sanctuary.removeAttribute('data-result');
      if (paperEl) {
        paperEl.classList.remove('is-unfolding', 'is-stamped', 'is-folding');
      }
      if (stageHintEl) {
        stageHintEl.textContent = '筒を振る、または押して引く';
      }
      setState('idle');

      if (autoDraw) {
        requestAnimationFrame(() => runDrawSequence({ skipShake: false }));
      }
    };

    const tieSlip = () => {
      if (state !== 'revealed' || !currentDraw) return;
      clearTimers();
      drawEpoch += 1;

      if (isReducedMotion()) {
        setState('tied');
        return;
      }

      sound.playPaperUnfold();
      if (paperEl) paperEl.classList.add('is-folding');
      schedule(() => {
        setState('tied');
        sound.playWindChime();
        particles.spawnShakeSparks(8);
      }, 400);
    };

    // 和紙札の3Dパララックスチルト＆光沢（PCホバー）
    if (paperStageEl && window.matchMedia && window.matchMedia('(hover: hover)').matches) {
      paperStageEl.addEventListener('pointermove', (event) => {
        if (state !== 'revealed' || isReducedMotion() || !paperEl?.classList.contains('is-stamped')) return;
        const rect = paperStageEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const rx = (event.clientX - rect.left) / rect.width;
        const ry = (event.clientY - rect.top) / rect.height;
        const tiltY = (rx - 0.5) * 5.6;
        const tiltX = (0.5 - ry) * 4.4;
        paperStageEl.classList.add('is-tilting');
        paperStageEl.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
        paperStageEl.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
        paperStageEl.style.setProperty('--sheen-x', `${(rx * 100).toFixed(1)}%`);
        paperStageEl.style.setProperty('--sheen-y', `${(ry * 100).toFixed(1)}%`);
      });
      paperStageEl.addEventListener('pointerleave', resetTilt);
    }

    // サウンド切替
    updateSoundUI();
    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        sound.setEnabled(!sound.enabled);
        updateSoundUI();
        if (sound.enabled) sound.playStickEmerge();
      });
    }

    // 抽選トリガー（筒 & ボタン）
    const bindDrawControl = (el, fromTube) => {
      if (!el) return;
      el.addEventListener('pointerdown', (event) => beginPointer(event, fromTube));
      el.addEventListener('click', (event) => {
        if (event.detail === 0 && state === 'idle') {
          event.preventDefault();
          runDrawSequence();
        }
      });
    };
    bindDrawControl(tubeTrigger, true);
    bindDrawControl(drawBtn, false);

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', cancelPointer);

    // 境内に結ぶ
    if (tieBtn) tieBtn.addEventListener('click', tieSlip);

    // もう一度引く
    if (retryBtn) retryBtn.addEventListener('click', () => resetToIdle({ autoDraw: true }));
    if (tiedRetryBtn) tiedRetryBtn.addEventListener('click', () => resetToIdle({ autoDraw: true }));

    // Canvasサイズ＆画面内監視
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => particles.resize());
      ro.observe(sanctuary);
    } else {
      window.addEventListener('resize', () => particles.resize(), { passive: true });
    }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        particles.setInView(entries.some((e) => e.isIntersecting));
      }, { threshold: 0.1 });
      io.observe(sanctuary);
    }

    loadFortuneData().catch(() => null);
    loadAnimePool().catch(() => null);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initShrineFortune, { once: true });
  } else {
    initShrineFortune();
  }
})();
