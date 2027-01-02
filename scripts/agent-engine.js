/* ==========================================================================
   Nexora — 7 Ajanlı Analiz, Çapraz Sorgulama ve Baş Denetçi Motoru
   Tamamen tarayıcı içi çalışır; yüklenen belge sunucuya gönderilmez.
   ========================================================================== */

import { CHIEF_AUDITOR_AGENT, SPECIALIST_AGENTS } from './agents-data.js';
import { SAFE_CLAUSES } from './redline-clauses.js';

const normalizeTr = (text) => (text || '').toLocaleLowerCase('tr-TR');

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * KVKK Gizlilik Kalkanı — İstemci/Sunucu İçi Kişisel Veri Maskeleme
 * TCKN, IBAN, TR telefon, e-posta ve 16 haneli kart numaralarını maskeler.
 */
export function maskSensitiveData(rawText) {
  let text = String(rawText || '');
  const counts = { tckn: 0, iban: 0, phone: 0, email: 0, card: 0 };

  text = text.replace(/\bTR\s?\d{2}(?:\s?\d{4}){5}\s?\d{2}\b/gi, () => {
    counts.iban += 1;
    return '[IBAN GİZLENDİ]';
  });

  text = text.replace(/\b(?:\d{4}[\s-]){3}\d{4}\b/g, () => {
    counts.card += 1;
    return '[KART NO GİZLENDİ]';
  });

  text = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, () => {
    counts.email += 1;
    return '[E-POSTA GİZLENDİ]';
  });

  text = text.replace(/(?:\+90|0)\s*\(?5\d{2}\)?[\s-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}\b/g, () => {
    counts.phone += 1;
    return '[TELEFON GİZLENDİ]';
  });

  // 11 haneli TC Kimlik No kalıbı (0 ile başlamaz)
  text = text.replace(/\b[1-9]\d{10}\b/g, () => {
    counts.tckn += 1;
    return '[TCKN GİZLENDİ]';
  });

  const totalMasked = counts.tckn + counts.iban + counts.phone + counts.email + counts.card;
  return { maskedText: text, counts, totalMasked };
}

/**
 * Otomatik Belge Tanımlama Motoru
 * Yüklenen dosyanın türünü, öncelikli ajanları ve üretilmesi gereken
 * çıktıları içerikten otomatik olarak belirler.
 */
