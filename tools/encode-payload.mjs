#!/usr/bin/env node
// Шифрует награду миссии её кодом -> js/payload.js (window.PK_PAYLOAD). Сам код в файлы не пишется.
// Запуск: node tools/encode-payload.mjs <01|02|03> "<код или фраза>" [payload.json]
//   01 - SYNC CODE с карточки компонента (цифры; префикс ARC, пробелы и дефисы игнорируются)
//   02 - код из размеров чертежа (цифры)
//   03 - фраза из слоёв ключа (регистр, Ё/Е, пробелы и знаки игнорируются)
//   payload.json (необязательно): {"status":"...","title":"...","file":"STL","href":"files/<имя>.stl"}
// Остальные миссии в js/payload.js сохраняются как были. Коды - в плане проекта у Марины, не в репозитории.
import { webcrypto as C } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// та же нормализация, что в js/core.js (PK.norm)
const norm = (m, s) => {
  let v = String(s).toUpperCase().replace(/Ё/g, 'Е').replace(/[^0-9A-ZА-Я]/g, '');
  if (m === '01') v = v.replace(/^ARC/, '');
  return v;
};
const DEF = {
  '01': { status: 'CORE SYNCED', title: 'COMPONENT 01 REGISTERED', file: '', href: '' },
  '02': { status: 'ACCESS GRANTED', title: 'PROJECT KEY', file: 'FILE COMPILING', href: '' },
  '03': { status: 'KEY AUTHENTICATED', title: 'FINAL ACCESS 07.01.2027', file: '', href: '' },
};

const [m, raw, pj] = process.argv.slice(2);
if (!DEF[m] || raw === undefined) { console.error('Запуск: node tools/encode-payload.mjs <01|02|03> "<код или фраза>" [payload.json]'); process.exit(1); }
const code = norm(m, raw);
if ((m !== '03' && !/^\d{4,12}$/.test(code)) || (m === '03' && code.length < 4)) {
  console.error('Код миссии 01/02 - 4-12 цифр, фраза миссии 03 - не короче 4 букв/цифр после нормализации'); process.exit(1);
}
const payload = pj ? JSON.parse(fs.readFileSync(pj, 'utf8')) : DEF[m];
const IT = 250000;
const salt = C.getRandomValues(new Uint8Array(16)), iv = C.getRandomValues(new Uint8Array(12));
const base = await C.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
const key = await C.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: IT, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = new Uint8Array(await C.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(payload))));
const b = u => Buffer.from(u).toString('base64');

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js', 'payload.js');
let all = { '01': null, '02': null, '03': null };
if (fs.existsSync(out)) {
  const txt = fs.readFileSync(out, 'utf8');
  const cur = txt.match(/window\.PK_PAYLOAD = (\{[\s\S]*?\});/);
  if (cur) all = { ...all, ...JSON.parse(cur[1]) };
  const old = txt.match(/window\.PK_M02 = (\{[\s\S]*?\});/);        // формат v1.0
  if (old && !all['02']) all['02'] = JSON.parse(old[1]);
}
all[m] = { salt: b(salt), iv: b(iv), it: IT, ct: b(ct) };
fs.writeFileSync(out, '// Награды миссий зашифрованы их кодами (AES-GCM 256, ключ PBKDF2-SHA256). Коды здесь не хранятся.\n' +
  '// null - награда ещё не задана. Пересобрать: node tools/encode-payload.mjs <01|02|03> "<код>"\n' +
  `window.PK_PAYLOAD = ${JSON.stringify(all)};\n`);
console.log('ok ->', out, '· миссия', m);
