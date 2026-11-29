'use strict';
// PROJECT K - общее: время (Москва, UTC+3), даты проекта, тексты.
// Тексты миссий и роадмапа - дословно с бумажных документов (DOC K-03, брифы MISSION 01-03).

const PK = (() => {
  const TX = window.PK_TEXTS;
  const DAY = 86400e3, MSK = 3 * 3600e3;
  const at = (y, m, d) => Date.UTC(y, m - 1, d) - MSK;          // полночь по Москве
  const D = { act: at(2026, 12, 31), m1: at(2027, 1, 2), m2: at(2027, 1, 4), m3: at(2027, 1, 6), fin: at(2027, 1, 7) };

  // ?t=2027-01-04 или ?t=2027-01-04T23:59 - подменяет «сегодня» (для проверки); время дальше идёт
  let offset = 0;
  const q = new URLSearchParams(location.search).get('t');
  if (q) {
    const m = q.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
    if (m) offset = (Date.UTC(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 12, m[5] ? +m[5] : 0) - MSK) - Date.now();
  }
  const now = () => Date.now() + offset;
  const keep = (href) => q ? href + (href.includes('?') ? '&' : '?') + 't=' + encodeURIComponent(q) : href;

  // нормализация кодов (та же в tools/encode-payload.mjs): регистр, Ё/Е, только буквы и цифры; у SYNC CODE - без префикса ARC
  const norm = (m, s) => {
    let v = String(s).toUpperCase().replace(/Ё/g, 'Е').replace(/[^0-9A-ZА-Я]/g, '');
    if (m === '01') v = v.replace(/^ARC/, '');
    return v;
  };

  // медиа CORE (голос миссий, видео активации). ?media=<папка>/ - подмена папки для проверки
  const mq = new URLSearchParams(location.search).get('media');
  const mbase = mq && /^[\w\-\/]+\/$/.test(mq) && !mq.includes('..') ? mq : '';
  const media = (p) => mbase + p;

  function state() {
    const t = now();
    const solved = (k) => !!localStorage.getItem('pk_m' + k);
    // миссия засчитывается по введённому коду, а не по дате
    const st = (start, k) => t < start ? 'locked' : (solved(k) ? 'done' : 'active');
    const solved2 = solved('02');
    const m = {
      '01': st(D.m1, '01'),
      '02': st(D.m2, '02'),
      '03': st(D.m3, '03'),
    };
    const done = Object.values(m).filter(s => s === 'done').length;
    const day = Math.floor((t - D.act) / DAY) + 1;                 // 1 = 31.12 ... 8 = 07.01
    return {
      t, m, done, solved2,
      standby: t < D.act,
      final: t >= D.fin,
      day: Math.max(0, Math.min(8, day)),
      level: t >= D.fin ? 'ALL ZONE' : String(1 + done).padStart(2, '0'),
    };
  }

  function tminus(target) {
    let s = Math.max(0, Math.floor((target - now()) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600); s -= h * 3600;
    const mi = Math.floor(s / 60); s -= mi * 60;
    return [d, h, mi, s].map(x => String(x).padStart(2, '0')).join(':');
  }

  const MISSIONS = {
    '01': {
      title: 'THE ENERGY CORE', date: '02.01.2027', short: '02.01', time: '~15 MIN', sector: 'HOME LAB',
      reward: 'COMPONENT 01/02 · MAGNETIC CORE', task: 'Найти источник питания лаборатории.', ...TX.missions['01'],
    },
    '02': {
      title: 'ENGINEER', date: '04.01.2027', short: '04.01', time: '~20 MIN', sector: 'BLUEPRINT',
      reward: 'ФАЙЛ PROJECT KEY', task: 'Чертёж PROJECT KEY → код доступа к файлу ключа.', ...TX.missions['02'],
    },
    '03': {
      title: 'CREATOR', date: '06.01.2027', short: '06.01', time: 'ПО СЛАЙСЕРУ', sector: 'WORKSHOP',
      reward: 'PROJECT KEY', task: 'Напечатать PROJECT KEY.', ...TX.missions['03'],
    },
  };

  const ROADMAP = TX.roadmap;

  return { D, DAY, now, keep, state, tminus, norm, media, MISSIONS, ROADMAP, TX };
})();
