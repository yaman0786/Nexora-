/* ==========================================================================
   Nexora — Esnek 11 Milyon Yargıtay Kararı Bağlayıcısı (Corpus Adapter)
   Kullanıcının sunucusundaki veri formatı kesinleştiğinde yalnızca .env
   üzerinden veya alan eşleme haritasıyla bağlanır; tüm sonuçlar yine
   3-Kilit Sıfır Halüsinasyon kapısından geçirilir.
   ========================================================================== */

import { isDecisionPublishable, searchVerifiedDecisions } from './yargitay-verifier.mjs';

const DEFAULT_FIELD_MAP = {
  chamber: 'chamber',
  esasNo: 'esasNo',
  kararNo: 'kararNo',
  kararTarihi: 'kararTarihi',
  summary: 'summary',
  fullText: 'fullText',
  lawRefs: 'lawRefs',
  keywords: 'keywords',
  agentDomains: 'agentDomains',
  sourceUrl: 'sourceUrl',
  verified: 'verified',
  published: 'published',
  finalized: 'finalized'
};

export function mapExternalRecord(raw, customFieldMap = {}) {
  if (!raw || typeof raw !== 'object') return null;
  const fm = { ...DEFAULT_FIELD_MAP, ...customFieldMap };
  return {
    chamber: raw[fm.chamber],
    esasNo: raw[fm.esasNo],
    kararNo: raw[fm.kararNo],
    kararTarihi: raw[fm.kararTarihi],
    summary: raw[fm.summary] ?? raw[fm.fullText] ?? '',
    fullText: raw[fm.fullText] ?? '',
    lawRefs: raw[fm.lawRefs] ?? [],
    keywords: raw[fm.keywords] ?? [],
    agentDomains: raw[fm.agentDomains] ?? [],
    sourceUrl: raw[fm.sourceUrl] ?? null,
    verified: raw[fm.verified],
    published: raw[fm.published],
    finalized: raw[fm.finalized]
  };
}

export function getActiveAdapterInfo() {
  const mode = (process.env.YARGITAY_ADAPTER || 'local_json').toLowerCase().trim();
  const hasRestUrl = Boolean((process.env.YARGITAY_API_URL || '').trim());
  return {
    mode: mode === 'rest_api' && hasRestUrl ? 'rest_api' : 'local_json',
    endpointConfigured: hasRestUrl,
    supportedModes: ['local_json', 'rest_api'],
    plannedScaleBackends: ['postgresql_fts_pgvector', 'opensearch_bm25', 'sqlite_fts5']
  };
}

export async function queryCorpusDecisions(query, { agentId = null, limit = 5 } = {}) {
  const adapter = getActiveAdapterInfo();

  if (adapter.mode === 'rest_api') {
    const apiUrl = process.env.YARGITAY_API_URL.trim();
    const token = (process.env.YARGITAY_API_TOKEN || '').trim();
    const url = new URL(apiUrl);
    url.searchParams.set('q', String(query || ''));
    url.searchParams.set('verified', 'true');
    url.searchParams.set('published', 'true');
    url.searchParams.set('finalized', 'true');
    url.searchParams.set('limit', String(limit));
    if (agentId) url.searchParams.set('agentId', agentId);

    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const resp = await fetch(url, { headers, signal: controller.signal });
      if (!resp.ok) {
        throw new Error(`Yargıtay API HTTP ${resp.status}`);
      }
      const data = await resp.json();
      const rawList = Array.isArray(data) ? data : data.results || data.items || [];
      // Savunma derinliği: Dış sunucudan gelen her kayıt da 3 kilitten geçirilir
      return rawList
        .map((item) => mapExternalRecord(item))
        .filter((mapped) => isDecisionPublishable(mapped).allowed)
        .slice(0, limit);
    } finally {
      clearTimeout(timer);
    }
  }

  return searchVerifiedDecisions(query, { agentId, limit });
}
