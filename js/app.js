'use strict';
// PROJECT K - Control Center. Маршруты: # (главный), #subject, #arsenal, #missions, #missions/01..03, #log; FINAL - final/index.html

const $app = document.getElementById('app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let timer = null;

// ---------- шифр миссий: награда зашифрована кодом (AES-GCM, ключ PBKDF2), кодов в исходниках нет ----------
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const hasPayload = m => !!(window.PK_PAYLOAD && window.PK_PAYLOAD[m]);
async function unlock(m, input) {
  const P = window.PK_PAYLOAD && window.PK_PAYLOAD[m];
  if (!P) throw new Error('no payload');
  const code = PK.norm(m, input);
  if (!code) throw new Error('empty');
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(P.salt), iterations: P.it, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(P.iv) }, key, b64(P.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

// ---------- общие куски ----------
const LOCK_SVG = '<svg viewBox="0 0 60 70" width="60" height="70" aria-hidden="true"><path d="M30 2 L56 16 L56 54 L30 68 L4 54 L4 16 Z" fill="none" stroke="#8FE6F2" stroke-width="2.5"/><rect x="20" y="32" width="20" height="16" rx="2" fill="#8FE6F2"/><path d="M24 32 V26 a6 6 0 0 1 12 0 V32" fill="none" stroke="#8FE6F2" stroke-width="3"/></svg>';
const BACK_SVG = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M14 3 L5 10 L14 17" fill="none" stroke="#39D0E6" stroke-width="3"/></svg>';
const NAV = [['SUBJECT', '#subject'], ['ARSENAL', '#arsenal'], ['MISSIONS', '#missions'], ['LOG', '#log'], ['FINAL', null]];

function shell(title, active, body) {
  const nav = NAV.map(([n, h]) => `<li><a href="${h || PK.keep('final/index.html')}"${n === active ? ' class="on" aria-current="page"' : ''}>${n}</a></li>`).join('');
  return `<div class="shell"><header class="sh-head"><h1>${esc(title)}</h1><div class="sh-ind"><i></i></div></header>
<div class="sh-body"><a class="back" href="#">${BACK_SVG}PROFILE</a>
<nav class="sh-nav" aria-label="Разделы"><div class="rail"></div><ul>${nav}</ul></nav>
<main class="sh-main">${body}</main></div></div>`;
}
const pending = (a, b) => `<div class="pending"><b>${a}</b><span>${b}</span></div>`;
const STANDBY = () => pending('ACCESS PENDING', 'SYSTEM STANDBY · ACTIVATION 31.12.2026');

// ---------- ГЛАВНЫЙ: Control Center (реф. 8) ----------
function hud(S) {
  const next = S.standby ? '31.12' : (['01', '02', '03'].find(k => S.m[k] === 'locked') ? PK.MISSIONS[['01', '02', '03'].find(k => S.m[k] === 'locked')].short : (S.final ? 'FINAL' : '07.01'));
  const top = S.standby ? 'SYSTEM STANDBY' : 'ENERGY CORE: CONNECTED';
  const bot = S.standby ? 'ACTIVATION 31.12.2026' : 'ACCESS LEVEL ' + S.level;
  const day = S.standby ? '--' : String(S.day).padStart(2, '0');
  return `<svg viewBox="0 0 520 520" role="img" aria-label="${top}, ${bot}">
<path d="M 20 60 L 20 20 L 60 20" fill="none" stroke="#39D0E6" stroke-width="2"/><path d="M 460 20 L 500 20 L 500 60" fill="none" stroke="#39D0E6" stroke-width="2"/>
<path d="M 20 460 L 20 500 L 60 500" fill="none" stroke="#39D0E6" stroke-width="2"/><path d="M 460 500 L 500 500 L 500 460" fill="none" stroke="#39D0E6" stroke-width="2"/>
<g class="spin"><circle cx="260" cy="260" r="236" fill="none" stroke="#39D0E6" stroke-opacity="0.7" stroke-width="10" stroke-dasharray="1.5 22.2"/></g>
<circle cx="260" cy="260" r="222" fill="none" stroke="#39D0E6" stroke-opacity="0.5" stroke-width="1"/>
<g class="spin-r"><circle cx="260" cy="260" r="204" fill="none" stroke="#2B6FE0" stroke-width="14" stroke-dasharray="46 18"/>
<circle cx="260" cy="260" r="204" fill="none" stroke="#E0243F" stroke-width="14" stroke-dasharray="30 610" stroke-dashoffset="-40"/>
<circle cx="260" cy="260" r="204" fill="none" stroke="#E0243F" stroke-width="14" stroke-dasharray="30 610" stroke-dashoffset="-680"/></g>
<circle cx="260" cy="260" r="180" fill="none" stroke="#39D0E6" stroke-opacity="0.4" stroke-width="1"/>
<circle cx="260" cy="260" r="130" fill="rgba(57,208,230,0.06)" stroke="#39D0E6" stroke-width="1.5"/>
<ellipse cx="260" cy="260" rx="130" ry="44" fill="none" stroke="#39D0E6" stroke-opacity="0.6"/><ellipse cx="260" cy="260" rx="130" ry="92" fill="none" stroke="#39D0E6" stroke-opacity="0.4"/>
<ellipse cx="260" cy="260" rx="44" ry="130" fill="none" stroke="#39D0E6" stroke-opacity="0.6"/><ellipse cx="260" cy="260" rx="92" ry="130" fill="none" stroke="#39D0E6" stroke-opacity="0.4"/>
<line x1="100" y1="260" x2="420" y2="260" stroke="#39D0E6" stroke-opacity="0.5"/><line x1="260" y1="100" x2="260" y2="420" stroke="#39D0E6" stroke-opacity="0.5"/>
<g class="sweep"><line x1="260" y1="260" x2="352" y2="168" stroke="#8FE6F2" stroke-width="2"/></g>
<circle cx="260" cy="260" r="9" fill="#8FE6F2"/><circle cx="260" cy="260" r="18" fill="none" stroke="#8FE6F2" stroke-width="1.5"/>
<text x="260" y="112" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="#8FE6F2" letter-spacing="2">${top}</text>
<text x="260" y="420" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13" fill="#E0243F" letter-spacing="2">${bot}</text>
<text x="112" y="250" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#B6C7D6">DAY: ${day}/08</text>
<text x="408" y="250" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#B6C7D6">NEXT: ${next}</text></svg>`;
}

// Сообщения CORE на главном по дням (день 1 = 31.12): текст всегда, голос - если есть файл audio/dДДММ.mp3
const CORE_DAY = { 2: '01.01', 6: '05.01', 8: '07.01' };
function coreNote(S) {
  const k = CORE_DAY[S.day], t = k && PK.TX && PK.TX.core && PK.TX.core[k];
  return t ? `<div class="tx core-note"><div class="tx-h"><span class="tx-dot"></span>CORE · ${k}</div><div class="tx-text">${esc(t)}</div></div>` : '';
}

function alertBox(S) {
  const TRI = c => `<svg viewBox="0 0 40 36" width="40" height="36" aria-hidden="true"><path d="M20 2 L38 34 L2 34 Z" fill="none" stroke="${c}" stroke-width="2.5"/><line x1="20" y1="13" x2="20" y2="24" stroke="${c}" stroke-width="3"/><circle cx="20" cy="29" r="1.8" fill="${c}"/></svg>`;
  if (S.standby) return `<div class="alert info">${TRI('#39D0E6')}<div><div class="t">SYSTEM STANDBY</div><div class="b">ACTIVATION 31.12.2026</div></div></div>`;
  if (S.day === 1) return `<div class="alert">${TRI('#E0243F')}<div><div class="t">CRITICAL ALERT</div><div class="b">NEW LEGO TECHNIC SET DETECTED<br>SECTOR: LIVING ROOM<br>RESISTANCE: FUTILE</div></div></div>`;
  if (S.day === 2) return `<div class="alert">${TRI('#E0243F')}<div><div class="t">ANOMALY DETECTED</div><div class="b">SECTOR: ENERGY CORE<br>STATUS: MONITORING</div></div></div>`;
  const [, code, op, task] = PK.ROADMAP[S.day - 1];
  const hot = code !== '—';
  return `<div class="alert${hot ? '' : ' info'}">${TRI(hot ? '#E0243F' : '#39D0E6')}<div><div class="t">${hot ? esc(code) + ' · ' : ''}${esc(op)}</div><div class="b">${esc(task)}</div></div></div>`;
}

function main(S) {
  const bar = (label, st) => {
    const p = st === 'done' ? 100 : st === 'active' ? 50 : 0;
    const c = st === 'done' ? '#39D0E6' : '#2B6FE0';
    return `<div class="bar-row"><div class="bar-lab"><span>${label}</span><span>${p}%</span></div><div class="bar"><i style="width:${p}%;background:${c}"></i></div></div>`;
  };
  const shades = ['#39D0E6', '#2FA9BD', '#248595', '#1C6B78'];
  let cells = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
    let bg = '#0F2A42';
    if (!S.standby && c + 1 < S.day) bg = shades[(r + c) % 4];
    else if (!S.standby && c + 1 === S.day) bg = r % 2 === 0 ? '#8FE6F2' : '#39D0E6';
    else if (c === 7) bg = '#3A1520';
    cells += `<i style="background:${bg}"></i>`;
  }
  const labs = ['31', '01', '02', '03', '04', '05', '06', '07'].map((d, i) => `<span${!S.standby && i + 1 === S.day ? ' class="now"' : ''}>${d}</span>`).join('');
  const H = [10, 18, 26, 14, 32, 40, 22, 12, 28, 36, 20, 16, 30, 42, 24, 10, 18, 34, 26, 14, 38, 30, 20, 12, 22, 40, 28, 16, 34, 24, 12, 20, 30, 18, 36, 26, 14, 28, 40, 22, 16, 32, 20, 10, 26, 18, 12, 8];
  const eq = H.map((h, i) => `<i class="${i % 9 === 4 ? 'r' : ''}" style="height:${h}px;animation-delay:${(i * 137 % 1600) / 1000}s"></i>`).join('');
  return `<div class="cc${S.standby ? ' standby' : ''}">
<header class="cc-top"><span class="meta">SUBJECT: KIRILL · LINK: ${S.standby ? 'STANDBY' : 'STABLE'}</span><div class="cc-tab">PROJECT K // CONTROL CENTER v1.0</div><span class="meta" id="idk">ID K-0107</span></header>
<div class="cc-grid">
 <section class="panel p-left" aria-label="Система">
  <div class="blk"><div class="h big">SYSTEM OVERVIEW</div><div class="small">STATUS: ${S.standby ? 'STANDBY' : 'ONLINE'}<br>CORE_TEMPERATURE: 36.6°C<br>MODE: HOLIDAY</div></div>
  <div class="blk" style="gap:10px"><div class="h">MISSION PROGRESS</div>
   ${bar('ACTIVATION', S.standby ? 'locked' : 'done')}${bar('THE ENERGY CORE', S.m['01'])}${bar('ENGINEER', S.m['02'])}${bar('CREATOR', S.m['03'])}</div>
  <div class="blk"><div class="h">8-DAY TIMELINE</div><div class="tl">${cells}</div><div class="tl-lab">${labs}</div></div>
  <div class="blk"><div class="h">DATA STREAM // HEX</div><div class="hex">0x4B 0x49 0x52 0x49 0x4C 0x4C<br>0x50 0x52 0x4F 0x4A 0x45 0x43 0x54<br>0x30 0x37 0x2E 0x30 0x31<br>0x4B 0x2D 0x30 0x31 0x30 0x37</div></div>
 </section>
 <section class="cc-center" aria-label="Энергоблок">
  <div class="hud">${hud(S)}</div>
  <div class="eq-wrap"><div class="eq-lab">DATA STREAM THROUGHPUT</div><div class="eq">${eq}</div></div>
 </section>
 <section class="panel p-right" aria-label="Оповещения">
  ${S.standby ? '' : '<div id="txv" class="tx-slot" hidden></div>'}
  ${CORE_DAY[S.day] ? '<div id="txa" class="tx-slot" hidden></div>' + coreNote(S) : ''}
  <div class="h big">ALERTS</div>
  ${alertBox(S)}
  <div class="blk"><div class="h">SUBJECT TELEMETRY</div>
   <svg class="tele" viewBox="0 0 300 80" aria-hidden="true"><line x1="0" y1="40" x2="300" y2="40" stroke="#1D3A55"/>
   <path d="M0 40 C 25 5, 50 5, 75 40 S 125 75, 150 40 S 200 5, 225 40 S 275 75, 300 40" fill="none" stroke="#F2A93B" stroke-width="2"/>
   <path d="M0 40 C 18 20, 37 20, 56 40 S 94 60, 112 40 S 150 20, 168 40 S 206 60, 225 40 S 262 20, 300 40" fill="none" stroke="#2B6FE0" stroke-width="2"/></svg>
   <div class="bar-lab"><span>CURIOSITY: 98%</span><span>FUN: +4.2 dB</span></div></div>
  <div class="blk"><div class="h">FINAL BOX DIAGNOSTICS</div>
   <div style="display:flex;gap:16px;align-items:center">
    <svg viewBox="0 0 110 110" width="110" height="110" aria-hidden="true"><path d="M55 8 L98 30 L98 78 L55 100 L12 78 L12 30 Z" fill="none" stroke="#39D0E6" stroke-width="1.5"/><path d="M12 30 L55 52 L98 30 M55 52 L55 100" fill="none" stroke="#39D0E6" stroke-width="1.5"/><path d="M12 78 L55 56 L98 78 M55 8 L55 56" fill="none" stroke="#39D0E6" stroke-opacity="0.35" stroke-dasharray="3 3"/></svg>
    <div class="small" style="font-size:10px;line-height:1.7">STATUS: ${S.final ? '<span class="cyl">UNLOCK AUTHORIZED</span>' : '<span class="red">LOCKED</span>'}<br>KEY: REQUIRED<br>CONTENTS: CLASSIFIED</div></div></div>
  <div class="tminus">UNLOCK: 07.01.2027<br>T-MINUS <b id="tm">${PK.tminus(PK.D.fin)}</b></div>
 </section>
</div>
<a class="enter${S.standby ? ' off' : ''}" href="#missions">${S.standby ? 'ACCESS PENDING' : 'ENTER PROJECT'}<span>${S.standby ? 'ACTIVATION 31.12.2026' : 'SECURE CONNECTION ESTABLISHED'}</span></a>
</div>`;
}

// ---------- MISSIONS (реф. 9) ----------
const ART = {
  '01': `<svg class="art" viewBox="0 0 622 420" role="img" aria-label="План лаборатории с отметкой цели миссии">
<rect x="40" y="40" width="540" height="330" fill="none" stroke="#39D0E6" stroke-opacity="0.8" stroke-width="3"/>
<line x1="270" y1="40" x2="270" y2="230" stroke="#39D0E6" stroke-opacity="0.8" stroke-width="3"/><line x1="40" y1="230" x2="210" y2="230" stroke="#39D0E6" stroke-opacity="0.8" stroke-width="3"/>
<line x1="270" y1="230" x2="420" y2="230" stroke="#39D0E6" stroke-opacity="0.8" stroke-width="3"/><line x1="420" y1="230" x2="420" y2="370" stroke="#39D0E6" stroke-opacity="0.8" stroke-width="3"/>
<text x="155" y="140" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="#5FA8C0">SECTOR A</text><text x="425" y="140" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="#5FA8C0">SECTOR B</text>
<text x="230" y="305" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="#5FA8C0">SECTOR C</text><text x="500" y="305" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="#5FA8C0">SECTOR D</text>
<circle cx="455" cy="95" r="26" fill="none" stroke="#E0243F" stroke-width="2"/><circle cx="455" cy="95" r="42" fill="none" stroke="#E0243F" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="4 4"/>
<text x="455" y="100" text-anchor="middle" font-family="Exo 2, sans-serif" font-weight="700" font-size="16" fill="#E0243F">?</text></svg>`,
  '02': `<svg class="art" viewBox="0 0 622 420" role="img" aria-label="Чертёж PROJECT KEY">
<g fill="none" stroke="#39D0E6" stroke-opacity="0.18">${Array.from({ length: 15 }, (_, i) => `<line x1="${i * 44}" y1="0" x2="${i * 44}" y2="420"/>`).join('')}${Array.from({ length: 10 }, (_, i) => `<line x1="0" y1="${i * 44}" x2="622" y2="${i * 44}"/>`).join('')}</g>
<g fill="none" stroke="#8FE6F2" stroke-width="2"><circle cx="230" cy="200" r="120"/><circle cx="230" cy="200" r="60"/></g>
<g fill="none" stroke="#39D0E6" stroke-width="1.5">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<rect x="223" y="96" width="14" height="26" rx="3" transform="rotate(${a} 230 200)"/>`).join('')}</g>
<g fill="none" stroke="#39D0E6" stroke-dasharray="5 4"><circle cx="230" cy="200" r="52"/><circle cx="230" cy="200" r="20"/></g>
<text x="230" y="222" text-anchor="middle" font-family="Cinzel, serif" font-weight="700" font-size="56" fill="none" stroke="#8FE6F2" stroke-width="1.5">K</text>
<line x1="90" y1="200" x2="370" y2="200" stroke="#F2A93B" stroke-dasharray="14 4 2 4"/>
<rect x="420" y="170" width="160" height="32" fill="rgba(57,208,230,0.08)" stroke="#8FE6F2" stroke-width="2"/><rect x="487" y="190" width="27" height="9" fill="none" stroke="#F2A93B" stroke-width="1.5"/>
<rect x="465" y="173" width="70" height="3" fill="none" stroke="#F2A93B" stroke-width="1.5"/><text x="420" y="160" font-family="JetBrains Mono, monospace" font-size="12" fill="#F2A93B">SECTION A-A</text>
<text x="500" y="250" text-anchor="middle" font-family="Exo 2, sans-serif" font-weight="700" font-size="26" fill="#E0243F">???</text></svg>`,
  '03': `<svg class="art" viewBox="0 0 622 420" role="img" aria-label="Печать ключа слоями с двумя паузами">
