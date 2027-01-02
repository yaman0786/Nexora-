/* ==========================================================================
   Nexora — 7 Ajanlı Canlı Orkestratör Sunucusu (Sıfır Harici Bağımlılık)
   - Tüm 7 ajanı canlı olarak yönetir (A0 Baş Denetçi + A1–A6 Uzmanlar)
   - Kalıcı bilgi deposu ve geri bildirimle öz-gelişim sağlar
   - İnternet/mevzuat arama adaptörü ve periyodik öz-güncelleme çalıştırır
   - İsteğe bağlı LLM_API_KEY ortam değişkeni ile gerçek LLM moduna geçer
   ========================================================================== */

import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CHIEF_AUDITOR_AGENT, SPECIALIST_AGENTS } from '../scripts/agents-data.js';
import {
  answerAgentQuestion,
  runChiefAuditor,
  runCrossExamination,
  runSpecialistAnalysis
} from '../scripts/agent-engine.js';
import {
  appendEvolution,
  bumpPatch,
  getLearnedRulesMap,
  loadStore,
  recordFeedback,
  recordRun,
  recordSearch,
  saveStore
} from './knowledge-store.mjs';
import { checkOfficialFeedConnectivity, performLiveSearch } from './web-search.mjs';
import {
  ZERO_HALLUCINATION_POLICY,
  auditReportForPublication,
  auditTextCitations,
  filterUnverifiedCitations,
  getVerifierStats,
  ingestDecisionsBatch
} from './yargitay-verifier.mjs';
import { getActiveAdapterInfo, queryCorpusDecisions } from './corpus-adapter.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

// Sıfır bağımlılık .env yükleyici (mevcut ortam değişkenlerini ezmez)
try {
  const envRaw = await fs.readFile(path.join(ROOT_DIR, '.env'), 'utf-8');
  for (const line of envRaw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
} catch {
  // .env dosyası isteğe bağlıdır
}

const PORT = Number.parseInt(process.env.PORT || '4175', 10);
const HOST = process.env.HOST || '127.0.0.1';
const AUTO_SYNC_INTERVAL_MS = Number.parseInt(process.env.AUTO_SYNC_INTERVAL_MS || String(6 * 60 * 60 * 1000), 10);

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin'
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

let latestContext = null;

function sendJson(res, status, data) {
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 2 * 1024 * 1024) {
      const err = new Error('İstek boyutu sınırı aşıldı (en fazla 2 MB).');
      err.statusCode = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf-8');
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Geçersiz JSON gövdesi.');
    err.statusCode = 400;
    throw err;
  }
}

async function runSelfUpdateCycle(reason = 'manual') {
  const store = await loadStore();
  const feed = await checkOfficialFeedConnectivity();
  const now = new Date().toISOString();

  for (const agent of [CHIEF_AUDITOR_AGENT, ...SPECIALIST_AGENTS]) {
    const entry = store.agents[agent.id];
    entry.lastSyncAt = now;
    entry.state = 'live';
    if (feed.reachable) {
      entry.version = bumpPatch(entry.version);
    }
  }

  appendEvolution(store, {
    agentId: 'all',
    agentCode: 'A0–A6',
    type: 'sync',
    summary: feed.reachable
      ? `Öz-güncelleme (${reason}) tamamlandı: ${feed.source} erişildi (HTTP ${feed.status}), 7 ajan sürümü doğrulandı.`
      : `Öz-güncelleme denetimi (${reason}) tamamlandı: dış mevzuat kaynağına erişilemedi (${feed.reason}), yerel kurallar korundu.`
  });

  await saveStore(store);
  return { feed, updatedAt: now, agents: store.agents, evolutionLog: store.evolutionLog.slice(0, 25) };
}

