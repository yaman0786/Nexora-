/* ==========================================================================
   Nexora — Canlı İnternet ve Mevzuat Arama Adaptörü
   Yapılandırılmış arama sağlayıcısı varsa (Tavily / Serper / Brave) onu
   kullanır; yoksa açık uç noktalara gerçek ağ denemesi yapar ve sonucu
   dürüst biçimde raporlar. Hiçbir sahte arama sonucu üretmez.
   ========================================================================== */

const OFFICIAL_PORTALS = {
  kira: [
    { name: 'Mevzuat Bilgi Sistemi (TBK)', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6098&MevzuatTur=1&MevzuatTertip=5' },
    { name: 'Resmî Gazete', url: 'https://www.resmigazete.gov.tr/' }
  ],
  is: [
    { name: 'Mevzuat Bilgi Sistemi (4857 s. İşK)', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=4857&MevzuatTur=1&MevzuatTertip=5' },
    { name: 'Yargıtay Karar Arama', url: 'https://karararama.yargitay.gov.tr/' }
  ],
  tuketici: [
    { name: 'Mevzuat Bilgi Sistemi (6502 s. TKHK)', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6502&MevzuatTur=1&MevzuatTertip=5' },
    { name: 'Ticaret Bakanlığı Tüketici Portalı', url: 'https://tuketici.ticaret.gov.tr/' }
  ],
  borclar: [
    { name: 'Mevzuat Bilgi Sistemi (6098 s. TBK)', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6098&MevzuatTur=1&MevzuatTertip=5' },
    { name: 'Yargıtay Karar Arama', url: 'https://karararama.yargitay.gov.tr/' }
  ],
  kvkk: [
    { name: 'KVKK Kurumu Kararları', url: 'https://www.kvkk.gov.tr/Icerik/5406/Kurul-Kararlari' },
    { name: 'Mevzuat Bilgi Sistemi (6698 s. KVKK)', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6698&MevzuatTur=1&MevzuatTertip=5' }
  ],
  usul: [
    { name: 'Mevzuat Bilgi Sistemi (HMK)', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6100&MevzuatTur=1&MevzuatTertip=5' },
    { name: 'Resmî Gazete', url: 'https://www.resmigazete.gov.tr/' }
  ],
  auditor: [
    { name: 'Resmî Gazete', url: 'https://www.resmigazete.gov.tr/' },
    { name: 'Mevzuat Bilgi Sistemi', url: 'https://www.mevzuat.gov.tr/' }
  ]
};

async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function searchViaProvider(query) {
  const provider = (process.env.SEARCH_PROVIDER || '').toLowerCase().trim();
  const apiKey = (process.env.SEARCH_API_KEY || '').trim();
  if (!apiKey) return null;

  if (provider === 'tavily' || !provider) {
    const resp = await fetchWithTimeout('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: apiKey,
        query: `${query} Türk hukuku mevzuat`,
        max_results: 5,
        search_depth: 'basic'
      })
    });
    if (!resp.ok) throw new Error(`Tavily HTTP ${resp.status}`);
    const data = await resp.json();
    return {
      mode: 'live_api',
      modeLabel: 'Canlı Arama API (Tavily)',
      results: (data.results || []).map((r) => ({
        title: r.title,
        url: r.url,
        snippet: r.content,
        source: 'tavily'
      }))
    };
  }

  if (provider === 'serper') {
    const resp = await fetchWithTimeout('https://google.serper.dev/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-KEY': apiKey },
      body: JSON.stringify({ q: `${query} Türk hukuku mevzuat`, hl: 'tr', gl: 'tr', num: 5 })
    });
    if (!resp.ok) throw new Error(`Serper HTTP ${resp.status}`);
    const data = await resp.json();
    return {
      mode: 'live_api',
      modeLabel: 'Canlı Arama API (Serper)',
      results: (data.organic || []).map((r) => ({
        title: r.title,
        url: r.link,
        snippet: r.snippet,
        source: 'serper'
      }))
    };
  }

  if (provider === 'brave') {
    const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(`${query} Türk hukuku`)}&count=5`;
    const resp = await fetchWithTimeout(url, {
      headers: { Accept: 'application/json', 'X-Subscription-Token': apiKey }
    });
    if (!resp.ok) throw new Error(`Brave HTTP ${resp.status}`);
    const data = await resp.json();
    return {
      mode: 'live_api',
      modeLabel: 'Canlı Arama API (Brave)',
      results: (data.web?.results || []).map((r) => ({
        title: r.title,
        url: r.url,
        snippet: r.description,
        source: 'brave'
      }))
    };
  }

  return null;
}

async function searchOpenWeb(query) {
  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(`${query} mevzuat`)}&format=json&no_html=1&skip_disambig=1`;
  const resp = await fetchWithTimeout(url, {
    headers: { 'User-Agent': 'Nexora-Legal-Agent/1.0' }
  });
  if (!resp.ok) throw new Error(`DuckDuckGo HTTP ${resp.status}`);
  const data = await resp.json();

  const results = [];
  if (data.AbstractText && data.AbstractURL) {
    results.push({
      title: data.Heading || query,
      url: data.AbstractURL,
      snippet: data.AbstractText,
      source: 'duckduckgo'
    });
  }
  for (const topic of data.RelatedTopics || []) {
    if (topic.Text && topic.FirstURL) {
      results.push({
        title: topic.Text.split(' - ')[0].slice(0, 90),
        url: topic.FirstURL,
        snippet: topic.Text,
        source: 'duckduckgo'
      });
    }
    if (results.length >= 5) break;
  }

  return {
    mode: 'live_open_web',
    modeLabel: 'Açık Web Arama (DuckDuckGo)',
    results
  };
}

export async function performLiveSearch(agentId, query) {
  const checkedAt = new Date().toISOString();
  const portals = OFFICIAL_PORTALS[agentId] || OFFICIAL_PORTALS.auditor;
  const cleanQuery = String(query || '').trim() || 'güncel Türk mevzuatı';

  try {
    const providerResult = await searchViaProvider(cleanQuery);
    if (providerResult) {
      return {
        checkedAt,
        query: cleanQuery,
        online: true,
        ...providerResult,
        officialPortals: portals
      };
    }
  } catch (err) {
    return {
      checkedAt,
      query: cleanQuery,
      online: false,
      mode: 'provider_error',
      modeLabel: `Arama Sağlayıcı Hatası (${err.message})`,
      results: [],
      officialPortals: portals,
      note: 'SEARCH_API_KEY isteği başarısız oldu; resmi mevzuat bağlantıları doğrudan eklendi.'
    };
  }

  try {
    const openResult = await searchOpenWeb(cleanQuery);
    return {
      checkedAt,
      query: cleanQuery,
      online: true,
      ...openResult,
      officialPortals: portals,
      note:
        openResult.results.length === 0
          ? 'Açık web servisi yanıt verdi ancak bu sorgu için özet eşleşme döndürmedi. Tam web araması için .env dosyasına SEARCH_API_KEY (Tavily/Serper/Brave) ekleyebilirsiniz.'
          : undefined
    };
  } catch (err) {
    return {
      checkedAt,
      query: cleanQuery,
      online: false,
      mode: 'network_restricted',
      modeLabel: 'Ağ Kısıtlı / Arama API Yapılandırılmadı',
      results: [],
      officialPortals: portals,
      note: `Bu ortamdan dış arama erişilemiyor (${err.name === 'AbortError' ? 'zaman aşımı' : err.message}). Canlı internet aramasını açmak için sunucu ortamına SEARCH_API_KEY ve SEARCH_PROVIDER tanımlayın.`
    };
  }
}

export async function checkOfficialFeedConnectivity() {
  const checkedAt = new Date().toISOString();
  try {
    const resp = await fetchWithTimeout(
      'https://www.resmigazete.gov.tr/',
      { method: 'GET', headers: { 'User-Agent': 'Nexora-Legal-Agent/1.0' } },
      3500
    );
    if (resp.body && typeof resp.body.cancel === 'function') {
      await resp.body.cancel().catch(() => {});
    }
    return {
      checkedAt,
      reachable: resp.ok || resp.status < 500,
      status: resp.status,
      source: 'resmigazete.gov.tr'
    };
  } catch (err) {
    return {
      checkedAt,
      reachable: false,
      reason: err.name === 'AbortError' ? 'zaman aşımı' : err.message,
      source: 'resmigazete.gov.tr'
    };
  }
}

export { OFFICIAL_PORTALS };
