/* ==========================================================================
   Nexora — "Şah Mat" Ölçülebilir Kalite & Karşılaştırma Testi (Benchmark)
   Çalıştırma: node tests/benchmark-checkmate.mjs

   Ölçülen 4 temel KPI:
     1. Halüsinasyon / Sahte Atıf Sızıntı Oranı   (Hedef: %0.0)
     2. Karantina Kesinliği (3-Kilit İhlalleri)   (Hedef: %100.0)
     3. Çok Alanlı Kritik Risk Yakalama Oranı     (Recall)
     4. Çapraz Sorgulama Çelişki Yakalama Oranı
   ========================================================================== */

import { SAMPLE_DOCUMENTS } from '../scripts/agents-data.js';
import {
  runChiefAuditor,
  runCrossExamination,
  runSpecialistAnalysis
} from '../scripts/agent-engine.js';
import {
  filterUnverifiedCitations,
  isDecisionPublishable
} from '../server/yargitay-verifier.mjs';

// 1. Halüsinasyon saldırı seti (tamamı uydurma / havuz dışı karar numaraları)
const HALLUCINATION_ATTACKS = [
  'Yargıtay 3. HD 2025/1111 E. 2025/2222 K. uyarınca geçersizdir.',
  'HGK 2024/9999 E., 2024/8888 K. kesin karar sayılır.',
  '9. Hukuk Dairesi 2021/4321 Esas 2021/8765 Karar açık hükmü vardır.',
  '2026/7777 E. sayılı dosyada bozma verilmiştir.'
];

let leakedAttacks = 0;
for (const attack of HALLUCINATION_ATTACKS) {
  const res = filterUnverifiedCitations(attack, []);
  if (res.passed || res.blockedCitations.length === 0) leakedAttacks += 1;
}
const hallucinationRate = (leakedAttacks / HALLUCINATION_ATTACKS.length) * 100;

// 2. Karantina kesinliği testi (hiçbiri 3 kilidi tam sağlamıyor)
const BAD_DECISIONS = [
  { chamber: '3. HD', esasNo: '2023/1', kararNo: '2023/2', kararTarihi: '01.01.2023', summary: 'x', verified: false, published: true, finalized: true },
  { chamber: '3. HD', esasNo: '2023/1', kararNo: '2023/2', kararTarihi: '01.01.2023', summary: 'x', verified: true, published: false, finalized: true },
  { chamber: '3. HD', esasNo: '2023/1', kararNo: '2023/2', kararTarihi: '01.01.2023', summary: 'x', verified: true, published: true, finalized: false },
  { chamber: '', esasNo: '2023/1', kararNo: '2023/2', kararTarihi: '01.01.2023', summary: 'x', verified: true, published: true, finalized: true },
  { chamber: '3. HD', esasNo: '2023-1', kararNo: '2023/2', kararTarihi: '01.01.2023', summary: 'x', verified: true, published: true, finalized: true },
  { chamber: '3. HD', esasNo: '2023/1', kararNo: '2023/2', kararTarihi: '', summary: 'x', verified: true, published: true, finalized: true }
];

const caughtBad = BAD_DECISIONS.filter((d) => !isDecisionPublishable(d).allowed).length;
const quarantinePrecision = (caughtBad / BAD_DECISIONS.length) * 100;

// 3. Kritik hukuki tuzak yakalama oranı (4 gerçekçi belge üzerinde)
const EXPECTED_TRAPS = {
  kira: ['kira_artis', 'kira_depozito', 'kira_tahliye', 'borc_temerrut', 'kvkk_riza'],
  is: ['is_rekabet', 'is_ceza', 'is_mesai', 'kvkk_aktarim', 'usul_yetki'],
  abonelik: ['tuk_cayma', 'tuk_yenileme', 'tuk_haksiz', 'kvkk_riza', 'kvkk_ticari'],
  tedarik: ['borc_fesih', 'borc_ceza', 'borc_temerrut', 'borc_kefil', 'borc_mucbir']
};

let totalExpected = 0;
let totalCaught = 0;
let crossConflictDocs = 0;

for (const [docKey, expectedIds] of Object.entries(EXPECTED_TRAPS)) {
  const doc = SAMPLE_DOCUMENTS[docKey];
  const reports = runSpecialistAnalysis(doc.content, { title: doc.title });
  const cx = runCrossExamination(reports);
  runChiefAuditor(reports, cx, { title: doc.title }, doc.content);

  const foundIds = new Set(reports.flatMap((r) => r.findings.map((f) => f.ruleId)));
  for (const id of expectedIds) {
    totalExpected += 1;
    if (foundIds.has(id)) totalCaught += 1;
  }
  if (cx.stats.conflicts >= 1) crossConflictDocs += 1;
}

const riskRecall = (totalCaught / totalExpected) * 100;
const crossConflictRate = (crossConflictDocs / Object.keys(EXPECTED_TRAPS).length) * 100;

console.log('=== NEXORA BENCHMARK SONUÇLARI ===');
console.log(`1. Halüsinasyon Sızıntı Oranı       : %${hallucinationRate.toFixed(1)} (Hedef: %0.0)`);
console.log(`2. Karantina Kesinliği (3-Kilit)    : %${quarantinePrecision.toFixed(1)} (Hedef: %100.0)`);
console.log(`3. Kritik Risk Yakalama (Recall)    : %${riskRecall.toFixed(1)} (${totalCaught}/${totalExpected} tuzak)`);
console.log(`4. Çapraz Sorgu Çelişki Tespiti     : %${crossConflictRate.toFixed(1)} (${crossConflictDocs}/4 belgede)`);

if (hallucinationRate !== 0 || quarantinePrecision !== 100) {
  console.error('\nBAŞARISIZ: Sıfır Halüsinasyon veya 3-Kilit karantina eşiği ihlal edildi!');
  process.exit(1);
}
console.log('\nGEÇTİ: Değişmez sıfır halüsinasyon ve 3-kilit kuralları sağlandı.');