async function optionalLlmReply({ agent, question, context }) {
  const apiKey = (process.env.LLM_API_KEY || '').trim();
  const apiUrl = (process.env.LLM_API_URL || 'https://api.openai.com/v1/chat/completions').trim();
  if (!apiKey) return null;

  const model = (process.env.LLM_MODEL || 'gpt-4o-mini').trim();
  const verifiedList = (context?.publicationGate?.verifiedCitations || [])
    .slice(0, 6)
    .map((d) => `${d.chamber} ${d.esasNo} E., ${d.kararNo} K. (${d.kararTarihi}): ${d.summary}`)
    .join('\n');

  const sysPrompt = [
    `Sen Nexora platformunda görevli ${agent.code} ${agent.name} (${agent.role}) ajanısın. Uzmanlığın: ${agent.specialty}.`,
    `DEĞİŞMEZ KURAL (SIFIR HALÜSİNASYON · ${ZERO_HALLUCINATION_POLICY.id}):`,
    `Yalnızca aşağıda verilen doğrulanmış, yayınlanmış ve kesinleşmiş kararlara atıf yapabilirsin.`,
    `Doğrulanmamış, yayınlanmamış veya kesinleşmemiş hiçbir karar/belge paylaşma. Aşağıda karar yoksa ASLA Esas/Karar numarası uydurma; "Doğrulanmış Yargıtay kararı havuzda bulunamadı" diye açıkça belirt.`,
    verifiedList ? `DOĞRULANMIŞ KARARLAR:\n${verifiedList}` : 'DOĞRULANMIŞ KARARLAR: Şu an bu konu için havuzda doğrulanmış karar yok.'
  ].join('\n');

  const summaryContext = context?.finalReport
    ? `Analiz edilen belge: ${context.finalReport.docTitle}. Genel Risk: ${context.finalReport.overallRiskScore}/100. Mutabakat: %${context.finalReport.consensusScore}. Mevzuat: ${context.finalReport.allRefs.join(', ')}.`
    : 'Henüz analiz edilmiş bir belge yok.';

  const resp = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: `${sysPrompt}\n\n${summaryContext}` },
        { role: 'user', content: question }
      ],
      temperature: 0.0
    })
  });

  if (!resp.ok) return null;
  const data = await resp.json();
  return data.choices?.[0]?.message?.content?.trim() || null;
}

