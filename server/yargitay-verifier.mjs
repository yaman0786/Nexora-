/* ==========================================================================
   Nexora — Sıfır Halüsinasyon ve Yargıtay Doğrulama Kapısı (Hard Gate)
   DEĞİŞMEZ KURAL:
   Yalnızca doğrulanmış (verified) + yayınlanmış (published) + kesinleşmiş
   (finalized) ve resmi künye/bütünlük hash'ine sahip kararlar yayınlanabilir.
   Bu kuralları sağlamayan kayıtlar karantinaya alınır ve raporlara giremez.
   ========================================================================== */

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const VERIFIED_INDEX_PATH = path.join(DATA_DIR, 'verified-yargitay-index.json');

export const ZERO_HALLUCINATION_POLICY = Object.freeze({
  id: 'ZH-3LOCK-V1',
  name: 'Sıfır Halüsinasyon · 3 Kilitli Yayın İlkesi',
  immutable: true,
  rules: [
    'Karar kaynağı doğrulanmış olmalıdır (verified === true).',
    'Karar resmî olarak yayınlanmış olmalıdır (published === true).',
    'Karar hukuken kesinleşmiş olmalıdır (finalized === true).',
    'Daire, Esas No, Karar No ve Karar Tarihi alanları eksiksiz olmalıdır.',
    'Doğrulanmış kayıt bulunamadığında hiçbir ajan karar numarası veya özet uyduramaz.'
  ]
});

const normalizeTr = (text) => String(text || '').toLocaleLowerCase('tr-TR');

export function computeContentHash(record) {
  const payload = [
    record.chamber || '',
    record.esasNo || '',
    record.kararNo || '',
    record.kararTarihi || '',
    record.summary || '',
    record.fullText || ''
  ].join('|');
  return crypto.createHash('sha256').update(payload, 'utf-8').digest('hex');
}

export function isDecisionPublishable(record) {
  const reasons = [];
  if (!record || typeof record !== 'object') {
    return { allowed: false, reasons: ['Geçersiz kayıt biçimi.'] };
  }
  if (record.verified !== true) {
    reasons.push('Karar doğrulanmamış (verified !== true).');
  }
  if (record.published !== true) {
    reasons.push('Karar yayınlanmamış (published !== true).');
  }
  if (record.finalized !== true) {
    reasons.push('Karar kesinleşmemiş (finalized !== true).');
  }
  if (record.isSuperseded === true || /^(mülga|aşılmış|superseded|overruled)$/i.test(String(record.status || '').trim())) {
    reasons.push('Karar güncel değil / üst içtihatla aşılmış (isSuperseded === true).');
  }
  if (!String(record.chamber || '').trim()) {
    reasons.push('Yargıtay daire bilgisi eksik.');
  }
  if (!/^\d{4}\/\d+$/.test(String(record.esasNo || '').trim())) {
    reasons.push('Esas No biçimi geçersiz (beklenen: YYYY/SAYI).');
  }
  if (!/^\d{4}\/\d+$/.test(String(record.kararNo || '').trim())) {
    reasons.push('Karar No biçimi geçersiz (beklenen: YYYY/SAYI).');
  }
  if (!String(record.kararTarihi || '').trim()) {
    reasons.push('Karar tarihi eksik.');
  }
  if (!String(record.summary || record.fullText || '').trim()) {
    reasons.push('Karar özeti veya metni eksik.');
  }

  return {
    allowed: reasons.length === 0,
    reasons
  };
}

function createEmptyIndex() {
  return {
    schemaVersion: 1,
    policyId: ZERO_HALLUCINATION_POLICY.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    targetCorpusScale: 11_000_000,
    verifiedDecisions: [],
    quarantinedCount: 0,
    quarantineReasonsSample: [],
    blockedClaimsTotal: 0
  };
}

let cachedIndex = null;

export async function loadVerifiedIndex() {
  if (cachedIndex) return cachedIndex;
  try {
    const raw = await fs.readFile(VERIFIED_INDEX_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.verifiedDecisions)) {
      cachedIndex = parsed;
      return cachedIndex;
    }
  } catch {
    // İlk açılış: SIFIR uydurma karar ile boş doğrulanmış havuz
  }
  cachedIndex = createEmptyIndex();
  await saveVerifiedIndex(cachedIndex);
  return cachedIndex;
}