<path d="M311 40 L351 80 L333 80 L333 110 L289 110 L289 80 L271 80 Z" fill="none" stroke="#8FE6F2" stroke-width="2"/>
<line x1="311" y1="110" x2="311" y2="128" stroke="#8FE6F2" stroke-width="2"/>
${Array.from({ length: 14 }, (_, i) => { const y = 330 - i * 14; const amb = i === 4 || i === 11; return `<rect x="171" y="${y}" width="280" height="9" fill="${amb ? 'rgba(242,169,59,0.25)' : 'rgba(57,208,230,0.12)'}" stroke="${amb ? '#F2A93B' : '#39D0E6'}" stroke-width="${amb ? 2 : 1}"/>`; }).join('')}
<text x="470" y="279" font-family="JetBrains Mono, monospace" font-size="12" fill="#F2A93B">PAUSE · COMPONENT 01</text>
<text x="470" y="181" font-family="JetBrains Mono, monospace" font-size="12" fill="#F2A93B">PAUSE · COMPONENT 02</text>
<line x1="120" y1="350" x2="502" y2="350" stroke="#39D0E6" stroke-width="3"/></svg>`,
};

function missions(S) {
  if (S.standby) return shell('MISSIONS', 'MISSIONS', STANDBY());
  const keys = ['01', '02', '03'];
  const sel = [...keys].reverse().find(k => S.m[k] !== 'locked') || '01';
  const order = [sel, ...keys.filter(k => k > sel), ...keys.filter(k => k < sel)];
  const cards = order.map((k, i) => {
    const M = PK.MISSIONS[k], st = S.m[k];
    if (i === 0) {
      const btn = st === 'locked'
        ? `<span class="btn" style="background:#2A7F92;cursor:default">LOCKED</span>`
        : `<a class="btn" href="#missions/${k}">${st === 'done' ? 'OPEN' : 'START'}</a>`;
      return `<div class="card big">${st === 'done' ? '<span class="stamp">COMPLETE</span>' : ''}<div style="${st === 'locked' ? 'opacity:.35;filter:blur(1.5px)' : ''};height:100%">${ART[k]}</div>${btn}</div>`;
    }
    if (st === 'locked') return `<div class="card lock">${LOCK_SVG}<div><div class="lt">LOCKED</div><div class="ls">MISSION ${k} · ${M.title} · ${M.short}</div></div></div>`;
    const icon = st === 'done' ? '<path d="M18 36 L27 45 L43 26" fill="none" stroke="#8FE6F2" stroke-width="3.5"/>' : '<path d="M24 24 L42 35 L24 46 Z" fill="#8FE6F2"/>';
    return `<a class="card lock open-small" href="#missions/${k}" style="border-color:#39D0E6"><svg viewBox="0 0 60 70" width="60" height="70" aria-hidden="true"><path d="M30 2 L56 16 L56 54 L30 68 L4 54 L4 16 Z" fill="none" stroke="#8FE6F2" stroke-width="2.5"/>${icon}</svg><div><div class="lt">${st === 'done' ? 'COMPLETE' : 'ACTIVE'}</div><div class="ls">MISSION ${k} · ${M.title} · ${M.short}</div></div></a>`;
  }).join('');
  const M = PK.MISSIONS[sel];
  const sec = order.slice(0, 2).map((k, i) => `<span style="left:${i === 0 ? 475 : 835}px">SECTOR: ${PK.MISSIONS[k].sector}</span>`).join('');
  return shell('MISSIONS', 'MISSIONS', `