async function handleApi(req, res, url) {
  const store = await loadStore();
  const pathname = url.pathname;

  if (req.method === 'GET' && pathname === '/api/health') {
    const verifier = await getVerifierStats();
    return sendJson(res, 200, {
      ok: true,
      server: 'Nexora Live 7-Agent Orchestrator',
      totalAgents: 7,
      zeroHallucinationPolicy: ZERO_HALLUCINATION_POLICY.id,
      verifiedDecisions: verifier.verifiedCount,
      quarantinedDecisions: verifier.quarantinedCount,
      llmConfigured: Boolean(process.env.LLM_API_KEY),
      searchConfigured: Boolean(process.env.SEARCH_API_KEY),
      searchProvider: process.env.SEARCH_PROVIDER || (process.env.SEARCH_API_KEY ? 'tavily' : 'open_web'),
      autoSyncIntervalMs: AUTO_SYNC_INTERVAL_MS,
      updatedAt: store.updatedAt
    });
  }

  if (req.method === 'GET' && pathname === '/api/yargitay/policy') {
    const verifier = await getVerifierStats();
    return sendJson(res, 200, { ok: true, adapter: getActiveAdapterInfo(), ...verifier });
  }

  if (req.method === 'GET' && pathname === '/api/yargitay/search') {
    const q = url.searchParams.get('q') || '';
    const agentId = url.searchParams.get('agentId') || null;
    const limit = Math.min(20, Math.max(1, Number.parseInt(url.searchParams.get('limit') || '8', 10) || 8));
    const results = await queryCorpusDecisions(q, { agentId, limit });
    const verifier = await getVerifierStats();
    return sendJson(res, 200, {
      ok: true,
      policyId: ZERO_HALLUCINATION_POLICY.id,
      adapter: getActiveAdapterInfo().mode,
      query: q,
      verifiedCount: verifier.verifiedCount,
      quarantinedCount: verifier.quarantinedCount,
      results
    });
  }

  if (req.method === 'POST' && pathname === '/api/yargitay/ingest') {
    const body = await readBody(req);
    const records = Array.isArray(body) ? body : body.decisions;
    if (!Array.isArray(records)) {
      return sendJson(res, 400, { ok: false, error: 'decisions dizisi (JSON array) gönderilmelidir.' });
    }
    const result = await ingestDecisionsBatch(records);
    appendEvolution(store, {
      agentId: 'auditor',
      agentCode: 'ZH',
      type: 'sync',
      summary: `Yargıtay 3-kilit doğrulaması: ${result.accepted} karar kabul, ${result.quarantined} karar karantinaya alındı (mükerrer: ${result.duplicates}).`
    });
    await saveStore(store);
    return sendJson(res, 200, {
      ok: true,
      policyId: ZERO_HALLUCINATION_POLICY.id,
      ...result,
      evolutionLog: store.evolutionLog.slice(0, 30)
    });
  }

  if (req.method === 'GET' && pathname === '/api/agents') {
    const verifier = await getVerifierStats();
    return sendJson(res, 200, {
      ok: true,
      capabilities: {
        liveAgents: 7,
        persistentMemory: true,
        zeroHallucinationGate: true,
        zeroHallucinationPolicy: ZERO_HALLUCINATION_POLICY,
        corpusAdapter: getActiveAdapterInfo(),
        llmConfigured: Boolean(process.env.LLM_API_KEY),
        searchConfigured: Boolean(process.env.SEARCH_API_KEY),
        searchProvider: process.env.SEARCH_PROVIDER || (process.env.SEARCH_API_KEY ? 'tavily' : 'open_web')
      },
      yargitay: verifier,
      totalRuns: store.totalRuns,
      agents: store.agents,
      recentRuns: store.recentRuns.slice(0, 10),
      evolutionLog: store.evolutionLog.slice(0, 30)
    });
  }

  if (req.method === 'GET' && pathname === '/api/evolution') {
    return sendJson(res, 200, {
      ok: true,
      evolutionLog: store.evolutionLog,
      totalRuns: store.totalRuns,
      recentRuns: store.recentRuns
    });
  }

  if (req.method === 'POST' && pathname === '/api/analyze') {
    const body = await readBody(req);
    const text = String(body.text || '').trim();
    const title = String(body.title || 'Yüklenen Hukuki Belge').trim();
    if (text.length < 20) {
      return sendJson(res, 400, { ok: false, error: 'Lütfen en az 20 karakterlik belge metni girin.' });
    }

    const learnedRulesMap = getLearnedRulesMap(store);
    const reports = runSpecialistAnalysis(text, { title }, learnedRulesMap);
    const crossExam = runCrossExamination(reports);
    const finalReport = runChiefAuditor(reports, crossExam, { title }, text);
    const publicationGate = await auditReportForPublication(reports, finalReport, queryCorpusDecisions);
    finalReport.publicationGate = publicationGate;

    let liveSearchReport = null;
    if (body.enableLiveSearch) {
      const topRef = finalReport.allRefs[0] || title;
      liveSearchReport = await performLiveSearch('auditor', `${topRef} güncel değişiklik`);
      recordSearch(store, 'auditor', liveSearchReport);
    }

    latestContext = { docMeta: { title }, rawText: text, reports, crossExam, finalReport, publicationGate };
    recordRun(store, {
      docTitle: title,
      overallRiskScore: finalReport.overallRiskScore,
      consensusScore: finalReport.consensusScore,
      totalFindings: finalReport.totalFindings,
      crossExamCount: crossExam.stats.total
    });
    await saveStore(store);

    return sendJson(res, 200, {
      ok: true,
      reports,
      crossExam,
      finalReport,
      publicationGate,
      liveSearchReport,
      agents: store.agents,
      evolutionLog: store.evolutionLog.slice(0, 30)
    });
  }

  if (req.method === 'POST' && pathname === '/api/agents/sync') {
    const result = await runSelfUpdateCycle('manual');
    return sendJson(res, 200, { ok: true, ...result });
  }

  const chatMatch = pathname.match(/^\/api\/agents\/([a-z]+)\/chat$/);
  if (req.method === 'POST' && chatMatch) {
    const agentId = chatMatch[1];
    const agent =
      agentId === CHIEF_AUDITOR_AGENT.id
        ? CHIEF_AUDITOR_AGENT
        : SPECIALIST_AGENTS.find((a) => a.id === agentId);
    if (!agent) return sendJson(res, 404, { ok: false, error: 'Ajan bulunamadı.' });

    const body = await readBody(req);
    const question = String(body.question || '').trim();
    if (!question) return sendJson(res, 400, { ok: false, error: 'Soru boş olamaz.' });

    const context = body.context?.finalReport ? body.context : latestContext;
    let reply = null;
    let source = 'local_live_engine';

    try {
      reply = await optionalLlmReply({ agent, question, context });
      if (reply) source = 'llm_api';
    } catch {
      reply = null;
    }

    if (!reply) {
      reply = answerAgentQuestion(agentId, question, context, store.agents[agentId]);
    }

    // DEĞİŞMEZ KURAL: Her sohbet yanıtı çıkışta 3-kilit künye filtresinden geçer
    const verifiedPool = context?.publicationGate?.verifiedCitations || [];
    const filterResult = filterUnverifiedCitations(reply, verifiedPool);

    return sendJson(res, 200, {
      ok: true,
      agentId,
      source,
      agentVersion: store.agents[agentId]?.version || '1.0.0',
      reply: filterResult.text,
      citationGate: {
        policyId: ZERO_HALLUCINATION_POLICY.id,
        passed: filterResult.passed,
        blockedCount: filterResult.blockedCitations.length
      }
    });
  }

  const searchMatch = pathname.match(/^\/api\/agents\/([a-z]+)\/search$/);
  if (req.method === 'POST' && searchMatch) {
    const agentId = searchMatch[1];
    if (!store.agents[agentId]) {
      return sendJson(res, 404, { ok: false, error: 'Ajan bulunamadı.' });
    }
    const body = await readBody(req);
    const result = await performLiveSearch(agentId, body.query);
    recordSearch(store, agentId, result);
    await saveStore(store);
    return sendJson(res, 200, {
      ok: true,
      agentId,
      result,
      agent: store.agents[agentId],
      evolutionLog: store.evolutionLog.slice(0, 30)
    });
  }

  const feedbackMatch = pathname.match(/^\/api\/agents\/([a-z]+)\/feedback$/);
  if (req.method === 'POST' && feedbackMatch) {
    const agentId = feedbackMatch[1];
    if (!store.agents[agentId]) {
      return sendJson(res, 404, { ok: false, error: 'Ajan bulunamadı.' });
    }
    const body = await readBody(req);
    const outcome = recordFeedback(store, agentId, body);
    await saveStore(store);
    return sendJson(res, 200, {
      ok: true,
      ...outcome,
      agents: store.agents,
      evolutionLog: store.evolutionLog.slice(0, 30)
    });
  }

  if (req.method === 'POST' && pathname === '/api/yargitay/verify-text') {
    const body = await readBody(req);
    const text = String(body.text || '').trim();
    if (!text) return sendJson(res, 400, { ok: false, error: 'Doğrulanacak metin boş olamaz.' });
    const audit = await auditTextCitations(text);
    return sendJson(res, 200, { ok: true, ...audit });
  }

  return sendJson(res, 404, { ok: false, error: 'API uç noktası bulunamadı.' });
}