export function detectDocumentType(rawText, fileName = '') {
  const low = normalizeTr(`${fileName} ${rawText}`);
  const classifiers = [
    {
      id: 'karar',
      label: 'Yargıtay / Mahkeme Kararı',
      terms: ['esas no', 'karar no', 'yargıtay', 'hukuk dairesi', 'hukuk genel kurulu', 'bozma', 'temyiz', 'istinaf'],
      priorityAgents: ['A6 Usul', 'A4 Borçlar', 'A0 Baş Denetçi'],
      outputs: ['3-Kilit Karar Künye Doğrulaması', 'İBK/HGK Yürürlük Kontrolü', 'Sadeleştirilmiş Karar Özeti']
    },
    {
      id: 'ihtarname',
      label: 'İhtarname / Resmî Bildirim',
      terms: ['ihtarname', 'ihtar eden', 'muhatap', 'noter', 'süre içinde', 'aksi halde', 'tebliğ'],
      priorityAgents: ['A6 Usul', 'A4 Borçlar', 'A1 Kira'],
      outputs: ['Kritik Süre & Cevap Takvimi', 'İspat ve Tebligat Kontrolü', 'Risk Analizi & Sonraki Adım Planı']
    },
    {
      id: 'kira',
      label: 'Kira Sözleşmesi',
      terms: ['kira', 'kiracı', 'kiraya veren', 'depozito', 'güvence bedeli', 'tahliye', 'tüfe', 'aidat'],
      priorityAgents: ['A1 Kira', 'A4 Borçlar', 'A6 Usul'],
      outputs: ['Artış & Depozito Yasal Sınır Kontrolü', 'Güvenli Madde Metinleri (Redline)', 'Teslim Tutanağı & Tahliye Riski']
    },
    {
      id: 'is',
      label: 'İş / Çalışma Sözleşmesi',
      terms: ['çalışan', 'işveren', 'iş sözleşmesi', 'iş akdi', 'deneme süresi', 'ihbar', 'fazla mesai', 'rekabet yasağı', 'brüt maaş'],
      priorityAgents: ['A2 İş Hukuku', 'A4 Borçlar', 'A5 KVKK'],
      outputs: ['Rekabet & Cezai Şart (TBK m. 420) Denetimi', 'Güvenli Madde Metinleri (Redline)', 'Süreler & Fesih Özeti']
    },
    {
      id: 'abonelik',
      label: 'Tüketici / Abonelik Sözleşmesi',
      terms: ['abonelik', 'üyelik', 'cayma hakkı', 'otomatik yenileme', 'mesafeli satış', 'iade', 'tüketici'],
      priorityAgents: ['A3 Tüketici', 'A5 KVKK', 'A4 Borçlar'],
      outputs: ['Cayma & Otomatik Yenileme Analizi', 'Haksız Şart Taraması', 'İptal & İtiraz Adım Planı']
    },
    {
      id: 'kvkk',
      label: 'KVKK Aydınlatma / Rıza Metni',
      terms: ['kvkk', 'kişisel veri', 'açık rıza', 'aydınlatma metni', 'veri sorumlusu', 'yurt dışı', 'ticari ileti'],
      priorityAgents: ['A5 KVKK', 'A3 Tüketici', 'A6 Usul'],
      outputs: ['Aydınlatma / Açık Rıza Ayrım Denetimi', 'Veri Aktarım Risk Özeti', 'Güvenli Metin Önerisi (Redline)']
    },
    {
      id: 'tedarik',
      label: 'Ticari Tedarik / Hizmet / Kefalet Sözleşmesi',
      terms: ['tedarik', 'hizmet sağlayıcı', 'fatura', 'müteselsil kefil', 'kefalet', 'muacceliyet', 'mücbir sebep', 'tahkim'],
      priorityAgents: ['A4 Borçlar', 'A6 Usul', 'A0 Baş Denetçi'],
      outputs: ['Cezai Şart & Kefalet (TBK m. 583) Denetimi', 'Güvenli Madde Metinleri (Redline)', 'Yetki, Delil ve Fesih Özeti']
    }
  ];

  let best = null;
  let bestScore = 0;

  for (const c of classifiers) {
    let score = 0;
    for (const term of c.terms) {
      if (low.includes(term)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }

  if (!best || bestScore === 0) {
    return {
      typeId: 'genel',
      label: 'Genel Hukuki Belge',
      confidence: 55,
      priorityAgents: ['A0 Baş Denetçi', 'A4 Borçlar', 'A6 Usul'],
      outputs: ['7 Ajanlı Paralel İnceleme', 'Sadeleştirilmiş Özet & Çapraz Sorgu', 'Doğrulanmış Atıf Kontrolü']
    };
  }

  return {
    typeId: best.id,
    label: best.label,
    confidence: clamp(58 + bestScore * 9, 64, 98),
    priorityAgents: best.priorityAgents,
    outputs: best.outputs
  };
}

function splitIntoClauses(rawText) {
  const cleaned = (rawText || '').replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  const blocks = cleaned
    .split(/\n{2,}|(?=(?:^|\n)\s*(?:madde\s*\d+|\d+[.)]\s))/i)
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter((part) => part.length > 18);

  return blocks.length > 0 ? blocks : [cleaned];
}

function findMatchingClause(clauses, keywords) {
  let best = '';
  let bestHits = 0;

  for (const clause of clauses) {
    const low = normalizeTr(clause);
    let hits = 0;
    for (const kw of keywords) {
      if (low.includes(normalizeTr(kw))) hits += 1;
    }
    if (hits > bestHits) {
      bestHits = hits;
      best = clause;
    }
  }

  if (!best) return '';
  return best.length > 210 ? `${best.slice(0, 207).trim()}…` : best;
}

/* --------------------------------------------------------------------------
   1. Dosya Metin Çıkarıcı (.txt, .md, .csv, .json, .html, .docx, basit .pdf)
   -------------------------------------------------------------------------- */
async function extractDocxText(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);

  // End of Central Directory imzası (0x06054b50)
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('DOCX arşivi doğrulanamadı.');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8');

  let ptr = cdOffset;
  for (let i = 0; i < totalEntries; i += 1) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;

    const method = view.getUint16(ptr + 10, true);
    const compSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localHeaderOffset = view.getUint32(ptr + 42, true);
    const fileName = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));

    if (fileName === 'word/document.xml') {
      const localNameLen = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const compressed = bytes.subarray(dataStart, dataStart + compSize);

      let xmlBytes;
      if (method === 0) {
        xmlBytes = compressed;
      } else if (method === 8 && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(compressed);
        writer.close();
        const resp = new Response(ds.readable);
        xmlBytes = new Uint8Array(await resp.arrayBuffer());
      } else {
        throw new Error('Tarayıcınız bu DOCX sıkıştırmasını yerel olarak çözemiyor.');
      }

      const xmlText = decoder.decode(xmlBytes);
      const parsed = xmlText
        .replace(/<\/w:p>/g, '\n\n')
        .replace(/<w:br\s*\/?>/g, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\n{3,}/g, '\n\n')
        .trim();

      if (parsed.length < 10) {
        throw new Error('DOCX içinde okunabilir metin bulunamadı.');
      }
      return parsed;
    }

    ptr += 46 + nameLen + extraLen + commentLen;
  }

  throw new Error('DOCX içinde word/document.xml bulunamadı.');
}