<div class="sec-labs">${sec}</div><div class="sec-line"></div>
<div class="cards">${cards}</div>
<div class="cap"><div class="bar4"></div><div><div class="c1"><b>MISSION ${sel}:</b> <span>${M.title}</span></div><div class="c2">${esc(M.task)} · ${M.short}</div></div></div>`);
}

function missionDoc(S, k) {
  const M = PK.MISSIONS[k];
  if (!M) return missions(S);
  if (S.standby) return shell('MISSION ' + k, 'MISSIONS', STANDBY());
  if (S.m[k] === 'locked') return shell('MISSION ' + k, 'MISSIONS', pending('LOCKED', `MISSION ${k} · ${M.title} · OPEN ${M.date}`));
  const tasks = M.tasks.map((t, i) => {
    const id = `pk_t_${k}_${i}`;
    return `<li data-id="${id}" class="${localStorage.getItem(id) ? 'ok' : ''}" role="checkbox" aria-checked="${!!localStorage.getItem(id)}" tabindex="0"><i></i><span>${esc(t)}</span></li>`;
  }).join('');
  let extra = '';
  if (k === '01') extra = codeBox('SYNC CODE', 'numeric', '····', 'SYNC CODE с карточки компонента') + '<div id="calslot"></div><div id="m01r"></div>';
  if (k === '02') extra = codeBox('ACCESS CODE', 'numeric', '······', 'Код доступа');
  if (k === '03') extra = `<div class="code" id="file"><div class="lbl" style="border:none;padding:0">FILE · PROJECT KEY</div><div class="res" id="fr">${S.solved2 ? 'DECRYPTING…' : 'LOCKED · MISSION 02 REQUIRED'}</div></div>`
    + codeBox('MESSAGE FROM LAYERS', 'text', 'СООБЩЕНИЕ ИЗ СЛОЁВ', 'Сообщение из слоёв ключа', !hasPayload('03'));
  return shell('MISSION ' + k, 'MISSIONS', `<article class="doc">
