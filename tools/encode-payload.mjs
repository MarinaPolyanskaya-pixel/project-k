#!/usr/bin/env node
// Шифрует содержимое MISSION 02 кодом доступа -> js/payload.js. Сам код в файлы не пишется.
// Запуск: node tools/encode-payload.mjs <КОД> [payload.json]
//   payload.json: {"status":"ACCESS GRANTED","title":"PROJECT KEY","file":"STL","href":"files/<имя>.stl"}
// Без payload.json - заглушка FILE COMPILING. Код - в плане проекта (у Марины), не в репозитории.
import { webcrypto as C } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const code = process.argv[2];
if (!/^\d{4,12}$/.test(code || '')) { console.error('Нужен цифровой код: node tools/encode-payload.mjs <КОД> [payload.json]'); process.exit(1); }
const payload = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8'))
  : { status: 'ACCESS GRANTED', title: 'PROJECT KEY', file: 'FILE COMPILING', href: '' };
const IT = 250000;
const salt = C.getRandomValues(new Uint8Array(16)), iv = C.getRandomValues(new Uint8Array(12));
const base = await C.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
const key = await C.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: IT, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = new Uint8Array(await C.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(payload))));
const b = u => Buffer.from(u).toString('base64');
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js', 'payload.js');
fs.writeFileSync(out, `// MISSION 02 - содержимое зашифровано кодом доступа (AES-GCM 256, PBKDF2-SHA256). Код здесь не хранится.\nwindow.PK_M02 = ${JSON.stringify({ salt: b(salt), iv: b(iv), it: IT, ct: b(ct) })};\n`);
console.log('ok ->', out);
