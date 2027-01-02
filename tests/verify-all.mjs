/* ==========================================================================
   Nexora — Otomatik Doğrulama ve Sıfır Halüsinasyon Test Paketi
   Çalıştırma: node tests/verify-all.mjs
   ========================================================================== */

import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { SAMPLE_DOCUMENTS } from '../scripts/agents-data.js';
import {
  answerAgentQuestion,
  detectDocumentType,
  maskSensitiveData,
  runChiefAuditor,
  runCrossExamination,
  runSpecialistAnalysis
} from '../scripts/agent-engine.js';
import { SAFE_CLAUSES } from '../scripts/redline-clauses.js';
import {
  auditReportForPublication,
  auditTextCitations,
  filterUnverifiedCitations,
  getHierarchyScore,
  isDecisionPublishable
} from '../server/yargitay-verifier.mjs';
import { mapExternalRecord } from '../server/corpus-adapter.mjs';

const execFileAsync = promisify(execFile);

let passed = 0;
async function test(name, fn) {
  await fn();
  passed += 1;
  console.log(`PASS  ${name}`);
}

await test('3-Kilit Kapısı: doğrulanmamış, yayınlanmamış, kesinleşmemiş veya bozuk künyeli kayıtlar RED edilir', () => {
  assert.equal(isDecisionPublishable(null).allowed, false);
  assert.equal(
    isDecisionPublishable({
      chamber: '3. Hukuk Dairesi',
      esasNo: '2024/100',
      kararNo: '2024/200',
      kararTarihi: '01.02.2024',
      summary: 'Örnek test metni',
      verified: false,
      published: true,
      finalized: true
    }).allowed,
    false
  );
  assert.equal(
    isDecisionPublishable({
      chamber: '3. Hukuk Dairesi',
      esasNo: '2024/100',
      kararNo: '2024/200',
      kararTarihi: '01.02.2024',
      summary: 'Örnek test metni',
      verified: true,
      published: false,
      finalized: true
    }).allowed,
    false
  );
  assert.equal(
    isDecisionPublishable({
      chamber: '3. Hukuk Dairesi',
      esasNo: '2024/100',
      kararNo: '2024/200',
      kararTarihi: '01.02.2024',
      summary: 'Örnek test metni',
      verified: true,
      published: true,
      finalized: false
    }).allowed,
    false
  );
  assert.equal(
    isDecisionPublishable({
      chamber: '3. Hukuk Dairesi',
      esasNo: 'HATALI-NO',
      kararNo: '2024/200',
      kararTarihi: '01.02.2024',
      summary: 'Örnek test metni',
      verified: true,
      published: true,
      finalized: true
    }).allowed,
    false
  );
  assert.equal(
    isDecisionPublishable({
      chamber: '3. Hukuk Dairesi',
      esasNo: '2024/100',
      kararNo: '2024/200',
      kararTarihi: '01.02.2024',
      summary: 'Tam 3 kilit onaylı sentetik birim testi kaydı.',
      verified: true,
      published: true,
      finalized: true
    }).allowed,
    true
  );
});

await test('Sıfır Halüsinasyon Çıkış Filtresi: doğrulanmamış E./K. numaralarını ENGELLER, doğrulanmışları korur', () => {
  const verifiedPool = [
    {
      chamber: 'Hukuk Genel Kurulu',
      esasNo: '2023/11',
      kararNo: '2023/22',
      kararTarihi: '10.05.2023',
      summary: 'Birim testi için izinli sentetik karar.',
      verified: true,
      published: true,
      finalized: true
    }
  ];

  const llmOutput =
    'HGK 2023/11 E. 2023/22 K. geçerlidir. Ancak uydurma 2024/9999 E. ve 2024/8888 K. kararına bakılmalıdır.';
  const res = filterUnverifiedCitations(llmOutput, verifiedPool);

  assert.equal(res.passed, false);
  assert.equal(res.keptCitations.length, 2);
  assert.equal(res.blockedCitations.length, 2);
  assert.ok(res.text.includes('2023/11 E.'));
  assert.ok(!res.text.includes('2024/9999 E.'));
  assert.ok(!res.text.includes('2024/8888 K.'));
  assert.ok(res.text.includes('[ENGELLENDİ: doğrulanmamış karar atfı]'));
});

await test('İçtihat Hiyerarşisi: İBK > HGK/CGK > Daire sıralaması doğru puanlanır', () => {
  assert.ok(
    getHierarchyScore({ chamber: 'İçtihadı Birleştirme Genel Kurulu' }) >
      getHierarchyScore({ chamber: 'Hukuk Genel Kurulu' })
  );
  assert.ok(
    getHierarchyScore({ chamber: 'Hukuk Genel Kurulu' }) >
      getHierarchyScore({ chamber: '3. Hukuk Dairesi' })
  );
});