<div class="doc-h"><div><div class="k">PROJECT K · MISSION BRIEF · ${k}/03</div><div class="t">MISSION ${k}</div><div class="s">${M.title}</div></div>
<div class="fields"><span>OPEN</span><span>${M.date}</span><span>CLEARANCE</span><span>LEVEL 01</span><span>TIME</span><span>${esc(M.time)}</span></div></div>
<div id="tx" class="tx-slot" hidden></div>
<div class="lbl">BRIEFING</div><div class="para">${esc(M.briefing)}</div>
<div class="lbl">OBJECTIVES</div><ul class="tasks">${tasks}</ul>
${M.inside ? `<div class="env"><div class="lbl">IN THIS ENVELOPE</div>${esc(M.inside)}</div>` : ''}
${M.note ? `<div class="note">${esc(M.note)}</div>` : ''}
${extra}
<div class="reward"><div><div class="lbl" style="border:none;padding:0">REWARD</div><b>${esc(M.reward)}</b></div><a href="#missions" class="lbl" style="border:none">‹ ALL MISSIONS</a></div>
</article>`);
}

function grantedHTML(p) {
  const file = p.file ? ' · ' + (p.href ? `<a href="${esc(p.href)}" download>DOWNLOAD ${esc(p.file)}</a>` : esc(p.file)) : '';
  return `<div class="granted"><b>${esc(p.status)}</b>${esc(p.title)}${file}</div>`
    + (p.audio ? '<div id="txr" class="tx-slot" hidden></div>' : '')
    + (p.msg ? `<div class="para granted-msg">${esc(p.msg)}</div>` : '');
}
// награда в блок: голос (если есть) зашифрован вместе с наградой и проигрывается из памяти, отдельным файлом не лежит
function showGranted(box, p) {
  box.innerHTML = grantedHTML(p);
  if (p.audio && /^data:audio\/mpeg;base64,/.test(p.audio)) {
    const bin = b64(p.audio.split(',')[1]);
    mountMedia('audio', URL.createObjectURL(new Blob([bin], { type: 'audio/mpeg' })), 'txr', p.audioTitle || 'CORE TRANSMISSION');
  }
}

function codeBox(label, mode, ph, aria, waiting = false) {
  const msg = typeof waiting === 'string' ? waiting : 'AWAITING KEY FABRICATION';
  return `<div class="code" id="code"><div class="lbl" style="border:none;padding:0">${label}</div>