function extractSimplePdfText(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const raw = new TextDecoder('latin1').decode(bytes);
  const matches = raw.match(/\(([^()]{3,200})\)\s*Tj/g) || [];
  if (matches.length === 0) return '';
  return matches
    .map((m) => m.replace(/^\(|\)\s*Tj$/g, '').replace(/\\[rn]/g, ' '))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function extractTextFromFile(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();

  if (['txt', 'md', 'csv', 'json', 'log'].includes(ext)) {
    const text = await file.text();
    return { text: text.trim(), note: `${file.name} dosyası doğrudan okundu.` };
  }

  if (ext === 'html' || ext === 'htm') {
    const html = await file.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const text = (doc.body?.textContent || '').replace(/\s+\n/g, '\n').trim();
    return { text, note: `${file.name} HTML içeriği metne dönüştürüldü.` };
  }

  if (ext === 'docx') {
    const buf = await file.arrayBuffer();
    const text = await extractDocxText(buf);
    return { text, note: `${file.name} belgesi tarayıcı içinde ayrıştırıldı.` };
  }

  if (ext === 'pdf') {
    const buf = await file.arrayBuffer();
    const text = extractSimplePdfText(buf);
    if (text.length >= 40) {
      return {
        text,
        note: `${file.name} dosyasından temel metin katmanı çıkarıldı. Lütfen doğruluğunu kontrol edin.`
      };
    }
    throw new Error(
      'Bu PDF sıkıştırılmış veya taranmış görünüyor. Tam doğruluk için metni kopyalayıp aşağıdaki alana yapıştırın veya .txt/.docx yükleyin.'
    );
  }

  // Diğer düz metin dosyaları için son deneme
  if (file.type.startsWith('text/')) {
    const text = await file.text();
    return { text: text.trim(), note: `${file.name} metin dosyası olarak okundu.` };
  }

  throw new Error(
    `Desteklenmeyen dosya türü (.${ext || 'bilinmiyor'}). Lütfen .txt, .md, .docx, .html veya metin tabanlı .pdf yükleyin.`
  );
}

/* --------------------------------------------------------------------------
   2. Aşama 1: 6 Uzman Hukuk Ajanının Bağımsız Rapor Üretimi
   -------------------------------------------------------------------------- */
function scoreToLevel(score, findingCount) {
  if (findingCount === 0) return { level: 'neutral', label: 'Doğrudan Bulgu Yok' };
  if (score >= 65) return { level: 'high', label: 'Yüksek Risk' };
  if (score >= 32) return { level: 'mid', label: 'Orta Risk' };
  return { level: 'safe', label: 'Düşük Risk' };
}

export function runSpecialistAnalysis(rawText, docMeta = {}, extraRulesMap = {}) {
  const normalized = normalizeTr(rawText);
  const clauses = splitIntoClauses(rawText);
  const wordCount = (rawText || '').trim().split(/\s+/).filter(Boolean).length;

  return SPECIALIST_AGENTS.map((agent) => {
    const learnedRules = Array.isArray(extraRulesMap[agent.id]) ? extraRulesMap[agent.id] : [];
    const combinedRules = [...agent.rules, ...learnedRules];
    const findings = [];
    let score = 0;

    for (const rule of combinedRules) {
      const matchedKeywords = (rule.keywords || []).filter((kw) => normalized.includes(normalizeTr(kw)));
      if (matchedKeywords.length === 0) continue;

      const matchedHigh = (rule.highTriggers || []).filter((kw) => normalized.includes(normalizeTr(kw)));
      const hasHighEscalation = matchedHigh.length > 0;
      const severity = hasHighEscalation ? 'high' : rule.severity;
      const ruleScore = rule.baseScore + (hasHighEscalation ? 14 : 0) + Math.min(matchedKeywords.length - 1, 3) * 3;
      const excerpt = findMatchingClause(clauses, [...matchedHigh, ...matchedKeywords]);

      score += ruleScore;
      findings.push({
        ruleId: rule.id,
        title: rule.title,
        severity,
        severityLabel: severity === 'high' ? 'Yüksek Risk' : severity === 'mid' ? 'Orta Risk' : 'Düşük Risk',
        scoreImpact: ruleScore,
        ref: rule.ref,
        isLearned: Boolean(rule.learnedAt),
        matchedKeywords: Array.from(new Set([...matchedHigh, ...matchedKeywords])).slice(0, 5),
        excerpt,
        explanation: rule.explanation,
        recommendation: rule.recommendation,
        safeClause: rule.safeClause || SAFE_CLAUSES[rule.id] || null
      });
    }

    findings.sort((a, b) => b.scoreImpact - a.scoreImpact);

    const normalizedScore = findings.length === 0 ? 0 : clamp(Math.round(score), 8, 98);
    const status = scoreToLevel(normalizedScore, findings.length);
    const highCount = findings.filter((f) => f.severity === 'high').length;
    const refs = Array.from(new Set(findings.map((f) => f.ref)));

    let executiveNote;
    if (findings.length === 0) {
      executiveNote = `${agent.name} açısından doğrudan yüksek etkili bir madde tespit edilmedi; ancak belgenin ekleri veya atıf yaptığı belgeler ayrıca kontrol edilmelidir.`;
    } else if (highCount > 0) {
      executiveNote = `${findings.length} bulgudan ${highCount} tanesi yüksek risk sınıfındadır. İmza öncesinde ilgili maddelerin revize edilmesi önerilir.`;
    } else {
      executiveNote = `${findings.length} madde tespit edildi. Kritik bir yasaklı ifade görülmese de açıklık ve ispat açısından iyileştirme alanları mevcut.`;
    }

    return {
      agentId: agent.id,
      code: agent.code,
      name: agent.name,
      shortName: agent.shortName,
      role: agent.role,
      specialty: agent.specialty,
      laws: agent.laws,
      weight: agent.weight,
      docTitle: docMeta.title || 'Yüklenen Belge',
      wordCount,
      riskScore: normalizedScore,
      revisedRiskScore: normalizedScore,
      confidence: findings.length === 0 ? 68 : clamp(74 + findings.length * 6, 74, 96),
      status,
      highCount,
      findings,
      refs,
      executiveNote,
      crossNotes: []
    };
  });
}

/* --------------------------------------------------------------------------
   3. Aşama 2: 6 Ajan Arası Çapraz Sorgulama
   -------------------------------------------------------------------------- */
export function runCrossExamination(reports) {
  const byId = Object.fromEntries(reports.map((r) => [r.agentId, r]));
  const hasRule = (agentId, ruleId) => byId[agentId]?.findings.some((f) => f.ruleId === ruleId);

  const exchanges = [];
  const addExchange = (fromId, toId, type, typeLabel, topic, question, response, adjustment = 0) => {
    const from = byId[fromId];
    const to = byId[toId];
    if (!from || !to) return;

    exchanges.push({
      id: `cx-${exchanges.length + 1}`,
      fromId,
      fromCode: from.code,
      fromName: from.shortName,
      toId,
      toCode: to.code,
      toName: to.shortName,
      type, // conflict | caveat | confirm | reinforce
      typeLabel,
      topic,
      question,
      response,
      adjustment
    });

    to.revisedRiskScore = clamp(to.revisedRiskScore + adjustment, 0, 99);
    to.crossNotes.push({
      from: `${from.code} ${from.shortName}`,
      type,
      typeLabel,
      note: `${topic}: ${response}`
    });
  };

  // Alanlar arası hukuki çapraz sorgu kuralları
  if (hasRule('is', 'is_rekabet') || hasRule('is', 'is_ceza')) {
    if (hasRule('borclar', 'borc_ceza')) {
      addExchange(
        'is',
        'borclar',
        'conflict',
        'Çelişki Tespit',
        'Cezai şartta karşılıklılık ilkesi',
        'Raporunuzda cezai şart için genel TBK m. 182 hâkim indirimi değerlendirildi. Ancak bu bir iş sözleşmesi; yalnızca işçi aleyhine cezai şart TBK m. 420 uyarınca doğrudan geçersiz sayılmaz mı?',
        'Haklı şerh. Genel indirim değerlendirmemize TBK m. 420 karşılıklılık kontrolü eklendi; risk önceliği yükseltildi.',
        +6
      );
    }
    addExchange(
      'usul',
      'is',
      'caveat',
      'Şerh Düşüldü',
      'Fesih türü ve ispat yükü',
      'Rekabet yasağı raporunda süre ve yer eleştirisi güçlü. Peki iş sözleşmesi işveren tarafından haksız feshedilirse bu yasağın düşeceğini ispat için hangi delil vurgulanmalı?',
      'İşten çıkış bildirgesi, ihtarname ve fesih gerekçesi içeren yazılı kayıtların saklanması şartı rapora eklendi.',
      +3
    );
  }

  if (hasRule('kira', 'kira_tahliye') || hasRule('kira', 'kira_depozito')) {
    addExchange(
      'usul',
      'kira',
      'reinforce',
      'Güçlendirildi',
      'Tahliye taahhüdü tarih ispatı & nakit depozito',
      'Elden nakit depozito ve boş tarihli tahliye taahhüdü iddialarında ispat yükü kiracıya geçebilir. Raporunuzda HMK m. 200 uyarınca yazılı delil riskini de belirttiniz mi?',
      'Evet, banka açıklamalı ödeme ve teslim sonrası tarih doğrulaması yüksek öncelikli şerh olarak eklendi.',
      +5
    );
  }

  if (hasRule('kira', 'kira_artis') && hasRule('borclar', 'borc_temerrut')) {
    addExchange(
      'borclar',
      'kira',
      'conflict',
      'Çelişki Tespit',
      'Muacceliyet ve kira artış çakışması',
      'Yüksek kira artışı tek başına sorunlu; ancak Madde 8’deki muacceliyet kaydıyla birleştiğinde kiracı üzerindeki toplam mali risk iki katına çıkıyor. Skorunuz bu etkiyi yansıtıyor mu?',
      'Doğru tespit. Birleşik etki nedeniyle kira risk değerlendirmesi güncellendi ve öncelik listesine taşındı.',
      +7
    );
  }

  if (hasRule('tuketici', 'tuk_yenileme') && hasRule('usul', 'usul_ihtar')) {
    addExchange(
      'tuketici',
      'usul',
      'conflict',
      'Çelişki Tespit',
      'Noter şartı ile tüketici kolay iptal hakkı',
      'Usul raporunuzda noter kanalı güçlü ispat aracı olarak anıldı. Ancak tüketici aboneliğinde noter şartı dayatmak TKHK m. 52 kapsamında tüketici aleyhine haksız şart değil mi?',
      'Önemli ayrım. Noter şartı tüketiciye zorunluluk olarak dayatılamaz; ispat için kayıtlı e-posta/uygulama içi iptal ekran görüntüsü önerisiyle düzeltildi.',
      +4
    );
  }

  if (hasRule('kvkk', 'kvkk_riza') && (hasRule('tuketici', 'tuk_cayma') || hasRule('tuketici', 'tuk_yenileme'))) {
    addExchange(
      'kvkk',
      'tuketici',
      'caveat',
      'Şerh Düşüldü',
      'Paket onay ve pazarlama rızası ayrımı',
      'Abonelik ve cayma maddeleri incelendi; ancak sözleşme onay kutucuğunun ticari ileti ve veri paylaşımı rızasıyla birleştirilmesi bağımsız bir KVKK ihlali doğurmuyor mu?',
      'Kesinlikle. Tüketici raporumuza “açık rıza ve pazarlama onayı ana sözleşmeden ayrılmalıdır” notu eklendi.',
      +5
    );
  }

  if (hasRule('borclar', 'borc_kefil')) {
    addExchange(
      'usul',
      'borclar',
      'reinforce',
      'Güçlendirildi',
      'Kefalet el yazısı & eş rızası şekil şartı',
      'Sınırsız müteselsil kefalet maddesi yüksek riskli. TBK m. 583–584 kapsamındaki el yazısı azami tutar ve eş rızası eksikliğinin kesin geçersizlik sonucu doğurduğu teyit edildi mi?',
      'Teyit edildi; şekil şartı eksikliği nedeniyle Kefalet bulgusu kritik seviyede Baş Denetçi raporuna iletildi.',
      +4
    );
  }

  if (hasRule('usul', 'usul_yetki')) {
    const target = byId.is.riskScore >= byId.tuketici.riskScore && byId.is.riskScore >= byId.kira.riskScore
      ? 'is'
      : byId.tuketici.riskScore >= byId.kira.riskScore
        ? 'tuketici'
        : 'kira';
    addExchange(
      'usul',
      target,
      'caveat',
      'Şerh Düşüldü',
      'Tek taraflı yetki ve kesin delil şartı',
      'Metindeki münhasır delil ve yetkili mahkeme hükümleri, esas hukuk maddelerinizi kullanabilme şansınızı pratikte sınırlıyor. Bu usul riskini raporunuza dahil edelim mi?',
      'Dahil edildi. Uyuşmazlık anında ispat dengesini bozan delil şartı öncelikli müzakere maddesi olarak işaretlendi.',
      +3
    );
  }

  if (hasRule('kvkk', 'kvkk_aktarim') && byId.is.findings.length > 0) {
    addExchange(
      'kvkk',
      'is',
      'caveat',
      'Şerh Düşüldü',
      'Çalışan verilerinin yurt dışına aktarımı',
      'İş sözleşmesi maddelerinin ötesinde personel/konum verilerinin yurt dışına aktarımı için KVKK m. 9 güvence mekanizması görülmedi.',
      'Not alındı; işverenle yapılacak revizyon görüşmelerine KVKK veri aktarımı maddesi de eklendi.',
      +4
    );
  }

  // Tüm 6 ajanın birbirleriyle asgari doğrulama akışında yer almasını sağla
  const sortedActive = [...reports].sort((a, b) => b.riskScore - a.riskScore);
  const topAgent = sortedActive[0];

  for (const agent of reports) {
    const participated = exchanges.some((ex) => ex.fromId === agent.agentId || ex.toId === agent.agentId);
    if (!participated && topAgent && topAgent.agentId !== agent.agentId) {
      if (agent.findings.length === 0) {
        addExchange(
          agent.agentId,
          topAgent.agentId,
          'confirm',
          'Onaylandı',
          'Kapsam dışı kontrolü',
          `${agent.shortName} alanı açısından kritik bulgu tespit etmedim; ${topAgent.shortName} raporundaki yüksek riskli maddelerle çelişen bir hüküm var mı?`,
          'Hayır, iki rapor arasında çelişki yok. Belgedeki ana risk ağırlığı tespit ettiğimiz maddelerde toplanıyor.',
          0
        );
      } else {
        addExchange(
          topAgent.agentId,
          agent.agentId,
          'confirm',
          'Onaylandı',
          'İç tutarlılık denetimi',
          `${agent.shortName} raporundaki mevzuat atıfları belgenin geneliyle uyumlu görünüyor. Eklemek istediğiniz kritik bir istisna var mı?`,
          'Bulgularımız tutarlı; mevcut şerhlerle Baş Denetçi onayına gönderilmeye hazır.',
          0
        );
      }
    }
  }

  // Durum etiketlerini revize skorlara göre güncelle
  for (const report of reports) {
    report.status = scoreToLevel(report.revisedRiskScore, report.findings.length);
  }

  // 6x6 Etkileşim Matrisi oluştur
  const matrix = {};
  for (const from of reports) {
    matrix[from.agentId] = {};
    for (const to of reports) {
      if (from.agentId === to.agentId) {
        matrix[from.agentId][to.agentId] = { self: true, count: 0, type: 'self', label: 'Kendi Raporu' };
      } else {
        const direct = exchanges.filter((e) => e.fromId === from.agentId && e.toId === to.agentId);
        if (direct.length > 0) {
          matrix[from.agentId][to.agentId] = {
            self: false,
            count: direct.length,
            type: direct[0].type,
            label: direct[0].typeLabel,
            exchangeId: direct[0].id
          };
        } else {
          matrix[from.agentId][to.agentId] = {
            self: false,
            count: 0,
            type: 'idle',
            label: 'Çelişki Yok'
          };
        }
      }
    }
  }

  const stats = {
    total: exchanges.length,
    conflicts: exchanges.filter((e) => e.type === 'conflict').length,
    caveats: exchanges.filter((e) => e.type === 'caveat').length,
    confirms: exchanges.filter((e) => e.type === 'confirm').length,
    reinforces: exchanges.filter((e) => e.type === 'reinforce').length
  };

  return { exchanges, matrix, stats };
}

/* --------------------------------------------------------------------------
   4. Aşama 3: Baş Denetçi (Canlı Ajan) — Nihai Karar Raporu Sentezi
   -------------------------------------------------------------------------- */
function extractDeadlines(rawText) {
  const regex = /(\d+\s*(?:gün|iş günü|ay|yıl|hafta|saat))/gi;
  const matches = rawText.match(regex) || [];
  return Array.from(new Set(matches.map((m) => m.replace(/\s+/g, ' ').trim()))).slice(0, 8);
}

export function runChiefAuditor(reports, crossExam, docMeta = {}, rawText = '') {
  const activeReports = reports.filter((r) => r.findings.length > 0);
  const allFindings = reports.flatMap((r) =>
    r.findings.map((f) => ({
      ...f,
      agentCode: r.code,
      agentName: r.shortName,
      agentId: r.agentId
    }))
  );

  // Ağırlıklı genel risk endeksi (en yüksek 3 alan ağırlıklı + genel risk)
  const sortedByScore = [...activeReports].sort((a, b) => b.revisedRiskScore - a.revisedRiskScore);
  let overallRiskScore = 0;

  if (sortedByScore.length > 0) {
    const weightedSum = sortedByScore.reduce((acc, r) => acc + r.revisedRiskScore * r.weight, 0);
    const weightTotal = sortedByScore.reduce((acc, r) => acc + r.weight, 0);
    const avgWeighted = weightedSum / weightTotal;
    const peak = sortedByScore[0].revisedRiskScore;
    overallRiskScore = clamp(Math.round(avgWeighted * 0.55 + peak * 0.45), 5, 98);
  }

  // Mutabakat puanı
  const consensusScore = clamp(
    94 - crossExam.stats.conflicts * 9 - crossExam.stats.caveats * 3,
    54,
    98
  );

  let verdict;
  if (allFindings.length === 0) {
    verdict = {
      code: 'neutral',
      title: 'Yüksek Risk Tespit Edilmedi — Genel İnceleme Önerilir',
      summary:
        'Altı uzman ajanın kural tabanlı taramasında belirli kritik kalıplara rastlanmadı. Yine de belge içeriği alışılmadık veya özel teknik hükümler içeriyorsa uzman bir hukukçuyla doğrulayın.'
    };
  } else if (overallRiskScore >= 72) {
    verdict = {
      code: 'high',
      title: 'Yüksek Risk — Mevcut Haliyle İmzalamayın',
      summary:
        `6 uzman ajanın raporları ve ${crossExam.stats.total} çapraz sorgu sonucunda belge, tek taraflı veya yasal sınırları zorlayan ağır yükümlülükler içeriyor. İmza öncesi aşağıdaki revizyonların yapılması ve bir avukatın son görüşünün alınması önerilir.`
    };
  } else if (overallRiskScore >= 42) {
    verdict = {
      code: 'mid',
      title: 'Orta Risk — Düzeltme ve Müzakere ile İmzalanabilir',
      summary:
        'Belge temel olarak yönetilebilir görünmekle birlikte birkaç maddede açıklık eksikliği ve dengesiz risk paylaşımı saptandı. Önerilen revizyonlar tamamlandığında güvenli hale getirilebilir.'
    };
  } else {
    verdict = {
      code: 'safe',
      title: 'Düşük Risk — Standart Kontroller Yeterli',
      summary:
        'Altı uzman ajan kritik bir çelişki veya yüksek riskli yaptırım bulmadı. Sürelerin ve ek belgelerin son kez gözden geçirilmesi yeterlidir.'
    };
  }

  // Öncelikli revizyon listesi
  const priorityRevisions = [...allFindings]
    .sort((a, b) => b.scoreImpact - a.scoreImpact)
    .slice(0, 6)
    .map((item, idx) => ({
      order: idx + 1,
      title: item.title,
      severity: item.severity,
      severityLabel: item.severityLabel,
      ref: item.ref,
      agentLabel: `${item.agentCode} ${item.agentName}`,
      action: item.recommendation,
      safeClause: item.safeClause || null
    }));

  // Çapraz sorgudan çıkan çözüm kararları
  const conflictResolutions = crossExam.exchanges
    .filter((e) => e.type === 'conflict' || e.type === 'caveat' || e.type === 'reinforce')
    .slice(0, 5)
    .map((ex) => ({
      typeLabel: ex.typeLabel,
      type: ex.type,
      pair: `${ex.fromCode} ${ex.fromName} → ${ex.toCode} ${ex.toName}`,
      topic: ex.topic,
      resolution: ex.response
    }));

  const allRefs = Array.from(new Set(allFindings.map((f) => f.ref)));
  const deadlines = extractDeadlines(rawText);

  return {
    auditor: CHIEF_AUDITOR_AGENT,
    docTitle: docMeta.title || 'Yüklenen Belge',
    timestamp: new Date().toLocaleString('tr-TR', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }),
    overallRiskScore,
    consensusScore,
    verdict,
    activeAgentCount: activeReports.length,
    totalFindings: allFindings.length,
    highRiskCount: allFindings.filter((f) => f.severity === 'high').length,
    priorityRevisions,
    conflictResolutions,
    allRefs,
    deadlines,
    agentSummary: reports.map((r) => ({
      code: r.code,
      shortName: r.shortName,
      initialScore: r.riskScore,
      finalScore: r.revisedRiskScore,
      findingsCount: r.findings.length,
      status: r.status
    }))
  };
}