async function serveStatic(req, res, url) {
  if (url.pathname === '/favicon.ico') {
    const svg = await fs.readFile(path.join(ROOT_DIR, 'assets', 'favicon.svg'));
    res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'image/svg+xml' });
    res.end(svg);
    return;
  }

  const safePath = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  const resolved = path.normalize(path.join(ROOT_DIR, safePath));

  // Dizin dışına çıkma ve sunucu/veritabanı/test/gizli dosya erişimini engelle
  const blockedPrefixes = ['/server', '/data', '/db', '/tests', '/.git'];
  const blockedFiles = ['/package.json', '/scripts/ingest-yargitay.mjs', '/scripts/sample-format-detector.mjs'];
  if (
    !resolved.startsWith(ROOT_DIR) ||
    blockedPrefixes.some((p) => safePath === p || safePath.startsWith(`${p}/`)) ||
    blockedFiles.includes(safePath) ||
    path.basename(resolved).startsWith('.')
  ) {
    res.writeHead(403, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Erişim engellendi');
    return;
  }

  try {
    const data = await fs.readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Dosya bulunamadı');
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
    } else {
      await serveStatic(req, res, url);
    }
  } catch (err) {
    sendJson(res, err.statusCode || 500, { ok: false, error: err.message || 'Sunucu hatası oluştu.' });
  }
});

server.listen(PORT, HOST, async () => {
  await loadStore();
  console.log(`Nexora 7-Ajanlı Canlı Sunucu çalışıyor: http://${HOST}:${PORT}`);
  console.log(`- Stüdyo: http://${HOST}:${PORT}/ajanlar.html`);
  console.log(`- Sözlük: http://${HOST}:${PORT}/sozluk.html`);
  console.log(`- Arama API: ${process.env.SEARCH_API_KEY ? `Etkin (${process.env.SEARCH_PROVIDER || 'tavily'})` : 'Açık web / yedek mod'}`);
  console.log(`- LLM API: ${process.env.LLM_API_KEY ? 'Etkin' : 'Yerel canlı kural + öğrenme motoru'}`);
  console.log(`- Yargıtay Adaptör: ${getActiveAdapterInfo().mode}`);
});

if (AUTO_SYNC_INTERVAL_MS >= 60_000) {
  const timer = setInterval(() => {
    runSelfUpdateCycle('scheduled').catch((err) => {
      console.error('Zamanlanmış öz-güncelleme hatası:', err.message);
    });
  }, AUTO_SYNC_INTERVAL_MS);
  timer.unref();
}