<form id="cf" autocomplete="off"><input id="ci" inputmode="${mode}" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="64"
 aria-label="${aria}" placeholder="${ph}"${waiting ? ' disabled' : ''} class="${mode === 'text' ? 'txt-in' : ''}"><button class="btn inl" type="submit"${waiting ? ' disabled' : ''}>SUBMIT</button></form>
<div class="res${waiting ? ' wait' : ''}" id="cr" role="status">${waiting ? esc(msg) : ''}</div></div>`;
}
// MISSION 01: реактор → SYNC CODE → калибровка подключает найденный компонент к ядру → награда (порядок 05.12).
// Миссия засчитана (pk_m01) только после калибровки; принятый, но не откалиброванный код - pk_m01_pending.
function wire01(box) {
  const C = PK.TX.cal || {}, slot = document.getElementById('calslot'), rew = document.getElementById('m01r');
  const head = () => { box.innerHTML = `<div class="granted"><b>${esc(C.accepted)}</b>${esc(CAL.solved() ? C.accepted_done : C.accepted_sub)}</div>`; };
  const finish = (code, p) => {
    localStorage.setItem('pk_m01', code); localStorage.removeItem('pk_m01_pending'); head();
    rew.className = 'code'; showGranted(rew, p);
  };
  const calibrate = (code, p) => {
    head();
    if (CAL.solved()) { slot.innerHTML = CAL.block(true); finish(code, p); return; }
    localStorage.setItem('pk_m01_pending', code);
    slot.innerHTML = CAL.block(false);
    CAL.mount(() => finish(code, p));
  };
  const saved = localStorage.getItem('pk_m01') || localStorage.getItem('pk_m01_pending');
  if (saved) unlock('01', saved).then(p => calibrate(saved, p)).catch(() => { localStorage.removeItem('pk_m01'); localStorage.removeItem('pk_m01_pending'); });
  const f = document.getElementById('cf'), inp = document.getElementById('ci'), out = document.getElementById('cr');
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (!inp.value.trim()) return;
    out.className = 'res'; out.textContent = 'VERIFYING…';
    try {
      const p = await unlock('01', inp.value);
      calibrate(PK.norm('01', inp.value), p);
      slot.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      out.className = 'res bad'; out.textContent = 'ACCESS DENIED · CODE REJECTED';
      inp.select();
    }
  });
}

// поле кода миссии: верный код расшифровывает награду, код запоминается (миссия засчитана)
function wireCode(k) {
  const box = document.getElementById('code');
  if (!box) return;
  if (k === '01') return wire01(box);
  const saved = localStorage.getItem('pk_m' + k);
  if (saved) unlock(k, saved).then(p => showGranted(box, p)).catch(() => localStorage.removeItem('pk_m' + k));
  const f = document.getElementById('cf'), inp = document.getElementById('ci'), out = document.getElementById('cr');
  if (k === '02') inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, ''); });
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (inp.disabled || !inp.value.trim()) return;
    out.className = 'res'; out.textContent = 'VERIFYING…';
    try {
      const p = await unlock(k, inp.value);
      localStorage.setItem('pk_m' + k, PK.norm(k, inp.value));
      showGranted(box, p);
      if (k === '02') wireFile();
    } catch (err) {
      out.className = 'res bad'; out.textContent = 'ACCESS DENIED · CODE REJECTED';
      inp.select();
    }
  });
}

function wireFile() {
  const saved = localStorage.getItem('pk_m02'), file = document.getElementById('file');
  if (!saved || !file) return;
  unlock('02', saved).then(p => { file.innerHTML = '<div class="lbl" style="border:none;padding:0">FILE · PROJECT KEY</div>' + grantedHTML(p); })
    .catch(() => { const fr = document.getElementById('fr'); if (fr) fr.textContent = 'LOCKED · MISSION 02 REQUIRED'; });
}

function wireMission(k) {
  document.querySelectorAll('.tasks li').forEach(li => {
    const tog = () => {
      const on = !li.classList.contains('ok');
      li.classList.toggle('ok', on); li.setAttribute('aria-checked', on);
      on ? localStorage.setItem(li.dataset.id, '1') : localStorage.removeItem(li.dataset.id);
    };
    li.addEventListener('click', tog);
    li.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tog(); } });
  });
  wireCode(k);
  if (k === '03') wireFile();
}

// ---------- голос и видео CORE: блок появляется, только если файл есть (HEAD) ----------
const PLAY = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3 L17 10 L5 17 Z" fill="currentColor"/></svg>';
const PAUSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="3" width="4.5" height="14" fill="currentColor"/><rect x="11.5" y="3" width="4.5" height="14" fill="currentColor"/></svg>';
const mmss = s => isFinite(s) ? String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '--:--';
async function exists(url) {
  if (url.startsWith('blob:')) return true;
  try { const r = await fetch(url, { method: 'HEAD', cache: 'no-store' }); return r.ok; } catch (e) { return false; }
}
async function mountMedia(kind, url, slotId, title) {
  const slot = document.getElementById(slotId);
  if (!slot || !(await exists(url)) || !document.body.contains(slot)) return;
  const tag = kind === 'video'
    ? `<div class="tx-vid"><video playsinline preload="metadata" src="${url}"></video><button class="tx-big" type="button" aria-label="Смотреть">${PLAY}</button></div>`
    : `<audio preload="metadata" src="${url}"></audio>`;
  slot.innerHTML = `<div class="tx"><div class="tx-h"><span class="tx-dot"></span>${title}</div>${tag}