export async function saveVerifiedIndex(index = cachedIndex) {
  if (!index) return;
  index.updatedAt = new Date().toISOString();
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${VERIFIED_INDEX_PATH}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(index, null, 2), 'utf-8');
  await fs.rename(tmp, VERIFIED_INDEX_PATH);
}

export async function ingestDecisionsBatch(records = []) {
  const index = await loadVerifiedIndex();
  if (!Array.isArray(records)) {
    throw new Error('İçe aktarım verisi bir dizi (JSON array) olmalıdır.');
  }

  let accepted = 0;
  let duplicates = 0;
  let quarantined = 0;
  const rejectedDetails = [];
  const existingHashes = new Set(index.verifiedDecisions.map((d) => d.contentHash));

  for (const raw of records) {
    const check = isDecisionPublishable(raw);
    if (!check.allowed) {
      quarantined += 1;
      index.quarantinedCount += 1;
      if (rejectedDetails.length < 10) {
        rejectedDetails.push({
          esasNo: raw?.esasNo || '—',
          kararNo: raw?.kararNo || '—',
          reasons: check.reasons
        });
      }
      if (index.quarantineReasonsSample.length < 25) {
        index.quarantineReasonsSample.unshift({
          timestamp: new Date().toISOString(),
          esasNo: raw?.esasNo || '—',
          reasons: check.reasons
        });
      }
      continue;
    }

    const contentHash = raw.contentHash || computeContentHash(raw);
    if (existingHashes.has(contentHash)) {
      duplicates += 1;
      continue;
    }

    existingHashes.add(contentHash);
    index.verifiedDecisions.unshift({
      id: `yrg-${contentHash.slice(0, 12)}`,
      chamber: String(raw.chamber).trim(),
      esasNo: String(raw.esasNo).trim(),
      kararNo: String(raw.kararNo).trim(),
      kararTarihi: String(raw.kararTarihi).trim(),
      lawRefs: Array.isArray(raw.lawRefs) ? raw.lawRefs.map((x) => String(x).trim()).filter(Boolean) : [],
      keywords: Array.isArray(raw.keywords) ? raw.keywords.map((x) => String(x).trim()).filter(Boolean) : [],
      agentDomains: Array.isArray(raw.agentDomains) ? raw.agentDomains : [],
      summary: String(raw.summary || raw.fullText).trim().slice(0, 800),
      sourceUrl: raw.sourceUrl ? String(raw.sourceUrl).trim() : null,
      verified: true,
      published: true,
      finalized: true,
      contentHash,
      ingestedAt: new Date().toISOString()
    });
    accepted += 1;
  }

  // Yerel JSON demosunda bellek sınırı; 11M kayıt için streaming ingestion CLI + FTS/OpenSearch kullanılır
  if (index.verifiedDecisions.length > 5000) {
    index.verifiedDecisions = index.verifiedDecisions.slice(0, 5000);
  }

  await saveVerifiedIndex(index);
  return {
    accepted,
    duplicates,
    quarantined,
    rejectedDetails,
    verifiedTotal: index.verifiedDecisions.length,
    quarantinedTotal: index.quarantinedCount
  };
}

export function getHierarchyScore(decision) {
  const chamber = normalizeTr(decision?.chamber || '');
  if (chamber.includes('içtihadı birleştirme') || chamber.includes('ibk')) return 100;
  if (chamber.includes('hukuk genel kurulu') || chamber.includes('ceza genel kurulu') || chamber.includes('hgk') || chamber.includes('cgk')) return 75;
  if (chamber.includes('daire')) return 40;
  return 20;
}

function parseDecisionYear(dateStr) {
  const match = String(dateStr || '').match(/(\d{4})/);
  return match ? Number.parseInt(match[1], 10) : 0;
}

/**
 * Sıfır Halüsinasyon Çıkış Filtresi (Post-Filter):
 * Bir metinde (ör. LLM yanıtı veya sohbet cevabı) geçen tüm YYYY/SAYI E./K.
 * numaralarını tarar. Doğrulanmış karar listesinde birebir bulunmayan HER
 * karar atfını engeller ve açıkça işaretler.
 */