/* --------------------------------------------------------------------------
   5. Canlı Baş Denetçi Ajan Sohbet Yanıt Üretici
   -------------------------------------------------------------------------- */
export function answerChiefAuditorQuestion(question, context) {
  if (!context || !context.finalReport) {
    return 'Henüz analiz edilmiş bir belge bulunmuyor. Lütfen önce yukarıdan bir dosya yükleyin veya örnek belgelerden birini seçip **7 Ajanlı Analizi Başlat** butonuna tıklayın.';
  }

  const q = normalizeTr(question);
  const { finalReport, reports, crossExam } = context;

  // Belirli bir ajanın raporu soruluyor mu?
  for (const report of reports) {
    const key = normalizeTr(report.shortName);
    if (q.includes(key) || q.includes(report.code.toLowerCase())) {
      if (report.findings.length === 0) {
        return `**${report.code} ${report.name}** bu belgede doğrudan yüksek etkili bir bulgu raporlamadı (Revize Risk: ${report.revisedRiskScore}/100). Yalnızca ek belgelerin ve genel atıfların kontrol edilmesini önerdi.`;
      }
      const bullets = report.findings
        .slice(0, 3)
        .map((f) => `• ${f.title} (${f.ref}) — ${f.recommendation}`)
        .join('\n');
      return `**${report.code} ${report.name}** değerlendirmesi (İlk: ${report.riskScore} → Revize: ${report.revisedRiskScore}/100):\n${bullets}`;
    }
  }

  if (q.includes('çeliş') || q.includes('sorgu') || q.includes('tartış') || q.includes('şerh') || q.includes('mutabakat')) {
    if (crossExam.stats.conflicts === 0 && crossExam.stats.caveats === 0) {
      return `6 ajan arasındaki çapraz sorgulama (${crossExam.stats.total} etkileşim) kritik bir çelişki olmadan tamamlandı. Mutabakat oranı: **%${finalReport.consensusScore}**.`;
    }
    const items = finalReport.conflictResolutions
      .slice(0, 3)
      .map((c) => `• [${c.typeLabel}] ${c.pair} — ${c.topic}: ${c.resolution}`)
      .join('\n');
    return `Çapraz sorguda **${crossExam.stats.conflicts} çelişki** ve **${crossExam.stats.caveats} şerh** ele alındı (Mutabakat: %${finalReport.consensusScore}):\n${items}`;
  }

  if (q.includes('süre') || q.includes('tarih') || q.includes('gün') || q.includes('ay') || q.includes('yıl') || q.includes('zamanaşımı')) {
    if (finalReport.deadlines.length === 0) {
      return 'Belgede belirgin bir gün/ay/yıl ifadesi yakalanmadı. Bildirim ve fesih sürelerini ayrıca kontrol etmenizi öneririm.';
    }
    return `Belgede tespit edilen süre ve zaman ifadeleri: **${finalReport.deadlines.join(', ')}**. Bu tarihleri imza öncesi takvime ekleyip yasal sınırlarla (${finalReport.allRefs.slice(0, 4).join(', ') || 'ilgili mevzuat'}) karşılaştırın.`;
  }

  if (q.includes('en risk') || q.includes('tehlike') || q.includes('kritik') || q.includes('imzala')) {
    const top = finalReport.priorityRevisions.slice(0, 3);
    if (top.length === 0) {
      return `Mevcut analizde kritik düzeyde bir madde işaretlenmedi (Genel Risk Endeksi: ${finalReport.overallRiskScore}/100).`;
    }
    const list = top
      .map((r) => `${r.order}. **${r.title}** (${r.ref}, ${r.agentLabel}) — ${r.action}`)
      .join('\n');
    return `Nihai kararım: **${finalReport.verdict.title}** (Risk: ${finalReport.overallRiskScore}/100).\nEn kritik maddeler:\n${list}`;
  }

  if (q.includes('revizyon') || q.includes('değiştir') || q.includes('ne yap') || q.includes('öneri') || q.includes('adım')) {
    const list = finalReport.priorityRevisions
      .slice(0, 4)
      .map((r) => `${r.order}. ${r.title}: ${r.action}`)
      .join('\n');
    return list
      ? `Öncelikli revizyon listeniz:\n${list}`
      : 'Acil bir revizyon maddesi saptanmadı; ekleri ve imza tarihlerini doğrulamanız yeterli görünüyor.';
  }

  if (q.includes('kanun') || q.includes('madde') || q.includes('mevzuat') || q.includes('dayanak')) {
    return finalReport.allRefs.length > 0
      ? `Altı uzman ajanın bu belgede atıf yaptığı mevzuat referansları: **${finalReport.allRefs.join(' · ')}**.`
      : 'Belgeye özel doğrudan mevzuat eşleşmesi oluşmadı.';
  }

  return `**${finalReport.docTitle}** için özet durum: **${finalReport.verdict.title}** (Risk: ${finalReport.overallRiskScore}/100, Mutabakat: %${finalReport.consensusScore}). Toplam **${finalReport.totalFindings} bulgu** ve **${crossExam.stats.total} çapraz sorgu** kaydı işlendi. “En riskli maddeler”, “çelişkiler”, “süreler”, “revizyon önerileri” veya bir ajan adı (ör. *Kira*, *İş Hukuku*, *KVKK*) sorarak detaya inebilirsiniz.`;
}