<div class="tx-row"><button class="tx-btn" type="button" aria-label="Воспроизвести">${PLAY}</button>
<div class="tx-bar" role="slider" aria-label="Перемотка" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0"><i></i></div><span class="tx-t">00:00</span></div></div>`;
  slot.hidden = false;
  const el = slot.querySelector(kind), btn = slot.querySelector('.tx-btn'), big = slot.querySelector('.tx-big');
  const bar = slot.querySelector('.tx-bar'), fill = bar.querySelector('i'), tt = slot.querySelector('.tx-t');
  const sync = () => {
    const d = el.duration, c = el.currentTime, p = d ? c / d * 100 : 0;
    fill.style.width = p + '%'; bar.setAttribute('aria-valuenow', Math.round(p));
    tt.textContent = el.paused && !c ? mmss(d) : mmss(c);
    const ico = el.paused ? PLAY : PAUSE;
    if (btn.dataset.s !== String(el.paused)) { btn.innerHTML = ico; btn.dataset.s = String(el.paused); btn.setAttribute('aria-label', el.paused ? 'Воспроизвести' : 'Пауза'); }
    if (big) big.hidden = !el.paused;
    slot.querySelector('.tx').classList.toggle('on', !el.paused);
  };
  const toggle = () => { el.paused ? el.play().catch(() => {}) : el.pause(); };
  btn.addEventListener('click', toggle);
  if (big) big.addEventListener('click', toggle);
  if (kind === 'video') el.addEventListener('click', toggle);
  const seek = x => { const r = bar.getBoundingClientRect(); if (el.duration) el.currentTime = Math.max(0, Math.min(1, (x - r.left) / r.width)) * el.duration; };
  bar.addEventListener('click', e => seek(e.clientX));
  bar.addEventListener('keydown', e => { if (!el.duration) return; if (e.key === 'ArrowRight') el.currentTime += 5; if (e.key === 'ArrowLeft') el.currentTime -= 5; });
  ['timeupdate', 'play', 'pause', 'ended', 'loadedmetadata'].forEach(ev => el.addEventListener(ev, sync));
  sync();
}