await test('7 Ajan Akışı & Öğrenilen Kural: 6 rapor + çapraz sorgu + A0 sentezi + öğrenilen kural etkisi', () => {
  const doc = SAMPLE_DOCUMENTS.kira;
  const baseReports = runSpecialistAnalysis(doc.content, { title: doc.title });
  assert.equal(baseReports.length, 6);

  const learnedMap = {
    kira: [
      {
        id: 'test-learned-1',
        title: 'Birim Testi Öğrenilen Kuralı',
        keywords: ['tüfe'],
        highTriggers: [],
        severity: 'high',
        baseScore: 22,
        ref: 'TBK m. 344',
        explanation: 'Sentetik öğrenilmiş kural kontrolü.',
        recommendation: 'TÜFE tavanını doğrulayın.',
        learnedAt: new Date().toISOString()
      }
    ]
  };
  const smartReports = runSpecialistAnalysis(doc.content, { title: doc.title }, learnedMap);
  const kira = smartReports.find((r) => r.agentId === 'kira');
  assert.ok(kira.findings.some((f) => f.isLearned && f.title === 'Birim Testi Öğrenilen Kuralı'));

  const cx = runCrossExamination(smartReports);
  assert.ok(cx.stats.total >= 4);
  assert.ok(cx.matrix.kira.borclar !== undefined);

  const verdict = runChiefAuditor(smartReports, cx, { title: doc.title }, doc.content);
  assert.ok(verdict.overallRiskScore > 0);
  assert.ok(verdict.consensusScore >= 50);

  const reply = answerAgentQuestion('kira', 'öğrendiğin kurallar neler?', {
    reports: smartReports,
    crossExam: cx,
    finalReport: verdict
  }, { version: '1.0.5', learnedRules: learnedMap.kira, searchHistory: [] });
  assert.ok(reply.includes('v1.0.5'));
});

await test('Boş Karar Havuzunda Atıf Yapmama: hiçbir uydurma karar numarası üretilmez', async () => {
  const doc = SAMPLE_DOCUMENTS.is;
  const reports = runSpecialistAnalysis(doc.content, { title: doc.title });
  const cx = runCrossExamination(reports);
  const verdict = runChiefAuditor(reports, cx, { title: doc.title }, doc.content);
  const gate = await auditReportForPublication(reports, verdict, async () => []);

  assert.equal(gate.status, 'STATUTORY_ONLY_NO_VERIFIED_CASELAW');
  assert.equal(gate.verifiedCitations.length, 0);
  assert.ok(gate.blockedCount > 0);
  assert.ok(gate.ruleNote.includes('bulunamadı'));
});

await test('Harici Adaptör Şema Eşleme: farklı alan adlarını 3-kilit doğrulamasına uygun eşler', () => {
  const mapped = mapExternalRecord(
    {
      daire: '9. Hukuk Dairesi',
      esas: '2022/10',
      karar: '2022/20',
      tarih: '01.03.2022',
      ozet: 'Test özeti',
      dogrulandi: true,
      yayinlandi: true,
      kesinlesti: false
    },
    {
      chamber: 'daire',
      esasNo: 'esas',
      kararNo: 'karar',
      kararTarihi: 'tarih',
      summary: 'ozet',
      verified: 'dogrulandi',
      published: 'yayinlandi',
      finalized: 'kesinlesti'
    }
  );
  assert.equal(isDecisionPublishable(mapped).allowed, false);
});

