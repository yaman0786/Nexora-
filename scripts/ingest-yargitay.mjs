#!/usr/bin/env node
/* ==========================================================================
   Nexora — 11 Milyon Yargıtay Kararı Akışkan (Streaming) Doğrulama ve İçe Aktarma Aracı
   Kullanım:
     node scripts/ingest-yargitay.mjs ./kararlar.jsonl --out ./data/verified-decisions.jsonl

   Her satırı tek tek okuyarak RAM'i doldurmadan 3 kilidi uygular:
     verified === true && published === true && finalized === true
   Eksik veya doğrulanmamış kayıtları karantina dosyasına ayırır.
   ========================================================================== */

import fs from 'node:fs';
import readline from 'node:readline';
import path from 'node:path';
import { computeContentHash, isDecisionPublishable } from '../server/yargitay-verifier.mjs';

const args = process.argv.slice(2);
const inputPath = args[0];

if (!inputPath) {
  console.log('Kullanım: node scripts/ingest-yargitay.mjs <giris.jsonl> [--out <dogrulanmis.jsonl>] [--quarantine <karantina.jsonl>]');
  process.exit(1);
}

const outIdx = args.indexOf('--out');
const qIdx = args.indexOf('--quarantine');
const outPath = outIdx !== -1 ? args[outIdx + 1] : path.join('data', 'verified-decisions.jsonl');
const quarantinePath = qIdx !== -1 ? args[qIdx + 1] : path.join('data', 'quarantined-decisions.jsonl');

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.mkdirSync(path.dirname(quarantinePath), { recursive: true });

const outStream = fs.createWriteStream(outPath, { encoding: 'utf-8' });
const qStream = fs.createWriteStream(quarantinePath, { encoding: 'utf-8' });
const rl = readline.createInterface({
  input: fs.createReadStream(inputPath, { encoding: 'utf-8' }),
  crlfDelay: Infinity
});

let total = 0;
let accepted = 0;
let quarantined = 0;
const startedAt = Date.now();

for await (const line of rl) {
  const trimmed = line.trim();
  if (!trimmed) continue;
  total += 1;

  let record;
  try {
    record = JSON.parse(trimmed);
  } catch {
    quarantined += 1;
    qStream.write(`${JSON.stringify({ reasons: ['Geçersiz JSON satırı'], raw: trimmed.slice(0, 200) })}\n`);
    continue;
  }

  const check = isDecisionPublishable(record);
  if (!check.allowed) {
    quarantined += 1;
    qStream.write(`${JSON.stringify({ esasNo: record.esasNo || null, kararNo: record.kararNo || null, reasons: check.reasons })}\n`);
    continue;
  }

  const clean = {
    chamber: String(record.chamber).trim(),
    esasNo: String(record.esasNo).trim(),
    kararNo: String(record.kararNo).trim(),
    kararTarihi: String(record.kararTarihi).trim(),
    lawRefs: Array.isArray(record.lawRefs) ? record.lawRefs : [],
    keywords: Array.isArray(record.keywords) ? record.keywords : [],
    agentDomains: Array.isArray(record.agentDomains) ? record.agentDomains : [],
    summary: String(record.summary || '').trim(),
    sourceUrl: record.sourceUrl || null,
    verified: true,
    published: true,
    finalized: true,
    contentHash: computeContentHash(record)
  };
  outStream.write(`${JSON.stringify(clean)}\n`);
  accepted += 1;

  if (total % 100_000 === 0) {
    console.log(`İşlenen: ${total.toLocaleString('tr-TR')} | Kabul: ${accepted.toLocaleString('tr-TR')} | Karantina: ${quarantined.toLocaleString('tr-TR')}`);
  }
}

outStream.end();
qStream.end();

const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
console.log('--- Tamamlandı ---');
console.log(`Toplam satır : ${total.toLocaleString('tr-TR')}`);
console.log(`Doğrulanmış  : ${accepted.toLocaleString('tr-TR')} -> ${outPath}`);
console.log(`Karantina    : ${quarantined.toLocaleString('tr-TR')} -> ${quarantinePath}`);
console.log(`Süre         : ${elapsedSec} sn`);
