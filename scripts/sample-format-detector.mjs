#!/usr/bin/env node
/* ==========================================================================
   Nexora — Sunucu Yargıtay Verisi Örnek Format Tanıyıcı
   Kullanım:
     node scripts/sample-format-detector.mjs <ornek-dosya>

   Sunucudan alınan küçük bir örnek dosyanın (JSON, JSONL, CSV) biçimini,
   alan adlarını ve 3-kilit doğrulama alanlarının (verified, published,
   finalized) mevcut olup olmadığını hızlıca raporlar.
   ========================================================================== */

import fs from 'node:fs';
import path from 'node:path';

const filePath = process.argv[2];
if (!filePath) {
  console.log('Kullanım: node scripts/sample-format-detector.mjs <ornek-dosya>');
  process.exit(1);
}

const resolved = path.resolve(filePath);
const ext = path.extname(resolved).toLowerCase();
const raw = fs.readFileSync(resolved, 'utf-8').trim();
const firstLines = raw.split(/\r?\n/).filter(Boolean).slice(0, 5);

const REQUIRED_FIELDS = ['chamber', 'esasNo', 'kararNo', 'kararTarihi', 'summary'];
const LOCK_FIELDS = ['verified', 'published', 'finalized'];

let sampleObj = null;
let detectedFormat = ext || 'unknown';

if (ext === '.json') {
  const parsed = JSON.parse(raw);
  sampleObj = Array.isArray(parsed) ? parsed[0] : parsed;
  detectedFormat = Array.isArray(parsed) ? 'JSON Array' : 'JSON Object';
} else if (ext === '.jsonl' || ext === '.ndjson' || firstLines[0]?.startsWith('{')) {
  sampleObj = JSON.parse(firstLines[0]);
  detectedFormat = 'JSONL (satır başı JSON)';
} else if (ext === '.csv' || firstLines[0]?.includes(',') || firstLines[0]?.includes(';')) {
  const sep = firstLines[0].includes(';') ? ';' : ',';
  const headers = firstLines[0].split(sep).map((h) => h.replace(/^"|"$/g, '').trim());
  sampleObj = Object.fromEntries(headers.map((h) => [h, '(csv sütunu)']));
  detectedFormat = `CSV (ayraç: "${sep}")`;
}

console.log(`Dosya: ${resolved}`);
console.log(`Algılanan Format: ${detectedFormat}`);
console.log(`Örnek Satır Sayısı: ${firstLines.length}`);

if (sampleObj && typeof sampleObj === 'object') {
  const keys = Object.keys(sampleObj);
  console.log(`Bulunan Alanlar (${keys.length}): ${keys.join(', ')}`);
  console.log('Eksik Zorunlu Künye Alanları:', REQUIRED_FIELDS.filter((k) => !keys.includes(k)).join(', ') || 'YOK');
  console.log('Eksik 3-Kilit Alanları:', LOCK_FIELDS.filter((k) => !keys.includes(k)).join(', ') || 'YOK');
} else {
  console.log('Yapısal alan algılanamadı; ham metin veya özel şema olabilir.');
}