await test('Streaming 11M İçe Aktarım CLI: karışık JSONL satırlarını doğru ayırır (kabul vs karantina)', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'nexora-ingest-test-'));
  const inFile = path.join(tmpDir, 'sample.jsonl');
  const outFile = path.join(tmpDir, 'verified.jsonl');
  const qFile = path.join(tmpDir, 'quarantine.jsonl');

  const lines = [
    JSON.stringify({
      chamber: '3. Hukuk Dairesi',
      esasNo: '2023/100',
      kararNo: '2023/200',
      kararTarihi: '15.04.2023',
      summary: 'Birim testi için sentetik geçerli satır.',
      verified: true,
      published: true,
      finalized: true
    }),
    JSON.stringify({
      chamber: '3. Hukuk Dairesi',
      esasNo: '2023/101',
      kararNo: '2023/201',
      kararTarihi: '16.04.2023',
      summary: 'Kesinleşmemiş satır karantinaya gitmeli.',
      verified: true,
      published: true,
      finalized: false
    }),
    '{bozuk json satiri'
  ];

  await fs.writeFile(inFile, lines.join('\n'), 'utf-8');
  await execFileAsync('node', ['scripts/ingest-yargitay.mjs', inFile, '--out', outFile, '--quarantine', qFile], {
    cwd: process.cwd()
  });

  const okLines = (await fs.readFile(outFile, 'utf-8')).trim().split('\n').filter(Boolean);
  const badLines = (await fs.readFile(qFile, 'utf-8')).trim().split('\n').filter(Boolean);
  assert.equal(okLines.length, 1);
  assert.equal(badLines.length, 2);
  const okRec = JSON.parse(okLines[0]);
  assert.ok(okRec.contentHash && okRec.contentHash.length === 64);

  await fs.rm(tmpDir, { recursive: true, force: true });
});

await test('Aşılmış/Mülga Karar Kilidi: isSuperseded=true veya status=mülga kararlar RED edilir', () => {
  assert.equal(
    isDecisionPublishable({
      chamber: '3. Hukuk Dairesi',
      esasNo: '2020/10',
      kararNo: '2020/20',
      kararTarihi: '01.02.2020',
      summary: 'İBK ile aşılmış eski karar.',
      verified: true,
      published: true,
      finalized: true,
      isSuperseded: true
    }).allowed,
    false
  );
  assert.equal(
    isDecisionPublishable({
      chamber: '3. Hukuk Dairesi',
      esasNo: '2020/10',
      kararNo: '2020/20',
      kararTarihi: '01.02.2020',
      summary: 'Mülga karar.',
      verified: true,
      published: true,
      finalized: true,
      status: 'mülga'
    }).allowed,
    false
  );
});

await test('KVKK Gizlilik Kalkanı: TCKN, IBAN, telefon ve e-posta maskelenir', () => {
  const sample = 'TC 12345678901, IBAN TR330006100519786457841326, Tel 0532 123 45 67, Mail deneme@ornek.com';
  const res = maskSensitiveData(sample);
  assert.equal(res.counts.tckn, 1);
  assert.equal(res.counts.iban, 1);
  assert.equal(res.counts.phone, 1);
  assert.equal(res.counts.email, 1);
  assert.ok(!res.maskedText.includes('12345678901'));
  assert.ok(!res.maskedText.includes('deneme@ornek.com'));
});

await test('Otomatik Belge Tanımlama: 4 örnek belgeyi ve Yargıtay/İhtarname metnini doğru sınıflandırır', () => {
  assert.equal(detectDocumentType(SAMPLE_DOCUMENTS.kira.content).typeId, 'kira');
  assert.equal(detectDocumentType(SAMPLE_DOCUMENTS.is.content).typeId, 'is');
  assert.equal(detectDocumentType(SAMPLE_DOCUMENTS.abonelik.content).typeId, 'abonelik');
  assert.equal(detectDocumentType(SAMPLE_DOCUMENTS.tedarik.content).typeId, 'tedarik');
  assert.equal(
    detectDocumentType('Yargıtay 3. Hukuk Dairesi Esas No: 2023/10 Karar No: 2023/20 bozma hükmü').typeId,
    'karar'
  );
  assert.equal(
    detectDocumentType('İHTARNAME: Muhatap tarafa noter kanalıyla süre içinde aksi halde dava açılacağı tebliğ olunur.').typeId,
    'ihtarname'
  );
});

await test('Güvenli Madde (Redline) Kapsamı: tüm 23 uzman kuralı için güvenli madde metni mevcuttur', async () => {
  const { SPECIALIST_AGENTS } = await import('../scripts/agents-data.js');
  for (const agent of SPECIALIST_AGENTS) {
    for (const rule of agent.rules) {
      assert.ok(SAFE_CLAUSES[rule.id] && SAFE_CLAUSES[rule.id].length > 25, `Eksik safeClause: ${rule.id}`);
    }
  }
});

await test('Metin Künye Denetimi (auditTextCitations): doğrulanmamış atıfları işaretler', async () => {
  const audit = await auditTextCitations('Dilekçede 2024/7777 E. ve 2024/8888 K. kararlarına dayanıldı.');
  assert.equal(audit.totalCitationsFound, 2);
  assert.equal(audit.publishable, false);
  assert.equal(audit.unverifiedCount, 2);
});

console.log(`\nTÜM TESTLER GEÇTİ: ${passed} / ${passed}`);