export function filterUnverifiedCitations(text, verifiedDecisions = []) {
  const source = String(text || '');
  const allowedEsas = new Set();
  const allowedKarar = new Set();

  for (const d of verifiedDecisions || []) {
    if (d && d.verified === true && d.published === true && d.finalized === true) {
      if (d.esasNo) allowedEsas.add(String(d.esasNo).trim());
      if (d.kararNo) allowedKarar.add(String(d.kararNo).trim());
    }
  }

  const citationPattern = /\b(\d{4}\/\d+)\s*(E\.|Esas|K\.|Karar)/gi;
  const blockedCitations = [];
  const keptCitations = [];

  const sanitized = source.replace(citationPattern, (fullMatch, num, kind) => {
    const isEsas = /^e/i.test(kind);
    const isAllowed = isEsas ? allowedEsas.has(num) : allowedKarar.has(num);
    if (isAllowed) {
      keptCitations.push(fullMatch);
      return fullMatch;
    }
    blockedCitations.push(fullMatch);
    return '[ENGELLENDİ: doğrulanmamış karar atfı]';
  });

  return {
    text:
      blockedCitations.length > 0
        ? `${sanitized}\n\n[Sıfır Halüsinasyon Kapısı: Doğrulanmış, yayınlanmış ve kesinleşmiş havuzda bulunmayan ${blockedCitations.length} karar atfı engellendi.]`
        : sanitized,
    blockedCitations,
    keptCitations,
    passed: blockedCitations.length === 0
  };
}