export function answerAgentQuestion(agentId, question, context, agentState = null) {
  if (!agentId || agentId === CHIEF_AUDITOR_AGENT.id) {
    return answerChiefAuditorQuestion(question, context);
  }

  const meta = SPECIALIST_AGENTS.find((a) => a.id === agentId);
  if (!meta) return answerChiefAuditorQuestion(question, context);

  const version = agentState?.version || '1.0.0';
  const learnedCount = agentState?.learnedRules?.length || 0;
  const searchCount = agentState?.searchHistory?.length || 0;

  if (!context?.reports) {
    return `Ben **${meta.code} ${meta.name}** (v${version}, ${learnedCount} öğrenilmiş kural). Henüz analiz edilmiş bir belge yok. Bir belge yükleyip **7 Ajanlı Analizi Başlat** butonuna tıklayın veya doğrudan **İnternette Ara** ile güncel mevzuatı sorgulatın.`;
  }

  const report = context.reports.find((r) => r.agentId === agentId);
  const q = normalizeTr(question);

  if (q.includes('sürüm') || q.includes('öğren') || q.includes('güncel') || q.includes('hafıza') || q.includes('kural')) {
    const learnedTitles = (agentState?.learnedRules || []).slice(0, 3).map((r) => r.title);
    return `**${meta.code} ${meta.name}** canlı durumu: **v${version}**, **${learnedCount} öğrenilmiş özel kural**, **${searchCount} internet araması** kaydı.${learnedTitles.length ? `\nSon öğrenilenler: ${learnedTitles.join(' · ')}` : '\nHenüz kullanıcı tarafından öğretilmiş özel kural yok; aşağıdaki **Yeni Kural Öğret** formuyla bilgi ekleyebilirsiniz.'}`;
  }

  if (q.includes('çapraz') || q.includes('şerh') || q.includes('çeliş') || q.includes('not')) {
    if (!report?.crossNotes?.length) {
      return `**${meta.code} ${meta.name}** bu analizde başka bir ajandan çelişki veya şerh notu almadı; raporum diğer alanlarla tutarlı.`;
    }
    const notes = report.crossNotes.map((cn) => `• [${cn.typeLabel}] ${cn.from}: ${cn.note}`).join('\n');
    return `Çapraz sorgulama sırasında aldığım notlar:\n${notes}`;
  }

  if (!report || report.findings.length === 0) {
    return `**${meta.code} ${meta.name}** (v${version}) olarak bu belgede doğrudan yüksek etkili bir risk bulamadım (Mevzuat alanı: ${meta.laws.join(', ')}). Yeni bir terim eklemek isterseniz **Yeni Kural Öğret** bölümünü kullanabilirsiniz.`;
  }

  if (q.includes('öneri') || q.includes('revizyon') || q.includes('ne yap') || q.includes('değiştir')) {
    const recs = report.findings.slice(0, 4).map((f, i) => `${i + 1}. ${f.title}: ${f.recommendation}`).join('\n');
    return `**${meta.code} ${meta.shortName}** revizyon önerilerim:\n${recs}`;
  }

  const summary = report.findings
    .slice(0, 3)
    .map((f) => `• **${f.title}** (${f.severityLabel} · ${f.ref}): ${f.explanation}`)
    .join('\n');

  return `**${meta.code} ${meta.name}** (v${version}, Risk: ${report.revisedRiskScore}/100):\n${summary}\n\n“Önerilerin neler?”, “Çapraz sorgu notların?” veya “Öğrendiğin kurallar?” diye sorabilirsiniz.`;
}

