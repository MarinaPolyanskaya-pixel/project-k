'use strict';
// MISSION 01 · калибровка энергоблока. Кольцо реактора: 3 контура × 10 секторов. Касание поворачивает сегмент;
// поток от ядра должен дойти до всех сегментов без обрывов и утечек. Схема (остовное дерево) и перемешивание -
// из фиксированного зерна, поэтому головоломка у всех одинаковая и проверяема. Только до ввода SYNC CODE.

const CAL = (() => {
  const R = 3, S = 10, N = R * S, PORTS = 3, SEED = 0x0107;
  const RAD = [62, 102, 142, 182];                      // границы контуров (ядро - внутри RAD[0])
  const K_OK = 'pk_cal01', K_ROT = 'pk_cal01_rot', K_LOCK = 'pk_cal01_lock', K_T0 = 'pk_cal01_t0', K_H = 'pk_cal01_h';
  const HINT_AFTER = 5 * 60e3, HINT_GAP = 60e3;
  const TX = (window.PK_TEXTS && window.PK_TEXTS.cal) || {};
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  };

  // ---------- генерация: стороны тайла 0 внутрь, 1 по часовой (сектор+1), 2 наружу, 3 против часовой ----------
  function rng(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const id = (r, s) => r * S + ((s % S) + S) % S;
  const bits = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1) + (m >> 3 & 1);
  const rotl = (m, k) => { k = ((k % 4) + 4) % 4; return ((m << k) | (m >> (4 - k))) & 15; };
  const straight = m => m === 5 || m === 10;

  function generate() {
    const rand = rng(SEED);
    for (let attempt = 0; attempt < 500; attempt++) {
      const mask = new Array(N).fill(0), inTree = new Array(N).fill(false), ports = [];
      const edges = [];                                  // [a, sideA, b, sideB]; a = -1 - ядро
      const addFrontier = i => {
        const r = Math.floor(i / S), s = i % S;
        edges.push([i, 1, id(r, s + 1), 3], [i, 3, id(r, s - 1), 1]);
        if (r < R - 1) edges.push([i, 2, id(r + 1, s), 0]);
        if (r > 0) edges.push([i, 0, id(r - 1, s), 2]);
      };
      const coreEdges = Array.from({ length: S }, (_, s) => [-1, -1, id(0, s), 0]);
      let added = 0, pool = coreEdges.slice();
      while (added < N && pool.length + edges.length) {
        const all = pool.concat(edges);
        const j = Math.floor(rand() * all.length);
        const [a, sa, b, sb] = all[j];
        if (j < pool.length) pool.splice(j, 1); else edges.splice(j - pool.length, 1);
        if (inTree[b]) continue;
        if (a === -1) { if (ports.length >= PORTS) continue; ports.push(b % S); }
        else { if (bits(mask[a]) >= 3) continue; mask[a] |= 1 << sa; }
        mask[b] |= 1 << sb; inTree[b] = true; added++;
        addFrontier(b);
        if (ports.length >= PORTS) pool = [];
      }
      if (added < N || ports.length !== PORTS) continue;
      const leaves = mask.filter(m => bits(m) === 1).length;
      if (leaves < 9 || leaves > 14 || mask.filter(straight).length > 9) continue;
      // перемешивание: каждый сегмент стартует не в своём положении
      const rot = mask.map(m => straight(m) ? 1 : 1 + Math.floor(rand() * 3));
      return { mask, ports: ports.sort((x, y) => x - y), rot };
    }
    throw new Error('calibration: generator failed');
  }

  const G = generate();
  let rot = G.rot.slice(), lock = new Array(N).fill(false);
  try {
    const sr = JSON.parse(ls.get(K_ROT) || 'null'), sl = JSON.parse(ls.get(K_LOCK) || 'null');
    if (Array.isArray(sr) && sr.length === N) rot = sr.map(x => ((x | 0) % 4 + 4) % 4);
    if (Array.isArray(sl) && sl.length === N) lock = sl.map(Boolean);
  } catch (e) {}
  const cur = i => rotl(G.mask[i], rot[i]);
  const isPort = s => G.ports.includes(s);

  // ---------- поток ----------
  function nb(i, d) {
    const r = Math.floor(i / S), s = i % S;
    if (d === 0) return r === 0 ? (isPort(s) ? -1 : null) : id(r - 1, s);
    if (d === 2) return r === R - 1 ? null : id(r + 1, s);
    return id(r, s + (d === 1 ? 1 : -1));
  }
  function analyze() {
    const on = new Array(N).fill(false), leak = [];
    const q = [];
    G.ports.forEach(s => { const i = id(0, s); if (cur(i) & 1) { on[i] = true; q.push(i); } });
    while (q.length) {
      const i = q.shift(), m = cur(i);
      for (let d = 0; d < 4; d++) {
        if (!(m >> d & 1)) continue;
        const j = nb(i, d);
        if (j === null || j === -1) continue;
        if ((cur(j) >> ((d + 2) % 4) & 1) && !on[j]) { on[j] = true; q.push(j); }
      }
    }
    for (let i = 0; i < N; i++) {
      const m = cur(i);
      for (let d = 0; d < 4; d++) {
        if (!(m >> d & 1)) continue;
        const j = nb(i, d);
        if (j === -1) continue;
        if (j === null || !(cur(j) >> ((d + 2) % 4) & 1)) leak.push([i, d]);
      }
    }
    const portsUsed = G.ports.every(s => cur(id(0, s)) & 1);
    const count = on.filter(Boolean).length;
    return { on, leak, count, solved: count === N && !leak.length && portsUsed };
  }

  // ---------- отрисовка ----------
  const A = (s, f) => ((s + f) / S) * 2 * Math.PI - Math.PI / 2;   // угол сектора: 0 - сверху, по часовой
  const P = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  function tilePath(r, s) {
    const r0 = RAD[r] + 1.6, r1 = RAD[r + 1] - 1.6;
    const g0 = 1.6 / r0, g1 = 1.6 / r1;
    const a0 = A(s, 0), a1 = A(s, 1);
    return `M${P(r1, a0 + g1)}A${r1} ${r1} 0 0 1 ${P(r1, a1 - g1)}L${P(r0, a1 - g0)}A${r0} ${r0} 0 0 0 ${P(r0, a0 + g0)}Z`;
  }
  function conduits(i, m) {
    const r = Math.floor(i / S), s = i % S, rm = (RAD[r] + RAD[r + 1]) / 2, am = A(s, 0.5);
    let d = '';
    if (m & 1) d += `M${P(rm, am)}L${P(RAD[r], am)}`;
    if (m & 4) d += `M${P(rm, am)}L${P(RAD[r + 1], am)}`;
    if (m & 2) d += `M${P(rm, am)}A${rm} ${rm} 0 0 1 ${P(rm, A(s, 1))}`;
    if (m & 8) d += `M${P(rm, am)}A${rm} ${rm} 0 0 0 ${P(rm, A(s, 0))}`;
    return { d, c: P(rm, am).split(' '), rm, am };
  }
  function svg(st, flash) {
    let tiles = '';
    for (let i = 0; i < N; i++) {
      const r = Math.floor(i / S), s = i % S, m = cur(i), on = st.on[i], leaf = bits(m) === 1;
      const { d, c } = conduits(i, m);
      const node = leaf
        ? `<circle cx="${c[0]}" cy="${c[1]}" r="7.5" class="cl-coil"/><circle cx="${c[0]}" cy="${c[1]}" r="3" class="cl-dot"/>`
        : `<circle cx="${c[0]}" cy="${c[1]}" r="4.6" class="cl-dot"/>`;
      tiles += `<g class="cl-t${on ? ' on' : ''}${lock[i] ? ' lk' : ''}${flash === i ? ' fl' : ''}" data-i="${i}" role="button" tabindex="0" aria-label="Контур ${r + 1}, сегмент ${s + 1}${lock[i] ? ', зафиксирован' : ''}">
<path class="cl-bg" d="${tilePath(r, s)}"/><path class="cl-p" d="${d}"/>${node}</g>`;
    }
    const leaks = st.leak.filter(([i]) => st.on[i]).map(([i, d]) => {
      const r = Math.floor(i / S), s = i % S, rm = (RAD[r] + RAD[r + 1]) / 2;
      const p = d === 0 ? P(RAD[r] + 3, A(s, 0.5)) : d === 2 ? P(RAD[r + 1] - 3, A(s, 0.5)) : P(rm, A(s, d === 1 ? 0.94 : 0.06));
      const [x, y] = p.split(' ');
      return `<circle cx="${x}" cy="${y}" r="3.2" class="cl-leak"/>`;
    }).join('');
    const ports = G.ports.map(s => `<path class="cl-port${st.on[id(0, s)] ? ' on' : ''}" d="M${P(RAD[0] - 14, A(s, 0.5))}L${P(RAD[0], A(s, 0.5))}"/>`).join('');
    const ticks = Array.from({ length: 60 }, (_, k) => `<path d="M${P(194, k * Math.PI / 30)}L${P(k % 6 ? 189 : 185, k * Math.PI / 30)}"/>`).join('');
    return `<svg class="cl-svg${st.solved ? ' solved' : ''}" viewBox="-200 -200 400 400" role="group" aria-label="Кольцо энергоблока: ${st.count} из ${N} сегментов под напряжением">
<g class="cl-ticks">${ticks}</g><circle r="${RAD[3] + 1}" class="cl-ring"/>
${tiles}${leaks}
<circle r="${RAD[0] - 10}" class="cl-core"/>${ports}
<text y="17" text-anchor="middle" class="cl-k">K</text></svg>`;
  }

  // ---------- блок миссии ----------
  const solved = () => !!ls.get(K_OK);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const doneHTML = () => `<div class="cl-done"><b>${esc(TX.done)}</b><span>${esc(TX.found)}</span><p>${esc(TX.done_note)}</p></div>`;

  function block(already) {
    return `<div class="cal" id="cal"><div class="lbl">${esc(TX.head)}</div>
${already ? doneHTML() : `<div class="para">${esc(TX.intro)}</div><div class="cl-wrap" id="clw"></div>
<div class="cl-bar"><span>${esc(TX.flow)}</span><b id="clf">0/${N}</b><i><em id="clb"></em></i></div>
<div class="cl-assist"><button type="button" class="btn inl" id="clh" disabled>${esc(TX.hint)}</button><span id="clhn"></span></div>`}</div>`;
  }

  function mount(onSolved) {
    const w = document.getElementById('clw');
    if (!w) return;
    let flash = -1, ht = null;
    const save = () => { ls.set(K_ROT, JSON.stringify(rot)); ls.set(K_LOCK, JSON.stringify(lock)); };
    const draw = () => {
      const st = analyze();
      w.innerHTML = svg(st, flash);
      const f = document.getElementById('clf'), b = document.getElementById('clb');
      if (f) f.textContent = `${st.count}/${N}`;
      if (b) b.style.width = (st.count / N * 100) + '%';
      if (st.solved) {
        ls.set(K_OK, '1'); clearInterval(ht);
        setTimeout(() => {
          const box = document.getElementById('cal');
          if (box) box.innerHTML = `<div class="lbl">${esc(TX.head)}</div>` + doneHTML();
          if (onSolved) onSolved();
        }, 900);
      }
      return st;
    };
    const turn = i => {
      if (lock[i] || solved()) return;
      if (!ls.get(K_T0)) ls.set(K_T0, String(Date.now()));
      rot[i] = (rot[i] + 1) % 4; flash = i; save(); draw();
    };
    w.addEventListener('click', e => { const g = e.target.closest('[data-i]'); if (g) turn(+g.dataset.i); });
    w.addEventListener('keydown', e => {
      const g = e.target.closest('[data-i]');
      if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const i = +g.dataset.i; turn(i); const n = w.querySelector(`[data-i="${i}"]`); if (n) n.focus(); }
    });
    // CORE ASSIST: через 5 минут после первого касания, дальше - раз в минуту; фиксирует один неверный сегмент
    const hb = document.getElementById('clh'), hn = document.getElementById('clhn');
    const tick = () => {
      const t0 = +ls.get(K_T0) || 0, last = +ls.get(K_H) || 0, now = Date.now();
      const ready = t0 ? Math.max(t0 + HINT_AFTER, last + HINT_GAP) : Infinity;
      hb.disabled = now < ready;
      if (now < ready && t0) { const s = Math.ceil((ready - now) / 1000); hb.textContent = `${TX.hint_wait} ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
      else hb.textContent = TX.hint;
    };
    hb.addEventListener('click', () => {
      const wrong = [];
      for (let i = 0; i < N; i++) if (!lock[i] && cur(i) !== G.mask[i]) wrong.push(i);
      if (!wrong.length) return;
      const i = wrong[Math.floor(Math.random() * wrong.length)];
      rot[i] = 0; lock[i] = true; flash = i; save();
      ls.set(K_H, String(Date.now()));
      hn.textContent = TX.hint_note;
      draw(); tick();
    });
    draw(); tick();
    ht = setInterval(() => { if (!document.body.contains(hb)) clearInterval(ht); else tick(); }, 1000);
  }

  // для прогона: сколько касаний нужно каждому сегменту до решения генератора
  const taps = () => G.mask.map((m, i) => straight(m) ? (2 - rot[i] % 2) % 2 : (4 - rot[i]) % 4);

  return { block, mount, solved, taps, N };
})();