// ---------- SUBJECT / ARSENAL / LOG ----------
function subject(S) {
  if (S.standby) return shell('SUBJECT', 'SUBJECT', STANDBY());
  const P = PK.TX.profile, F = P.fields;
  const f = F.map(([a, b, r]) => `<div class="pf"><span>${a}</span><b class="${r ? 'red' : ''}">${b}</b></div>`).join('');
  return shell('SUBJECT', 'SUBJECT', `<article class="doc">
<div class="doc-h"><div><div class="k">PROJECT K · SUBJECT PROFILE · DOC K-02</div><div class="t">KIRILL</div><div class="s">ACTIVE - ENGINEER</div></div>
<div class="fields"><span>ID No.</span><span>K-0107</span><span>DOB</span><span>07/01/<i class="cls">CLASSIFIED</i></span><span>ACCESS LEVEL</span><span>${S.level} · ПОВЫШАЕТСЯ</span></div></div>
<div class="prof">${f}</div>
${P.rows.map(([a, b]) => `<div class="lbl">${a}</div><div class="para">${esc(b)}</div>`).join('')}
<div class="lbl">MISSION QUALIFICATIONS</div>
<div class="para">${esc(P.qual)}</div>
<div class="lbl">THREAT LEVEL</div><div class="note" style="font-size:18px">${esc(P.threat)}</div>
</article>`);
}

function arsenal(S) {
  if (S.standby) return shell('ARSENAL', 'ARSENAL', STANDBY());
  const t = S.t, D = PK.D;
  const chip = (c, s) => `<span class="chip ${c}">${s}</span>`;
  const A = [
    ['ASSET 01/03', 'BUILD', 'ISSUED 31.12.2026', chip('ok', 'ISSUED')],
    ['ASSET 02/03', 'ENGINEER', S.final ? 'ISSUED 07.01.2027' : 'LOCATION: FINAL BOX', S.final ? chip('ok', 'ISSUED') : chip('lk', 'LOCKED')],
    ['ASSET 03/03', 'CREATE', S.final ? 'ISSUED 07.01.2027' : 'LOCATION: FINAL BOX', S.final ? chip('ok', 'ISSUED') : chip('lk', 'LOCKED')],
    ['COMPONENT 01/02', 'MAGNETIC CORE', 'MISSION 01 · 02.01.2027', S.m['01'] === 'done' ? chip('ok', 'FOUND') : chip('wt', 'NOT FOUND')],
    ['COMPONENT 02/02', 'SIGNAL CHIP', 'NFC · NTAG215 · MISSION 02', t >= D.m2 ? chip('ok', 'ISSUED') : chip('wt', 'PENDING')],
    ['PROJECT KEY', 'PROJECT KEY', 'MISSION 03 · 06.01.2027', S.m['03'] === 'done' ? chip('ok', 'AUTHENTICATED') : t >= D.m3 ? chip('wt', 'FABRICATION') : chip('lk', 'NOT FABRICATED')],
  ];
  const cards = A.map(([n, w, d, c]) => `<div class="as"><span class="n">${n}</span><span class="w">${w}</span><span class="d">${d}</span>${c}</div>`).join('');
  return shell('ARSENAL', 'ARSENAL', `<div class="ars">${cards}</div>`);
}

// награды миссий могут менять статусы арсенала: правки приходят только из расшифрованной награды (p.arsenal)
function wireArsenal() {
  ['01', '02', '03'].forEach(k => {
    const saved = localStorage.getItem('pk_m' + k);
    if (!saved || !hasPayload(k)) return;
    unlock(k, saved).then(p => {
      Object.entries(p.arsenal || {}).forEach(([n, v]) => {
        const el = [...document.querySelectorAll('.as')].find(x => x.querySelector('.n').textContent === n);
        if (!el || !Array.isArray(v)) return;
        el.querySelector('.d').textContent = v[0];
        const ch = el.querySelector('.chip');
        if (ch && v[1]) { ch.className = 'chip ok'; ch.textContent = v[1]; }
      });
    }).catch(() => {});
  });
}

function log(S) {
  if (S.standby) return shell('LOG', 'LOG', STANDBY());
  const rows = PK.ROADMAP.map(([d, c, o, t], i) => {
    const st = i + 1 < S.day ? 'DONE' : i + 1 === S.day ? 'TODAY' : '—';
    const note = i === 1 && S.day >= 2 ? '<br><span class="lognote">CORE: ANOMALY DETECTED · SECTOR: ENERGY CORE</span>' : '';
    return `<tr class="${i + 1 === S.day ? 'today' : ''}"><td class="d">${d}</td><td class="c${c.startsWith('M') || c.startsWith('P') ? ' m' : ''}">${c}</td><td class="o">${o}</td><td class="t">${esc(t)}${note}</td><td class="c" style="color:${st === 'DONE' ? '#8FE6F2' : st === 'TODAY' ? '#F2A93B' : '#8FA3B5'}">${st}</td></tr>`;
  }).join('');
  return shell('LOG', 'LOG', `<article class="doc"><div class="doc-h"><div><div class="k">PROJECT K · ROADMAP · MISSION LOG · DOC K-03</div><div class="t">ROADMAP</div><div class="s">31.12.2026 - 07.01.2027</div></div></div>
<table class="log"><thead><tr><th>DATE</th><th>CODE</th><th>OPERATION</th><th>TASK</th><th>STATUS</th></tr></thead><tbody>${rows}</tbody></table></article>`);
}