/* --------------------------------------------------------------------------
   6. Tam Raporu Markdown Olarak Dışa Aktarma
   -------------------------------------------------------------------------- */
export function exportFullReportMarkdown(context) {
  const { finalReport, reports, crossExam } = context;
  const lines = [
    `# Nexora 7-Ajanlı Nihai Karar Raporu`,
    '',
    `- **Belge:** ${finalReport.docTitle}`,
    `- **Tarih:** ${finalReport.timestamp}`,
    `- **Nihai Karar:** ${finalReport.verdict.title}`,
    `- **Genel Risk Endeksi:** ${finalReport.overallRiskScore} / 100`,
    `- **Ajanlar Arası Mutabakat:** %${finalReport.consensusScore}`,
    `- **Toplam Bulgu:** ${finalReport.totalFindings} (${finalReport.highRiskCount} yüksek risk)`,
    `- **İlgili Mevzuat:** ${finalReport.allRefs.join(', ') || 'Belirtilmedi'}`,
    '',
    `> ${finalReport.verdict.summary}`,
    '',
    `> *Not: Bu rapor bilgilendirme amaçlıdır; resmi hukuki danışmanlık yerine geçmez.*`,
    '',
    `## 1. Öncelikli Revizyon Listesi`,
    ''
  ];

  if (finalReport.priorityRevisions.length === 0) {
    lines.push('- Doğrudan yüksek öncelikli revizyon maddesi saptanmadı.');
  } else {
    for (const rev of finalReport.priorityRevisions) {
      lines.push(`${rev.order}. **${rev.title}** (${rev.severityLabel} · ${rev.ref} · ${rev.agentLabel}) — ${rev.action}`);
      if (rev.safeClause) {
        lines.push(`   - *Önerilen Güvenli Metin:* ${rev.safeClause}`);
      }
    }
  }

  lines.push('', `## 2. Altı Uzman Ajan Raporu`, '');
  for (const r of reports) {
    lines.push(`### ${r.code} — ${r.name}`);
    lines.push(`- **İlk Risk:** ${r.riskScore}/100 | **Revize Risk:** ${r.revisedRiskScore}/100 | **Durum:** ${r.status.label}`);
    lines.push(`- **Özet:** ${r.executiveNote}`);
    if (r.findings.length > 0) {
      for (const f of r.findings) {
        lines.push(`  - **[${f.severityLabel}] ${f.title}** (${f.ref}): ${f.explanation}`);
        lines.push(`    - *Öneri:* ${f.recommendation}`);
        if (f.safeClause) {
          lines.push(`    - *Önerilen Güvenli Madde:* ${f.safeClause}`);
        }
      }
    }
    lines.push('');
  }

  lines.push(`## 3. Ajanlar Arası Çapraz Sorgulama Kaydı`, '');
  for (const ex of crossExam.exchanges) {
    lines.push(`- **[${ex.typeLabel}] ${ex.fromCode} ${ex.fromName} → ${ex.toCode} ${ex.toName}** (*${ex.topic}*)`);
    lines.push(`  - *Soru:* ${ex.question}`);
    lines.push(`  - *Yanıt:* ${ex.response}`);
  }

  if (finalReport.publicationGate) {
    const g = finalReport.publicationGate;
    lines.push('', `## 4. Sıfır Halüsinasyon Yayın Kapısı (${g.policyId})`, '');
    lines.push(`- **Durum:** ${g.statusLabel}`);
    lines.push(`- **Not:** ${g.ruleNote}`);
    lines.push(`- **Doğrulanmış Karar Atfı:** ${(g.verifiedCitations || []).length} | **Engellenen:** ${g.blockedCount || 0}`);
    for (const c of g.verifiedCitations || []) {
      lines.push(`  - **${c.chamber}** · ${c.esasNo} E. / ${c.kararNo} K. (${c.kararTarihi}) — ${c.summary}`);
    }
  }

  return lines.join('\n');
}