export async function searchVerifiedDecisions(query, { agentId = null, limit = 5 } = {}) {
  const index = await loadVerifiedIndex();
  const terms = normalizeTr(query)
    .split(/[\s,.;:·]+/)
    .filter((t) => t.length >= 2);

  const scored = [];
  for (const decision of index.verifiedDecisions) {
    // Çalışma zamanında da 3 kilidi ve güncellik şartını tekrar doğrula
    if (!decision.verified || !decision.published || !decision.finalized || decision.isSuperseded) continue;
    if (agentId && decision.agentDomains?.length > 0 && !decision.agentDomains.includes(agentId)) {
      continue;
    }

    const haystack = normalizeTr(
      [
        decision.chamber,
        decision.esasNo,
        decision.kararNo,
        decision.summary,
        ...(decision.lawRefs || []),
        ...(decision.keywords || [])
      ].join(' ')
    );

    let hits = 0;
    for (const term of terms) {
      if (haystack.includes(term)) hits += 1;
    }
    if (terms.length === 0 || hits > 0) {
      const hierarchy = getHierarchyScore(decision);
      const year = parseDecisionYear(decision.kararTarihi);
      scored.push({
        decision,
        score: hits * 100 + hierarchy + Math.max(0, year - 2000) * 0.5
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((item) => item.decision);
}

export async function auditReportForPublication(reports, finalReport, externalSearchFn = null) {
  const index = await loadVerifiedIndex();
  const verifiedCitations = [];
  const blockedItems = [];
  const searchFn = typeof externalSearchFn === 'function' ? externalSearchFn : searchVerifiedDecisions;

  for (const report of reports) {
    const matchedForAgent = [];
    for (const finding of report.findings) {
      const rawMatches = await searchFn(
        `${finding.ref} ${finding.title} ${(finding.matchedKeywords || []).join(' ')}`,
        { agentId: report.agentId, limit: 2 }
      );
      // Hangi kaynak gelirse gelsin 3 kilit tekrar doğrulanır (savunma derinliği)
      const matches = (rawMatches || []).filter((d) => isDecisionPublishable(d).allowed);

      if (matches.length > 0) {
        finding.caseLawStatus = 'verified_published_final';
        finding.verifiedDecisions = matches.map((d) => ({
          id: d.id || `yrg-${computeContentHash(d).slice(0, 12)}`,
          chamber: d.chamber,
          esasNo: d.esasNo,
          kararNo: d.kararNo,
          kararTarihi: d.kararTarihi,
          contentHash: (d.contentHash || computeContentHash(d)).slice(0, 12),
          summary: d.summary,
          sourceUrl: d.sourceUrl || null
        }));
        matchedForAgent.push(...matches);
        for (const m of matches) {
          const cid = m.id || `yrg-${computeContentHash(m).slice(0, 12)}`;
          if (!verifiedCitations.some((c) => c.id === cid)) {
            verifiedCitations.push({ ...m, id: cid });
          }
        }
      } else {
        finding.caseLawStatus = 'no_verified_caselaw';
        finding.verifiedDecisions = [];
        blockedItems.push({
          agent: `${report.code} ${report.shortName}`,
          finding: finding.title,
          ref: finding.ref,
          reason:
            'Doğrulanmış, yayınlanmış ve kesinleşmiş Yargıtay karar kaydı havuzda bulunamadı; karar atfı yapılmadı.'
        });
      }
    }
    report.verifiedCaseLawCount = matchedForAgent.length;
  }

  if (blockedItems.length > 0) {
    index.blockedClaimsTotal += blockedItems.length;
    await saveVerifiedIndex(index);
  }

  const totalFindings = finalReport.totalFindings || 0;
  const groundedFindings = Math.max(0, totalFindings - blockedItems.length);
  const status =
    verifiedCitations.length > 0 && blockedItems.length === 0
      ? 'VERIFIED_CASELAW_GROUNDED'
      : verifiedCitations.length > 0
        ? 'PARTIAL_VERIFIED_CASELAW'
        : 'STATUTORY_ONLY_NO_VERIFIED_CASELAW';

  const statusLabel =
    status === 'VERIFIED_CASELAW_GROUNDED'
      ? 'Yayınlanabilir · %100 Doğrulanmış İçtihat Dayanaklı'
      : status === 'PARTIAL_VERIFIED_CASELAW'
        ? 'Kısmi Doğrulama · Bulunamayan Karar Atfı Yapılmadı'
        : 'Doğrulanmış Karar Bulunamadı · Yalnızca Kanun Uyarısı';

  return {
    policyId: ZERO_HALLUCINATION_POLICY.id,
    policyName: ZERO_HALLUCINATION_POLICY.name,
    status,
    statusLabel,
    indexVerifiedCount: index.verifiedDecisions.length,
    indexQuarantinedCount: index.quarantinedCount,
    targetCorpusScale: index.targetCorpusScale,
    groundedFindings,
    blockedCount: blockedItems.length,
    verifiedCitations,
    blockedItems: blockedItems.slice(0, 12),
    ruleNote:
      verifiedCitations.length === 0
        ? 'Bu belgedeki bulgular için doğrulanmış, yayınlanmış ve kesinleşmiş Yargıtay kararı bulunamadı. Sıfır Halüsinasyon kuralı gereği hiçbir karar numarası uydurulmadı; yalnızca kanun maddesi uyarıları gösterildi.'
        : `${verifiedCitations.length} doğrulanmış, yayınlanmış ve kesinleşmiş karar eşleştirildi (İBK / Genel Kurul / güncel daire önceliğiyle).`
  };
}

export async function auditTextCitations(rawText) {
  const index = await loadVerifiedIndex();
  const source = String(rawText || '');
  const citationPattern = /\b(\d{4}\/\d+)\s*(E\.|Esas|K\.|Karar)/gi;
  const found = [];
  const verified = [];
  const unverified = [];
  const seen = new Set();

  let match;
  while ((match = citationPattern.exec(source)) !== null) {
    const label = match[0].trim();
    if (seen.has(label)) continue;
    seen.add(label);
    found.push(label);

    const num = match[1];
    const isEsas = /^e/i.test(match[2]);
    const hit = index.verifiedDecisions.find(
      (d) =>
        d.verified === true &&
        d.published === true &&
        d.finalized === true &&
        !d.isSuperseded &&
        (isEsas ? d.esasNo === num : d.kararNo === num)
    );

    if (hit) {
      verified.push({ citation: label, decision: { id: hit.id, chamber: hit.chamber, esasNo: hit.esasNo, kararNo: hit.kararNo, kararTarihi: hit.kararTarihi } });
    } else {
      unverified.push({
        citation: label,
        reason: 'Doğrulanmış, yayınlanmış, kesinleşmiş ve güncel havuzda bulunamadı.'
      });
    }
  }

  return {
    policyId: ZERO_HALLUCINATION_POLICY.id,
    totalCitationsFound: found.length,
    verifiedCount: verified.length,
    unverifiedCount: unverified.length,
    publishable: unverified.length === 0,
    verified,
    unverified
  };
}

export async function getVerifierStats() {
  const index = await loadVerifiedIndex();
  return {
    policy: ZERO_HALLUCINATION_POLICY,
    verifiedCount: index.verifiedDecisions.length,
    quarantinedCount: index.quarantinedCount,
    blockedClaimsTotal: index.blockedClaimsTotal,
    targetCorpusScale: index.targetCorpusScale,
    updatedAt: index.updatedAt,
    recentQuarantine: index.quarantineReasonsSample.slice(0, 5)
  };
}

export { VERIFIED_INDEX_PATH };