// ---------- первый вход: INCOMING TRANSMISSION (видео активации) ----------
let introChecked = false;
const INTRO_KEY = 'pk_intro_seen';
async function intro() {
  let seen = false;
  try { seen = !!localStorage.getItem(INTRO_KEY); } catch (e) {}
  const url = PK.media('video/activation.mp4');
  if (seen || !(await exists(url))) return;
  const ov = document.createElement('div');
  ov.className = 'intro';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-label', 'Входящее сообщение CORE');
  ov.innerHTML = `<div class="intro-call">
<svg class="intro-k" viewBox="-120 -120 240 240" aria-hidden="true"><circle r="108" fill="none" stroke="#39D0E6" stroke-width="3"/>
${Array.from({ length: 10 }, (_, i) => `<rect x="-9" y="-82" width="18" height="30" rx="4" transform="rotate(${i * 36})" fill="#39D0E6"/>`).join('')}
<circle r="38" fill="rgba(143,230,242,.18)" stroke="#8FE6F2" stroke-width="2"/><text y="20" text-anchor="middle" font-family="Cinzel, serif" font-weight="700" font-size="58" fill="#E6EEF4">K</text></svg>
<div class="intro-k1">INCOMING TRANSMISSION</div><div class="intro-k2">CORE · PROJECT K</div>
<button class="intro-accept" type="button">TAP TO ACCEPT</button></div>
<div class="intro-play" hidden><video playsinline preload="auto" src="${url}"></video>
<button class="intro-skip" type="button">SKIP</button>
<div class="intro-ctl"><button class="tx-btn intro-pp" type="button" aria-label="Пауза">${PAUSE}</button><div class="tx-bar"><i></i></div></div></div>`;
  document.body.appendChild(ov);
  document.documentElement.classList.add('intro-open');
  const v = ov.querySelector('video'), call = ov.querySelector('.intro-call'), play = ov.querySelector('.intro-play');
  const pp = ov.querySelector('.intro-pp'), fill = ov.querySelector('.tx-bar i');
  const close = () => {
    try { localStorage.setItem(INTRO_KEY, '1'); } catch (e) {}
    v.pause(); ov.remove(); document.documentElement.classList.remove('intro-open');
  };
  ov.querySelector('.intro-accept').addEventListener('click', () => {
    call.hidden = true; play.hidden = false;
    v.play().catch(() => { pp.innerHTML = PLAY; });
  });
  pp.addEventListener('click', () => { v.paused ? v.play().catch(() => {}) : v.pause(); });
  v.addEventListener('click', () => { v.paused ? v.play().catch(() => {}) : v.pause(); });
  ['play', 'pause'].forEach(ev => v.addEventListener(ev, () => { pp.innerHTML = v.paused ? PLAY : PAUSE; pp.setAttribute('aria-label', v.paused ? 'Воспроизвести' : 'Пауза'); }));
  v.addEventListener('timeupdate', () => { if (v.duration) fill.style.width = (v.currentTime / v.duration * 100) + '%'; });
  v.addEventListener('ended', close);
  ov.querySelector('.intro-skip').addEventListener('click', close);
}

// ---------- роутер ----------
function render() {
  clearInterval(timer);
  const S = PK.state();
  const h = location.hash.replace(/^#\/?/, '');
  const [sec, sub] = h.split('/');
  let html, after = null;
  switch (sec) {
    case 'subject': html = subject(S); break;
    case 'arsenal': html = arsenal(S); after = () => { if (!S.standby) wireArsenal(); }; break;
    case 'log': html = log(S); break;
    case 'missions':
      if (sub) { html = missionDoc(S, sub); after = () => { if (!S.standby && S.m[sub] && S.m[sub] !== 'locked') { wireMission(sub); mountMedia('audio', PK.media(`audio/m${sub}.mp3`), 'tx', 'CORE TRANSMISSION'); } }; }
      else html = missions(S);
      break;
    default: html = main(S);
      after = () => {
        timer = setInterval(() => { const e = document.getElementById('tm'); if (e) e.textContent = PK.tminus(PK.D.fin); }, 1000);
        // скрытый вход в настройку уведомлений: 5 касаний за 3 с по «ID K-0107» или по заголовку CONTROL CENTER
        let n = 0, t0 = 0;
        const tap = () => { const t = Date.now(); if (t - t0 > 3000) n = 0; t0 = t; if (++n >= 5) location.href = 'setup.html'; };
        [document.getElementById('idk'), document.querySelector('.cc-top .cc-tab')].forEach(el => el && el.addEventListener('click', tap));
        if (!S.standby) mountMedia('video', PK.media('video/activation.mp4'), 'txv', 'INCOMING TRANSMISSION');
        const cd = CORE_DAY[S.day];
        if (cd) mountMedia('audio', PK.media(`audio/d${cd.replace('.', '')}.mp3`), 'txa', `CORE TRANSMISSION · ${cd}`);
      };
  }
  $app.innerHTML = html;
  if (!introChecked) { introChecked = true; if (!S.standby) intro(); }
  document.title = (sec ? sec.toUpperCase() + ' · ' : '') + 'PROJECT K // CONTROL CENTER';
  window.scrollTo(0, 0);
  if (after) after();
}
window.addEventListener('hashchange', render);
render();
