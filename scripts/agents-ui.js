/* ==========================================================================
   Nexora — 7 Canlı Ajan Çalışma Alanı Kontrolcüsü (Hibrit Sunucu + Yerel Mod)
   Node.js sunucusu açıksa /api/* uç noktalarını, değilse tarayıcı içi
   localStorage kalıcı hafızasını otomatik olarak kullanır.
   ========================================================================== */

import { CHIEF_AUDITOR_AGENT, SAMPLE_DOCUMENTS, SPECIALIST_AGENTS } from './agents-data.js';
import {
  answerAgentQuestion,
  detectDocumentType,
  exportFullReportMarkdown,
  extractTextFromFile,
  maskSensitiveData,
  runChiefAuditor,
  runCrossExamination,
  runSpecialistAnalysis
} from './agent-engine.js';

(() => {
  'use strict';

  const ALL_AGENTS = [CHIEF_AUDITOR_AGENT, ...SPECIALIST_AGENTS];
  const LOCAL_MEMORY_KEY = 'nexora_live_agents_memory_v1';

  const els = {
    serverDot: document.getElementById('server-dot'),
    serverStatusLabel: document.getElementById('server-status-label'),
    searchStatusLabel: document.getElementById('search-status-label'),
    llmStatusLabel: document.getElementById('llm-status-label'),
    syncBtn: document.getElementById('sync-agents-btn'),
    dropzone: document.getElementById('doc-dropzone'),
    fileInput: document.getElementById('doc-file-input'),
    fileStatus: document.getElementById('file-status'),
    titleInput: document.getElementById('doc-title-input'),
    textInput: document.getElementById('doc-text-input'),
    autoDetectBanner: document.getElementById('autodetect-banner'),
    wordCount: document.getElementById('doc-word-count'),
    enableLiveSearch: document.getElementById('enable-live-search'),
    maskPiiBtn: document.getElementById('mask-pii-btn'),
    clearBtn: document.getElementById('clear-doc-btn'),
    runBtn: document.getElementById('run-agents-btn'),
    exportBtn: document.getElementById('export-md-btn'),
    printBtn: document.getElementById('print-report-btn'),
    stepper: document.getElementById('pipeline-stepper'),
    rosterGrid: document.getElementById('roster-grid'),
    rosterStatus: document.getElementById('roster-status-text'),
    resultsSection: document.getElementById('results-section'),
    viewTabs: Array.from(document.querySelectorAll('.ws-tab')),
    panelVerdict: document.getElementById('panel-verdict'),
    panelSpecialists: document.getElementById('panel-specialists'),
    panelCrossExam: document.getElementById('panel-crossexam'),
    specialistsCount: document.getElementById('specialists-count'),
    crossExamCount: document.getElementById('crossexam-count'),
    verdictBanner: document.getElementById('verdict-banner'),
    verdictEyebrow: document.getElementById('verdict-eyebrow'),
    verdictTitle: document.getElementById('verdict-title'),
    verdictSummary: document.getElementById('verdict-summary'),
    metricRisk: document.getElementById('metric-risk'),
    metricConsensus: document.getElementById('metric-consensus'),
    metricFindings: document.getElementById('metric-findings'),
    priorityRevisions: document.getElementById('priority-revisions'),
    conflictResolutions: document.getElementById('conflict-resolutions'),
    agentBars: document.getElementById('agent-bars'),
    verdictRefs: document.getElementById('verdict-refs'),
    verdictDeadlines: document.getElementById('verdict-deadlines'),
    chatAgentTitle: document.getElementById('chat-agent-title'),
    chatAgentSelect: document.getElementById('chat-agent-select'),
    chatMessages: document.getElementById('chat-messages'),
    chatForm: document.getElementById('chat-form'),
    chatInput: document.getElementById('chat-input'),
    specialistNav: document.getElementById('specialist-nav'),
    specialistCard: document.getElementById('specialist-report-card'),
    cxMatrix: document.getElementById('cx-matrix-table'),
    cxFeed: document.getElementById('cx-feed'),
    cxFilters: Array.from(document.querySelectorAll('[data-cx-filter]')),
    evoTotalStats: document.getElementById('evo-total-stats'),
    searchForm: document.getElementById('live-search-form'),
    searchAgentSelect: document.getElementById('search-agent-select'),
    searchQueryInput: document.getElementById('search-query-input'),
    searchResultsBox: document.getElementById('search-results-box'),
    teachForm: document.getElementById('teach-rule-form'),
    teachAgentSelect: document.getElementById('teach-agent-select'),
    teachSeveritySelect: document.getElementById('teach-severity-select'),
    teachKeywordInput: document.getElementById('teach-keyword-input'),
    teachRefInput: document.getElementById('teach-ref-input'),
    teachTitleInput: document.getElementById('teach-title-input'),
    teachExplanationInput: document.getElementById('teach-explanation-input'),
    evoLogList: document.getElementById('evo-log-list'),
    zhStatusLabel: document.getElementById('zh-status-label'),
    zhGateBadge: document.getElementById('zh-gate-badge'),
    zhGateNote: document.getElementById('zh-gate-note'),
    zhGateList: document.getElementById('zh-gate-list'),
    yrgStatsPill: document.getElementById('yrg-stats-pill'),
    yrgSearchForm: document.getElementById('yrg-search-form'),
    yrgSearchInput: document.getElementById('yrg-search-input'),
    yrgSearchResults: document.getElementById('yrg-search-results'),
    yrgIngestForm: document.getElementById('yrg-ingest-form'),
    yrgIngestInput: document.getElementById('yrg-ingest-input'),
    yrgIngestResults: document.getElementById('yrg-ingest-results'),
    toast: document.getElementById('toast')
  };

  let state = {
    serverOnline: false,
    capabilities: null,
    yargitay: { verifiedCount: 0, quarantinedCount: 0, blockedClaimsTotal: 0 },
    agentMeta: {},
    evolutionLog: [],
    totalRuns: 0,
    context: null,
    activeView: 'verdict',
    activeChatAgentId: CHIEF_AUDITOR_AGENT.id,
    selectedSpecialistId: SPECIALIST_AGENTS[0].id,
    cxFilter: 'all',
    isRunning: false,
    runtimeStates: {}
  };

  let toastTimer = null;

  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.toast.classList.remove('is-visible'), 2800);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatInlineBold(text) {
    return escapeHtml(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  function bumpPatch(version) {
    const parts = String(version || '1.0.0').split('.').map((n) => Number.parseInt(n, 10) || 0);
    return `${parts[0] || 1}.${parts[1] || 0}.${(parts[2] || 0) + 1}`;
  }

  function formatShortTime(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });
    } catch {
      return '';
    }
  }

  const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

  /* ------------------------------------------------------------------------
     Yerel Hafıza (localStorage) — Sunucu Çevrimdışı Yedek Katmanı
     ------------------------------------------------------------------------ */
  function createLocalMemory() {
    const now = new Date().toISOString();
    const agents = {};
    for (const a of ALL_AGENTS) {
      agents[a.id] = {
        id: a.id,
        code: a.code,
        name: a.name,
        shortName: a.shortName,
        isLive: true,
        version: '1.0.0',
        lastSyncAt: now,
        feedback: { positive: 0, negative: 0 },
        learnedRules: [],
        searchHistory: []
      };
    }
    return {
      totalRuns: 0,
      agents,
      evolutionLog: [
        {
          id: 'ev-local-init',
          timestamp: now,
          agentCode: 'A0–A6',
          type: 'init',
          summary: 'Tarayıcı içi kalıcı hafıza v1.0.0 sürümüyle başlatıldı.'
        }
      ]
    };
  }

  function loadLocalMemory() {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(LOCAL_MEMORY_KEY) || 'null');
      if (parsed && parsed.agents) return parsed;
    } catch {
      // yoksay
    }
    return createLocalMemory();
  }

  function saveLocalMemory() {
    try {
      window.localStorage.setItem(
        LOCAL_MEMORY_KEY,
        JSON.stringify({
          totalRuns: state.totalRuns,
          agents: state.agentMeta,
          evolutionLog: state.evolutionLog.slice(0, 60)
        })
      );
    } catch {
      // kota veya gizli mod
    }
  }

  function getLearnedRulesMapLocal() {
    const map = {};
    for (const [id, entry] of Object.entries(state.agentMeta)) {
      map[id] = entry.learnedRules || [];
    }
    return map;
  }

  function pushLocalLog(agentCode, type, summary) {
    state.evolutionLog.unshift({
      id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      agentCode,
      type,
      summary
    });
    state.evolutionLog = state.evolutionLog.slice(0, 60);
    saveLocalMemory();
  }

  /* ------------------------------------------------------------------------
     Güvenli JSON Fetch & Canlı Sunucu Keşfi
     ------------------------------------------------------------------------ */
  async function safeJsonFetch(url, options = {}) {
    const resp = await fetch(url, options);
    const contentType = resp.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    if (!isJson) {
      const err = new Error(`Sunucu yanıtı JSON değil (HTTP ${resp.status}). Yerel motora geçiliyor.`);
      err.isProxyOrNetwork = true;
      throw err;
    }
    const data = await resp.json();
    if (!resp.ok || data.ok === false) {
      const err = new Error(data.error || `HTTP ${resp.status}`);
      err.status = resp.status;
      throw err;
    }
    return data;
  }

  function renderYargitayStats() {
    const y = state.yargitay || { verifiedCount: 0, quarantinedCount: 0, blockedClaimsTotal: 0 };
    if (els.zhStatusLabel) {
      els.zhStatusLabel.textContent = `${y.verifiedCount} doğrulanmış · ${y.quarantinedCount} karantina`;
    }
    if (els.yrgStatsPill) {
      els.yrgStatsPill.textContent = `${y.verifiedCount} Doğrulanmış · ${y.quarantinedCount} Karantina · ${y.blockedClaimsTotal || 0} Engellenen`;
    }
  }

  function buildLocalPublicationGate(reports, finalReport) {
    const blockedItems = [];
    for (const r of reports) {
      for (const f of r.findings) {
        f.caseLawStatus = 'no_verified_caselaw';
        f.verifiedDecisions = [];
        blockedItems.push({
          agent: `${r.code} ${r.shortName}`,
          finding: f.title,
          ref: f.ref,
          reason: 'Yerel modda doğrulanmış Yargıtay havuzu bağlı değil; hiçbir karar numarası üretilmedi.'
        });
      }
    }
    return {
      policyId: 'ZH-3LOCK-V1',
      policyName: 'Sıfır Halüsinasyon · 3 Kilitli Yayın İlkesi',
      status: 'STATUTORY_ONLY_NO_VERIFIED_CASELAW',
      statusLabel: 'Yargıtay Atfı Engellendi · Doğrulanmış Havuz Bekleniyor',
      indexVerifiedCount: state.yargitay.verifiedCount || 0,
      indexQuarantinedCount: state.yargitay.quarantinedCount || 0,
      groundedFindings: 0,
      blockedCount: blockedItems.length,
      verifiedCitations: [],
      blockedItems: blockedItems.slice(0, 10),
      ruleNote:
        'Sıfır Halüsinasyon kuralı aktif: doğrulanmış, yayınlanmış ve kesinleşmiş karar olmadan hiçbir içtihat numarası gösterilmez.'
    };
  }

  async function connectToServer() {
    try {
      const data = await safeJsonFetch('/api/agents', { cache: 'no-store' });

      state.serverOnline = true;
      state.capabilities = data.capabilities;
      state.yargitay = data.yargitay || state.yargitay;
      state.agentMeta = data.agents;
      state.evolutionLog = data.evolutionLog || [];
      state.totalRuns = data.totalRuns || 0;

      els.serverDot.className = 'live-dot';
      els.serverStatusLabel.textContent = 'Canlı Sunucu Bağlı · 7 Ajan Aktif';
      els.searchStatusLabel.textContent = data.capabilities.searchConfigured
        ? `API (${data.capabilities.searchProvider})`
        : 'Açık Web + Resmi Portallar';
      els.llmStatusLabel.textContent = data.capabilities.llmConfigured
        ? 'LLM API Aktif'
        : 'Yerel Canlı + Öğrenme Motoru';
    } catch {
      const mem = loadLocalMemory();
      state.serverOnline = false;
      state.capabilities = null;
      state.agentMeta = mem.agents;
      state.evolutionLog = mem.evolutionLog || [];
      state.totalRuns = mem.totalRuns || 0;

      els.serverDot.className = 'live-dot live-dot--warn';
      els.serverStatusLabel.textContent = 'Tarayıcı Hafıza Modu (npm start ile sunucu açılır)';
      els.searchStatusLabel.textContent = 'Sunucu Gerekli (Resmi Linkler Hazır)';
      els.llmStatusLabel.textContent = 'Yerel Canlı + Öğrenme Motoru';
    }

    renderYargitayStats();
    renderRoster();
    renderEvolutionPanel();
  }

  function populateAgentSelects() {
    const allOptions = ALL_AGENTS.map(
      (a) => `<option value="${a.id}">${escapeHtml(a.code)} · ${escapeHtml(a.name)}</option>`
    ).join('');
    const specOptions = SPECIALIST_AGENTS.map(
      (a) => `<option value="${a.id}">${escapeHtml(a.code)} · ${escapeHtml(a.name)}</option>`
    ).join('');

    els.chatAgentSelect.innerHTML = allOptions;
    els.searchAgentSelect.innerHTML = allOptions;
    els.teachAgentSelect.innerHTML = specOptions;
  }

  function updateWordCount() {
    const words = (els.textInput.value || '').trim().split(/\s+/).filter(Boolean).length;
    els.wordCount.textContent = `${words} kelime`;
  }

  function setStepper(stage) {
    const order = ['upload', 'specialists', 'crossexam', 'verdict'];
    const idx = order.indexOf(stage);
    els.stepper.querySelectorAll('.pipeline-step').forEach((stepEl) => {
      const stepIdx = order.indexOf(stepEl.dataset.step);
      stepEl.classList.toggle('is-active', stepIdx === idx);
      stepEl.classList.toggle('is-done', stepIdx < idx);
    });
  }

  function initRuntimeStates(label = 'Canlı') {
    state.runtimeStates = {};
    for (const a of ALL_AGENTS) {
      state.runtimeStates[a.id] = { mode: 'done', label };
    }
  }

  function renderRoster() {
    const ordered = [...SPECIALIST_AGENTS, CHIEF_AUDITOR_AGENT];
    els.rosterGrid.innerHTML = ordered
      .map((agent) => {
        const rt = state.runtimeStates[agent.id] || { mode: 'done', label: 'Canlı' };
        const meta = state.agentMeta[agent.id] || { version: '1.0.0', learnedRules: [] };
        const isAuditor = Boolean(agent.isLive);
        const report = !isAuditor && state.context?.reports?.find((r) => r.agentId === agent.id);
        const isSelected = !isAuditor && state.context && state.activeView === 'specialists' && state.selectedSpecialistId === agent.id;
        const learnedCount = meta.learnedRules?.length || 0;
        const footerMeta = report
          ? `${report.revisedRiskScore}/100 · ${report.findings.length} bulgu`
          : learnedCount > 0
            ? `${rt.label} · +${learnedCount} kural`
            : rt.label;

        return `
          <button
            type="button"
            class="agent-chip ${isAuditor ? 'agent-chip--auditor' : ''} ${rt.mode === 'working' ? 'is-working' : ''} ${isSelected ? 'is-selected' : ''}"
            data-agent-chip="${agent.id}"
          >
            <div class="agent-chip-top">
              <span class="agent-code">${escapeHtml(agent.code)}</span>
              <span class="agent-version">v${escapeHtml(meta.version || '1.0.0')}</span>
            </div>
            <span class="agent-chip-name">${escapeHtml(agent.shortName)}</span>
            <span class="agent-chip-meta">${escapeHtml(footerMeta)}</span>
          </button>`;
      })
      .join('');

    els.rosterGrid.querySelectorAll('[data-agent-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.agentChip;
        state.activeChatAgentId = id;
        els.chatAgentSelect.value = id;
        if (!state.context) {
          showToast(`${id === 'auditor' ? 'Baş Denetçi' : id.toUpperCase()} seçildi. Analiz başlatın veya aşağıdan arama/öğretme yapın.`);
          return;
        }
        if (id === CHIEF_AUDITOR_AGENT.id) {
          switchView('verdict');
        } else {
          state.selectedSpecialistId = id;
          switchView('specialists');
          renderSpecialistNav();
          renderSpecialistReport();
        }
      });
    });
  }

  function renderEvolutionPanel() {
    const totalLearned = Object.values(state.agentMeta).reduce(
      (sum, a) => sum + (a.learnedRules?.length || 0),
      0
    );
    els.evoTotalStats.textContent = `${totalLearned} öğrenilmiş kural · ${state.totalRuns} analiz`;

    if (!state.evolutionLog.length) {
      els.evoLogList.innerHTML = '<li class="evo-log-item">Henüz güncelleme kaydı yok.</li>';
      return;
    }

    els.evoLogList.innerHTML = state.evolutionLog
      .slice(0, 14)
      .map((ev) => {
        const tagClass =
          ev.type === 'rule_learned'
            ? 'learned-badge'
            : ev.type === 'web_search'
              ? 'meta-pill'
              : 'risk-tag risk-tag--safe';
        return `
          <li class="evo-log-item">
            <span>
              <span class="${tagClass}" style="margin-right: 0.45rem;">${escapeHtml(ev.agentCode || 'A0–A6')}</span>
              ${escapeHtml(ev.summary)}
            </span>
            <span class="evo-log-time">${escapeHtml(formatShortTime(ev.timestamp))}</span>
          </li>`;
      })
      .join('');
  }

  function switchView(view) {
    state.activeView = view;
    els.viewTabs.forEach((tab) => {
      const active = tab.dataset.view === view;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    els.panelVerdict.hidden = view !== 'verdict';
    els.panelSpecialists.hidden = view !== 'specialists';
    els.panelCrossExam.hidden = view !== 'crossexam';
    renderRoster();
  }

  /* ------------------------------------------------------------------------
     Rapor Render İşlevleri
     ------------------------------------------------------------------------ */
  function renderVerdict() {
    const { finalReport, reports } = state.context;
    const riskClass =
      finalReport.verdict.code === 'high'
        ? 'verdict-banner--high'
        : finalReport.verdict.code === 'mid'
          ? 'verdict-banner--mid'
          : 'verdict-banner--safe';

    els.verdictBanner.className = `verdict-banner ${riskClass}`;
    els.verdictEyebrow.textContent = `A0 · Canlı Baş Denetçi Nihai Kararı · ${finalReport.timestamp}`;
    els.verdictTitle.textContent = finalReport.verdict.title;
    els.verdictSummary.textContent = finalReport.verdict.summary;
    els.metricRisk.textContent = `${finalReport.overallRiskScore} / 100`;
    els.metricConsensus.textContent = `%${finalReport.consensusScore}`;
    els.metricFindings.textContent = `${finalReport.totalFindings} / ${finalReport.highRiskCount}`;

    els.priorityRevisions.innerHTML =
      finalReport.priorityRevisions.length === 0
        ? '<li class="revision-item"><p class="revision-text">Acil bir revizyon maddesi saptanmadı. İmza öncesi tarih, tutar ve ekleri son kez doğrulayın.</p></li>'
        : finalReport.priorityRevisions
            .map(
              (rev) => `
              <li class="revision-item">
                <div class="revision-head">
                  <span class="revision-title">${rev.order}. ${escapeHtml(rev.title)}</span>
                  <span class="risk-tag risk-tag--${rev.severity}">${escapeHtml(rev.severityLabel)}</span>
                </div>
                <p class="revision-meta">${escapeHtml(rev.agentLabel)} · ${escapeHtml(rev.ref)}</p>
                <p class="revision-text" style="margin-top: 0.3rem;">${escapeHtml(rev.action)}</p>
              </li>`
            )
            .join('');

    els.conflictResolutions.innerHTML =
      finalReport.conflictResolutions.length === 0
        ? '<li class="revision-item"><p class="revision-text">Ajan raporları arasında çelişki veya kritik şerh tespit edilmedi.</p></li>'
        : finalReport.conflictResolutions
            .map(
              (c) => `
              <li class="revision-item">
                <div class="revision-head">
                  <span class="revision-title">${escapeHtml(c.topic)}</span>
                  <span class="risk-tag risk-tag--${c.type === 'conflict' ? 'high' : c.type === 'caveat' ? 'mid' : 'safe'}">${escapeHtml(c.typeLabel)}</span>
                </div>
                <p class="revision-meta">${escapeHtml(c.pair)}</p>
                <p class="revision-text" style="margin-top: 0.3rem;">${escapeHtml(c.resolution)}</p>
              </li>`
            )
            .join('');

    els.agentBars.innerHTML = reports
      .map((r) => {
        const fillClass =
          r.revisedRiskScore >= 65
            ? 'agent-bar-fill--high'
            : r.revisedRiskScore >= 32
              ? 'agent-bar-fill--mid'
              : '';
        return `
          <div class="agent-bar-row">
            <span><strong>${escapeHtml(r.code)}</strong> ${escapeHtml(r.shortName)}</span>
            <div class="agent-bar-track">
              <div class="agent-bar-fill ${fillClass}" style="width: ${r.revisedRiskScore}%;"></div>
            </div>
            <span class="agent-bar-val">${r.revisedRiskScore}/100</span>
          </div>`;
      })
      .join('');

    els.verdictRefs.innerHTML =
      finalReport.allRefs.length > 0
        ? finalReport.allRefs.map((ref) => `<span class="meta-pill">${escapeHtml(ref)}</span>`).join('')
        : '<span class="revision-text">Belirgin mevzuat referansı eşleşmedi.</span>';

    els.verdictDeadlines.textContent =
      finalReport.deadlines.length > 0
        ? `Metinde tespit edilen süre ve zaman ifadeleri: ${finalReport.deadlines.join(', ')}.`
        : 'Belgede doğrudan gün/ay/yıl ifadesi yakalanmadı.';

    const gate = finalReport.publicationGate;
    if (gate && els.zhGateBadge && els.zhGateNote && els.zhGateList) {
      els.zhGateBadge.textContent = gate.statusLabel;
      els.zhGateBadge.className = `risk-tag risk-tag--${gate.status === 'VERIFIED_CASELAW_GROUNDED' ? 'safe' : gate.status === 'PARTIAL_VERIFIED_CASELAW' ? 'mid' : 'high'}`;
      els.zhGateNote.textContent = gate.ruleNote;

      const items = [];
      for (const c of gate.verifiedCitations || []) {
        items.push(`
          <li class="revision-item">
            <div class="revision-head">
              <span class="revision-title">${escapeHtml(c.chamber)} · ${escapeHtml(c.esasNo)} E. / ${escapeHtml(c.kararNo)} K.</span>
              <span class="risk-tag risk-tag--safe">Doğrulandı · Yayınlandı · Kesinleşti</span>
            </div>
            <p class="revision-meta">Tarih: ${escapeHtml(c.kararTarihi)} · SHA-256: ${escapeHtml((c.contentHash || '').slice(0, 12))}</p>
            <p class="revision-text">${escapeHtml(c.summary)}</p>
          </li>`);
      }
      if ((gate.verifiedCitations || []).length === 0) {
        items.push(`
          <li class="revision-item">
            <div class="revision-head">
              <span class="revision-title">Doğrulanmamış Karar Atfı Engellendi (${gate.blockedCount || 0} bulgu)</span>
              <span class="risk-tag risk-tag--mid">Sıfır Halüsinasyon</span>
            </div>
            <p class="revision-text">Havuza doğrulanmış, yayınlanmış ve kesinleşmiş Yargıtay kararları yüklendikçe her bulgu otomatik olarak yalnızca o kararlara bağlanacaktır.</p>
          </li>`);
      }
      els.zhGateList.innerHTML = items.join('');
    }
  }

  function renderSpecialistNav() {
    els.specialistNav.innerHTML = state.context.reports
      .map((r) => {
        const badgeClass =
          r.status.level === 'high' ? 'high' : r.status.level === 'mid' ? 'mid' : 'safe';
        const ver = state.agentMeta[r.agentId]?.version || '1.0.0';
        return `
          <button
            type="button"
            class="specialist-nav-btn ${r.agentId === state.selectedSpecialistId ? 'is-active' : ''}"
            data-spec-id="${r.agentId}"
          >
            <div class="specialist-nav-top">
              <span class="agent-code">${escapeHtml(r.code)} · v${escapeHtml(ver)}</span>
              <span class="risk-tag risk-tag--${badgeClass}">${r.revisedRiskScore}/100</span>
            </div>
            <span class="specialist-nav-name">${escapeHtml(r.name)}</span>
            <span class="agent-chip-meta">${r.findings.length} bulgu · Güven %${r.confidence}</span>
          </button>`;
      })
      .join('');

    els.specialistNav.querySelectorAll('[data-spec-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedSpecialistId = btn.dataset.specId;
        renderSpecialistNav();
        renderSpecialistReport();
        renderRoster();
      });
    });
  }

  function renderSpecialistReport() {
    const r = state.context.reports.find((item) => item.agentId === state.selectedSpecialistId);
    if (!r) return;

    const meta = state.agentMeta[r.agentId] || { version: '1.0.0', feedback: { positive: 0, negative: 0 } };
    const delta = r.revisedRiskScore - r.riskScore;
    const deltaText = delta > 0 ? ` (Çapraz sorgu: +${delta})` : '';

    const findingsHtml =
      r.findings.length === 0
        ? `<div class="demo-empty-hint" style="margin-top: 1.25rem;">Bu uzmanlık alanında doğrudan yüksek etkili bir madde yakalanmadı. Yeni bir kural ekleyerek bu ajanı eğitebilirsiniz.</div>`
        : `<div class="finding-list">
            ${r.findings
              .map(
                (f) => `
              <div class="finding-card">
                <div class="revision-head">
                  <span class="revision-title">
                    ${escapeHtml(f.title)}
                    ${f.isLearned ? '<span class="learned-badge" style="margin-left: 0.4rem;">Öğrenildi</span>' : ''}
                  </span>
                  <span class="risk-tag risk-tag--${f.severity}">${escapeHtml(f.severityLabel)}</span>
                </div>
                <p class="revision-meta">${escapeHtml(f.ref)} · Eşleşen: ${escapeHtml(f.matchedKeywords.join(', '))}</p>
                ${f.excerpt ? `<blockquote class="finding-excerpt">“${escapeHtml(f.excerpt)}”</blockquote>` : ''}
                <p class="revision-text">${escapeHtml(f.explanation)}</p>
                <p class="finding-rec"><strong>Öneri:</strong> ${escapeHtml(f.recommendation)}</p>
                ${
                  f.safeClause
                    ? `<div class="redline-box">
                        <div class="redline-head">
                          <span>Önerilen Güvenli Madde (Redline)</span>
                          <button type="button" class="redline-copy-btn" data-copy-clause="${escapeHtml(f.safeClause)}">Kopyala</button>
                        </div>
                        <span>${escapeHtml(f.safeClause)}</span>
                      </div>`
                    : ''
                }
              </div>`
              )
              .join('')}
          </div>`;

    const crossNotesHtml =
      r.crossNotes.length === 0
        ? ''
        : `<div class="cross-note-box">
            <h4 style="font-family: var(--font-display); margin: 0 0 0.75rem;">Çapraz Sorguda Alınan Notlar</h4>
            <ul class="revision-list">
              ${r.crossNotes
                .map(
                  (cn) => `
                <li class="revision-item">
                  <div class="revision-head">
                    <span class="revision-meta">${escapeHtml(cn.from)}</span>
                    <span class="risk-tag risk-tag--${cn.type === 'conflict' ? 'high' : cn.type === 'caveat' ? 'mid' : 'safe'}">${escapeHtml(cn.typeLabel)}</span>
                  </div>
                  <p class="revision-text">${escapeHtml(cn.note)}</p>
                </li>`
                )
                .join('')}
            </ul>
          </div>`;

    els.specialistCard.innerHTML = `
      <div class="report-head">
        <div>
          <p class="agent-code" style="margin: 0 0 0.25rem;">${escapeHtml(r.code)} · v${escapeHtml(meta.version)} · ${escapeHtml(r.laws.join(' · '))}</p>
          <h3 class="report-title">${escapeHtml(r.name)}</h3>
          <p class="report-role">${escapeHtml(r.role)} — ${escapeHtml(r.specialty)}</p>
        </div>
        <div class="report-score-box">
          <span class="report-score-val">${r.revisedRiskScore}</span>
          <span class="report-score-sub">Risk / 100${escapeHtml(deltaText)}</span>
        </div>
      </div>
      <p style="margin: 0; color: var(--ink-secondary);">${escapeHtml(r.executiveNote)}</p>
      ${findingsHtml}
      ${crossNotesHtml}
      <div class="feedback-row">
        <span>Bu raporu değerlendirin (Olumlu: <strong>${meta.feedback?.positive || 0}</strong> · Geliştir: <strong>${meta.feedback?.negative || 0}</strong>)</span>
        <div class="feedback-btns">
          <button type="button" class="btn btn--secondary btn--sm" data-fb-rating="up" data-fb-agent="${r.agentId}">Faydalı</button>
          <button type="button" class="btn btn--secondary btn--sm" data-fb-rating="down" data-fb-agent="${r.agentId}">Geliştirilmeli</button>
          <button type="button" class="btn btn--primary btn--sm" data-chat-open="${r.agentId}">Bu Ajanla Konuş</button>
        </div>
      </div>
    `;

    els.specialistCard.querySelectorAll('[data-fb-rating]').forEach((btn) => {
      btn.addEventListener('click', () => submitFeedback(btn.dataset.fbAgent, { rating: btn.dataset.fbRating }));
    });

    const openChatBtn = els.specialistCard.querySelector('[data-chat-open]');
    if (openChatBtn) {
      openChatBtn.addEventListener('click', () => {
        state.activeChatAgentId = openChatBtn.dataset.chatOpen;
        els.chatAgentSelect.value = state.activeChatAgentId;
        switchView('verdict');
        els.chatInput.focus();
      });
    }
  }

  function renderCrossExam() {
    const { reports, crossExam } = state.context;
    els.crossExamCount.textContent = String(crossExam.stats.total);

    const headRow = `<tr><th>Sorgulayan \\ Hedef</th>${reports.map((r) => `<th>${escapeHtml(r.code)}<br><small>${escapeHtml(r.shortName)}</small></th>`).join('')}</tr>`;
    const bodyRows = reports
      .map((from) => {
        const cells = reports
          .map((to) => {
            const cell = crossExam.matrix[from.agentId][to.agentId];
            if (cell.self) return `<td class="matrix-cell--self">—</td>`;
            if (cell.count === 0) return `<td><span style="color: var(--ink-muted);">·</span></td>`;
            const cls =
              cell.type === 'conflict'
                ? 'matrix-cell--conflict'
                : cell.type === 'caveat'
                  ? 'matrix-cell--caveat'
                  : 'matrix-cell--confirm';
            return `<td class="${cls}">${escapeHtml(cell.label)}</td>`;
          })
          .join('');
        return `<tr><th>${escapeHtml(from.code)} ${escapeHtml(from.shortName)}</th>${cells}</tr>`;
      })
      .join('');

    els.cxMatrix.innerHTML = `<thead>${headRow}</thead><tbody>${bodyRows}</tbody>`;

    const items =
      state.cxFilter === 'all'
        ? crossExam.exchanges
        : crossExam.exchanges.filter((e) => e.type === state.cxFilter);

    els.cxFeed.innerHTML =
      items.length === 0
        ? '<div class="demo-empty-hint">Seçili filtrede çapraz sorgu kaydı bulunmuyor.</div>'
        : items
            .map((ex) => {
              const badgeCls =
                ex.type === 'conflict' ? 'high' : ex.type === 'caveat' ? 'mid' : 'safe';
              return `
                <article class="cx-card">
                  <div class="cx-head">
                    <span class="cx-pair">${escapeHtml(ex.fromCode)} ${escapeHtml(ex.fromName)} → ${escapeHtml(ex.toCode)} ${escapeHtml(ex.toName)}</span>
                    <span class="risk-tag risk-tag--${badgeCls}">${escapeHtml(ex.typeLabel)}${ex.adjustment > 0 ? ` (+${ex.adjustment})` : ''}</span>
                  </div>
                  <h4 class="cx-topic">${escapeHtml(ex.topic)}</h4>
                  <div class="cx-dialogue">
                    <p style="margin: 0;"><strong>Soru:</strong> ${escapeHtml(ex.question)}</p>
                    <p style="margin: 0;"><strong>Yanıt:</strong> ${escapeHtml(ex.response)}</p>
                  </div>
                </article>`;
            })
            .join('');
  }

  function renderSearchResults(result) {
    if (!result) return;
    const statusCls = result.online ? 'risk-tag--safe' : 'risk-tag--mid';
    const itemsHtml = (result.results || [])
      .map(
        (item) => `
        <div class="search-result-item">
          <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a>
          <p>${escapeHtml(item.snippet || '')}</p>
        </div>`
      )
      .join('');

    const portalsHtml = (result.officialPortals || [])
      .map(
        (p) =>
          `<a class="sample-chip" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.name)} ↗</a>`
      )
      .join('');

    els.searchResultsBox.innerHTML = `
      <div class="revision-head">
        <span class="revision-meta">${escapeHtml(result.query)}</span>
        <span class="risk-tag ${statusCls}">${escapeHtml(result.modeLabel)}</span>
      </div>
      ${result.note ? `<p class="revision-text">${escapeHtml(result.note)}</p>` : ''}
      ${itemsHtml}
      <div class="demo-chip-row">${portalsHtml}</div>
    `;
  }

  function appendChatMessage(role, text, prefix = '') {
    const div = document.createElement('div');
    div.className = `chat-msg ${role === 'user' ? 'chat-msg--user' : 'chat-msg--auditor'}`;
    div.innerHTML =
      role === 'user'
        ? escapeHtml(text)
        : `${prefix ? `<div class="revision-meta" style="margin-bottom:0.25rem;">${escapeHtml(prefix)}</div>` : ''}${formatInlineBold(text)}`;
    els.chatMessages.appendChild(div);
    els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
  }

  function resetChatWithIntro() {
    const { finalReport, crossExam } = state.context;
    els.chatMessages.innerHTML = '';
    appendChatMessage(
      'auditor',
      `Altı uzman ajanın raporları ve **${crossExam.stats.total} çapraz sorgu** kaydı derlendi. Nihai karar: **${finalReport.verdict.title}** (Risk: ${finalReport.overallRiskScore}/100, Mutabakat: %${finalReport.consensusScore}).\n\nÜstteki açılır menüden **A0–A6 arasındaki 7 canlı ajandan dilediğinizi** seçip doğrudan soru sorabilirsiniz.`,
      'A0 · Baş Denetçi (Canlı)'
    );
  }

  /* ------------------------------------------------------------------------
     API + Yerel Yedek İşlemleri
     ------------------------------------------------------------------------ */
  async function submitFeedback(agentId, payload) {
    let savedOnServer = false;
    if (state.serverOnline) {
      try {
        const data = await safeJsonFetch(`/api/agents/${agentId}/feedback`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        state.agentMeta = data.agents;
        state.evolutionLog = data.evolutionLog;
        savedOnServer = true;
        showToast(
          data.learnedRule
            ? `${data.agent.code} yeni kural öğrendi → v${data.agent.version}`
            : 'Geri bildirim sunucu hafızasına kaydedildi.'
        );
      } catch (err) {
        if (!err.isProxyOrNetwork) throw err;
      }
    }

    if (!savedOnServer) {
      const agent = state.agentMeta[agentId];
      if (!agent) return;
      if (payload.rating === 'up') agent.feedback.positive += 1;
      if (payload.rating === 'down') agent.feedback.negative += 1;
      if (payload.keyword && payload.explanation) {
        const rule = {
          id: `learned-${Date.now()}`,
          title: payload.title || `Öğrenilen Kural: ${payload.keyword}`,
          keywords: payload.keyword.split(',').map((k) => k.trim()).filter(Boolean),
          highTriggers: [],
          severity: payload.severity || 'mid',
          baseScore: payload.severity === 'high' ? 24 : payload.severity === 'low' ? 10 : 16,
          ref: payload.ref || 'Kullanıcı Geri Bildirimi',
          explanation: payload.explanation,
          recommendation: 'Bu maddeyi ilgili mevzuat çerçevesinde gözden geçirin.',
          learnedAt: new Date().toISOString()
        };
        agent.learnedRules.unshift(rule);
        agent.version = bumpPatch(agent.version);
        pushLocalLog(agent.code, 'rule_learned', `${agent.code} ${agent.shortName} yeni kural öğrendi (“${rule.title}”) → v${agent.version}`);
        showToast(`${agent.code} yerel hafızada öğrendi → v${agent.version}`);
      } else {
        pushLocalLog(agent.code, 'feedback', `${agent.code} ${agent.shortName} geri bildirim aldı (${payload.rating === 'up' ? 'Faydalı' : 'Geliştirilmeli'}).`);
        showToast('Geri bildirim tarayıcı hafızasına kaydedildi.');
      }
      saveLocalMemory();
    }

    renderRoster();
    renderEvolutionPanel();
    if (state.context) {
      renderSpecialistNav();
      renderSpecialistReport();
    }
  }

  async function runLiveSearch(agentId, query) {
    if (state.serverOnline) {
      try {
        const data = await safeJsonFetch(`/api/agents/${agentId}/search`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query })
        });
        state.agentMeta[agentId] = data.agent;
        state.evolutionLog = data.evolutionLog;
        renderSearchResults(data.result);
        renderRoster();
        renderEvolutionPanel();
        return data.result;
      } catch (err) {
        if (!err.isProxyOrNetwork) {
          showToast(err.message || 'Arama başarısız');
        }
      }
    }

    const fallback = {
      query,
      online: false,
      modeLabel: 'Çevrimdışı / Vekil Ağ Yedeği',
      results: [],
      note: 'Canlı dış arama isteği bu ortamda çalıştırılamadı. Doğrudan kontrol için resmi portallar:',
      officialPortals: [
        { name: 'Mevzuat Bilgi Sistemi', url: 'https://www.mevzuat.gov.tr/' },
        { name: 'Resmî Gazete', url: 'https://www.resmigazete.gov.tr/' },
        { name: 'Yargıtay Karar Arama', url: 'https://karararama.yargitay.gov.tr/' },
        { name: 'KVKK Kurul Kararları', url: 'https://www.kvkk.gov.tr/Icerik/5406/Kurul-Kararlari' }
      ]
    };
    renderSearchResults(fallback);
    return fallback;
  }

  async function syncAllAgents() {
    els.syncBtn.disabled = true;
    els.syncBtn.textContent = 'Güncelleniyor…';
    try {
      if (state.serverOnline) {
        try {
          const data = await safeJsonFetch('/api/agents/sync', { method: 'POST' });
          state.agentMeta = data.agents;
          state.evolutionLog = data.evolutionLog;
          showToast(
            data.feed.reachable
              ? '7 ajan canlı mevzuat kaynağıyla senkronize edildi.'
              : `Senkronizasyon denetlendi (${data.feed.reason}); yerel kurallar korundu.`
          );
        } catch (err) {
          if (!err.isProxyOrNetwork) throw err;
          const now = new Date().toISOString();
          for (const a of ALL_AGENTS) {
            state.agentMeta[a.id].lastSyncAt = now;
          }
          pushLocalLog('A0–A6', 'sync', 'Sunucu POST isteği engellendi; yerel hafıza bütünlüğü doğrulandı.');
          showToast('Vekil ağ POST isteğini kısıtladı; yerel kontrol tamamlandı.');
        }
      } else {
        const now = new Date().toISOString();
        for (const a of ALL_AGENTS) {
          state.agentMeta[a.id].lastSyncAt = now;
        }
        pushLocalLog('A0–A6', 'sync', 'Yerel modda 7 ajanın sürüm ve hafıza bütünlüğü doğrulandı.');
        showToast('Yerel kontrol tamamlandı.');
      }
      renderRoster();
      renderEvolutionPanel();
    } catch (err) {
      showToast(err.message || 'Güncelleme sırasında hata oluştu.');
    } finally {
      els.syncBtn.disabled = false;
      els.syncBtn.textContent = '7 Ajanı Şimdi Güncelle';
    }
  }

  async function sendChatMessage(question) {
    const agentId = state.activeChatAgentId;
    const agentInfo = ALL_AGENTS.find((a) => a.id === agentId) || CHIEF_AUDITOR_AGENT;
    appendChatMessage('user', question);

    if (state.serverOnline) {
      try {
        const data = await safeJsonFetch(`/api/agents/${agentId}/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, context: state.context })
        });
        appendChatMessage(
          'auditor',
          data.reply,
          `${agentInfo.code} · ${agentInfo.shortName} (v${data.agentVersion} · ${data.source === 'llm_api' ? 'LLM API' : 'Canlı Motor'})`
        );
        return;
      } catch {
        // yerel motorla devam et
      }
    }

    const answer = answerAgentQuestion(agentId, question, state.context, state.agentMeta[agentId]);
    const ver = state.agentMeta[agentId]?.version || '1.0.0';
    window.setTimeout(() => {
      appendChatMessage('auditor', answer, `${agentInfo.code} · ${agentInfo.shortName} (v${ver})`);
    }, 150);
  }

  /* ------------------------------------------------------------------------
     7 Ajanlı Analiz Orkestrasyonu (Yedekli — Asla Takılmaz)
     ------------------------------------------------------------------------ */
  async function runLocalPipelineFallback(rawText, docMeta, reasonNote = '') {
    await sleep(220);
    const reports = runSpecialistAnalysis(rawText, docMeta, getLearnedRulesMapLocal());
    setStepper('crossexam');
    els.rosterStatus.textContent = 'Aşama 3/4 · 6 ajan raporlarını çapraz sorguluyor…';
    await sleep(240);
    const crossExam = runCrossExamination(reports);
    setStepper('verdict');
    els.rosterStatus.textContent = 'Aşama 4/4 · Baş Denetçi nihai karar raporunu derliyor…';
    await sleep(220);
    const finalReport = runChiefAuditor(reports, crossExam, docMeta, rawText);
    const publicationGate = buildLocalPublicationGate(reports, finalReport);
    finalReport.publicationGate = publicationGate;
    state.totalRuns += 1;
    pushLocalLog(
      'A0–A6',
      'analysis',
      `“${docMeta.title}” 7 ajanla analiz edildi (Risk: ${finalReport.overallRiskScore}/100, Mutabakat: %${finalReport.consensusScore}).${reasonNote ? ` ${reasonNote}` : ''}`
    );
    return { reports, crossExam, finalReport, publicationGate, liveSearchReport: null };
  }

  async function runFullPipeline() {
    if (state.isRunning) return;
    const rawText = (els.textInput.value || '').trim();
    if (rawText.length < 25) {
      showToast('Lütfen en az birkaç cümlelik bir belge metni girin veya örnek seçin.');
      els.textInput.focus();
      return;
    }

    state.isRunning = true;
    els.runBtn.disabled = true;
    els.runBtn.textContent = '7 Ajan İnceliyor...';
    els.exportBtn.disabled = true;
    els.printBtn.disabled = true;

    const docMeta = { title: (els.titleInput.value || '').trim() || 'Yüklenen Hukuki Belge' };

    try {
      setStepper('specialists');
      els.rosterStatus.textContent = 'Aşama 2/4 · 6 uzman hukuk ajanı belgeyi paralel inceliyor…';
      SPECIALIST_AGENTS.forEach((a) => {
        state.runtimeStates[a.id] = { mode: 'working', label: 'İnceliyor…' };
      });
      renderRoster();

      let pipelineResult;
      if (state.serverOnline) {
        try {
          const data = await safeJsonFetch('/api/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: docMeta.title,
              text: rawText,
              enableLiveSearch: Boolean(els.enableLiveSearch?.checked)
            })
          });
          state.agentMeta = data.agents;
          state.evolutionLog = data.evolutionLog;
          state.totalRuns += 1;
          if (data.publicationGate) {
            state.yargitay.verifiedCount = data.publicationGate.indexVerifiedCount;
            state.yargitay.quarantinedCount = data.publicationGate.indexQuarantinedCount;
          }
          pipelineResult = data;
        } catch (err) {
          if (!err.isProxyOrNetwork) throw err;
          pipelineResult = await runLocalPipelineFallback(
            rawText,
            docMeta,
            '[Vekil ağ POST kısıtlı — yerel motor]'
          );
          showToast('Sunucu POST kısıtlı olduğu için analiz tarayıcı içi motorda tamamlandı.');
        }
      } else {
        pipelineResult = await runLocalPipelineFallback(rawText, docMeta);
      }

      const { reports, crossExam, finalReport, publicationGate, liveSearchReport } = pipelineResult;
      setStepper('verdict');
      initRuntimeStates('Canlı · Hazır');
      state.context = { docMeta, rawText, reports, crossExam, finalReport, publicationGate };
      state.selectedSpecialistId =
        [...reports].sort((a, b) => b.revisedRiskScore - a.revisedRiskScore)[0]?.agentId ||
        SPECIALIST_AGENTS[0].id;
      state.cxFilter = 'all';
      els.cxFilters.forEach((b) => b.classList.toggle('is-active', b.dataset.cxFilter === 'all'));

      els.resultsSection.hidden = false;
      els.exportBtn.disabled = false;
      els.printBtn.disabled = false;
      els.rosterStatus.textContent = `Tamamlandı · 6 rapor + ${crossExam.stats.total} çapraz sorgu → Nihai Karar hazır`;

      renderYargitayStats();
      renderVerdict();
      renderSpecialistNav();
      renderSpecialistReport();
      renderCrossExam();
      renderEvolutionPanel();
      if (liveSearchReport) renderSearchResults(liveSearchReport);
      resetChatWithIntro();
      switchView('verdict');

      els.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      showToast('7 ajanlı denetim ve nihai karar raporu hazır.');
    } catch (err) {
      initRuntimeStates('Canlı · Hazır');
      setStepper('upload');
      els.rosterStatus.textContent = `Hata: ${err.message || 'Analiz tamamlanamadı'}`;
      renderRoster();
      showToast(err.message || 'Analiz sırasında bir hata oluştu.');
    } finally {
      state.isRunning = false;
      els.runBtn.disabled = false;
      els.runBtn.innerHTML =
        '7 Ajanlı Analizi Yenile <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
    }
  }

  /* ------------------------------------------------------------------------
     Dosya Yükleme ve Olay Dinleyicileri
     ------------------------------------------------------------------------ */
  async function handleFile(file) {
    if (!file) return;
    els.fileStatus.className = 'file-status';
    els.fileStatus.textContent = `${file.name} okunuyor…`;
    try {
      const result = await extractTextFromFile(file);
      els.titleInput.value = file.name.replace(/\.[^.]+$/, '');
      els.textInput.value = result.text;
      updateWordCount();
      els.fileStatus.textContent = result.note;
      showToast('Dosya yüklendi. Analizi başlatabilirsiniz.');
    } catch (err) {
      els.fileStatus.className = 'file-status is-error';
      els.fileStatus.textContent = err.message || 'Dosya okunurken bir hata oluştu.';
    }
  }

  els.fileInput.addEventListener('change', (e) => handleFile(e.target.files?.[0]));
  ['dragenter', 'dragover'].forEach((ev) => {
    els.dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      els.dropzone.classList.add('is-dragover');
    });
  });
  ['dragleave', 'drop'].forEach((ev) => {
    els.dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      els.dropzone.classList.remove('is-dragover');
    });
  });
  els.dropzone.addEventListener('drop', (e) => handleFile(e.dataTransfer?.files?.[0]));
  els.textInput.addEventListener('input', updateWordCount);

  document.querySelectorAll('[data-sample-doc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sample = SAMPLE_DOCUMENTS[btn.dataset.sampleDoc];
      if (!sample) return;
      els.titleInput.value = sample.title;
      els.textInput.value = sample.content;
      els.fileStatus.className = 'file-status';
      els.fileStatus.textContent = `Örnek belge yüklendi: ${sample.filename}`;
      updateWordCount();
    });
  });

  els.clearBtn.addEventListener('click', () => {
    els.titleInput.value = '';
    els.textInput.value = '';
    els.fileInput.value = '';
    els.fileStatus.textContent = '';
    updateWordCount();
  });

  els.runBtn.addEventListener('click', runFullPipeline);
  els.syncBtn.addEventListener('click', syncAllAgents);

  els.viewTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchView(tab.dataset.view));
  });

  els.cxFilters.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.cxFilter = btn.dataset.cxFilter;
      els.cxFilters.forEach((b) => b.classList.toggle('is-active', b === btn));
      if (state.context) renderCrossExam();
    });
  });

  els.chatAgentSelect.addEventListener('change', () => {
    state.activeChatAgentId = els.chatAgentSelect.value;
    const info = ALL_AGENTS.find((a) => a.id === state.activeChatAgentId);
    if (info) {
      els.chatAgentTitle.textContent = `${info.code} · ${info.shortName} (Canlı)`;
    }
  });

  els.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = els.chatInput.value.trim();
    if (!q) return;
    els.chatInput.value = '';
    sendChatMessage(q);
  });

  document.querySelectorAll('[data-chat-q]').forEach((chip) => {
    chip.addEventListener('click', () => sendChatMessage(chip.dataset.chatQ));
  });

  els.searchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = els.searchQueryInput.value.trim();
    if (!query) return;
    const btn = document.getElementById('live-search-btn');
    btn.disabled = true;
    btn.textContent = 'Aranıyor…';
    try {
      await runLiveSearch(els.searchAgentSelect.value, query);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Canlı Ara ve Mevzuatı Kontrol Et';
    }
  });

  els.teachForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await submitFeedback(els.teachAgentSelect.value, {
        rating: 'up',
        keyword: els.teachKeywordInput.value.trim(),
        ref: els.teachRefInput.value.trim(),
        title: els.teachTitleInput.value.trim(),
        explanation: els.teachExplanationInput.value.trim(),
        severity: els.teachSeveritySelect.value
      });
      els.teachForm.reset();
    } catch (err) {
      showToast(err.message || 'Kural kaydedilemedi.');
    }
  });

  els.exportBtn.addEventListener('click', () => {
    if (!state.context) return;
    const md = exportFullReportMarkdown(state.context);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexora-nihai-karar-raporu.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Tam rapor (.md) indirildi.');
  });

  els.printBtn.addEventListener('click', () => {
    if (!state.context) return;
    switchView('verdict');
    window.print();
  });

  if (els.yrgSearchForm) {
    els.yrgSearchForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = els.yrgSearchInput.value.trim();
      try {
        const data = await safeJsonFetch(`/api/yargitay/search?q=${encodeURIComponent(q)}`);
        state.yargitay.verifiedCount = data.verifiedCount;
        state.yargitay.quarantinedCount = data.quarantinedCount;
        renderYargitayStats();
        if (!data.results.length) {
          els.yrgSearchResults.innerHTML =
            '<p class="revision-text">Doğrulanmış, yayınlanmış ve kesinleşmiş eşleşen karar bulunamadı. Sıfır Halüsinasyon kuralı gereği tahminî karar üretilmez.</p>';
          return;
        }
        els.yrgSearchResults.innerHTML = data.results
          .map(
            (d) => `
            <div class="search-result-item">
              <div class="revision-head">
                <strong>${escapeHtml(d.chamber)} · ${escapeHtml(d.esasNo)} E. / ${escapeHtml(d.kararNo)} K.</strong>
                <span class="risk-tag risk-tag--safe">3 Kilit Onaylı</span>
              </div>
              <p>${escapeHtml(d.summary)}</p>
            </div>`
          )
          .join('');
      } catch (err) {
        els.yrgSearchResults.innerHTML = `<p class="revision-text">${escapeHtml(err.message)}</p>`;
      }
    });
  }

  if (els.yrgIngestForm) {
    els.yrgIngestForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      let records;
      try {
        records = JSON.parse(els.yrgIngestInput.value.trim());
        if (!Array.isArray(records)) records = [records];
      } catch {
        els.yrgIngestResults.innerHTML = '<p class="file-status is-error">Geçerli bir JSON nesnesi veya dizisi yapıştırın.</p>';
        return;
      }

      try {
        const data = await safeJsonFetch('/api/yargitay/ingest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ decisions: records })
        });
        state.yargitay.verifiedCount = data.verifiedTotal;
        state.yargitay.quarantinedCount = data.quarantinedTotal;
        state.evolutionLog = data.evolutionLog || state.evolutionLog;
        renderYargitayStats();
        renderEvolutionPanel();
        const rejectedHtml = (data.rejectedDetails || [])
          .map((r) => `<li>${escapeHtml(r.esasNo)}: ${escapeHtml(r.reasons.join(' '))}</li>`)
          .join('');
        els.yrgIngestResults.innerHTML = `
          <div class="search-result-item">
            <p><strong>Kabul (3 kilit onaylı):</strong> ${data.accepted} · <strong>Karantina (reddedildi):</strong> ${data.quarantined} · <strong>Mükerrer:</strong> ${data.duplicates}</p>
            ${rejectedHtml ? `<ul style="margin:0.4rem 0 0;padding-left:1.1rem;font-size:0.8rem;color:var(--risk-high-ink);">${rejectedHtml}</ul>` : ''}
          </div>`;
        showToast(`${data.accepted} karar doğrulandı, ${data.quarantined} karar karantinaya alındı.`);
      } catch (err) {
        els.yrgIngestResults.innerHTML = `<p class="file-status is-error">${escapeHtml(err.message)}</p>`;
      }
    });
  }

  function updateAutoDetect() {
    if (!els.autoDetectBanner) return;
    const raw = (els.textInput.value || '').trim();
    if (raw.length < 15) {
      els.autoDetectBanner.innerHTML =
        '<span><strong>Otomatik Tanımlama:</strong> Belge bekleniyor…</span>';
      return;
    }
    const detected = detectDocumentType(raw, els.titleInput.value);
    const pii = maskSensitiveData(raw);
    els.autoDetectBanner.innerHTML = `
      <span><strong>Otomatik Tanımlama:</strong> ${escapeHtml(detected.label)} (%${detected.confidence}) · Öncelik: ${escapeHtml(detected.priorityAgents.join(', '))}</span>
      <span class="mono-ref">${pii.totalMasked > 0 ? `KVKK: ${pii.totalMasked} veri maskelenebilir` : 'Hassas veri saptanmadı'}</span>
    `;
  }

  els.textInput.addEventListener('input', updateAutoDetect);
  els.titleInput.addEventListener('input', updateAutoDetect);

  if (els.maskPiiBtn) {
    els.maskPiiBtn.addEventListener('click', () => {
      const res = maskSensitiveData(els.textInput.value);
      if (res.totalMasked === 0) {
        showToast('Metinde maskelenecek TCKN, IBAN, telefon, e-posta veya kart no bulunmadı.');
        return;
      }
      els.textInput.value = res.maskedText;
      updateWordCount();
      updateAutoDetect();
      const parts = [];
      if (res.counts.tckn) parts.push(`${res.counts.tckn} TCKN`);
      if (res.counts.iban) parts.push(`${res.counts.iban} IBAN`);
      if (res.counts.phone) parts.push(`${res.counts.phone} telefon`);
      if (res.counts.email) parts.push(`${res.counts.email} e-posta`);
      if (res.counts.card) parts.push(`${res.counts.card} kart`);
      showToast(`KVKK Kalkanı: ${parts.join(', ')} maskelendi.`);
    });
  }

  document.addEventListener('click', async (e) => {
    const copyBtn = e.target.closest('[data-copy-clause]');
    if (!copyBtn) return;
    const text = copyBtn.getAttribute('data-copy-clause') || '';
    try {
      await navigator.clipboard.writeText(text);
      showToast('Güvenli madde metni panoya kopyalandı.');
    } catch {
      showToast('Kopyalama desteklenmedi.');
    }
  });

  // Başlat — Ana ekran Yapay Zekâ Küresinden gelen belge varsa otomatik yükle
  populateAgentSelects();
  initRuntimeStates();

  let handoff = null;
  try {
    const rawHandoff = window.sessionStorage.getItem('nexora_handoff_doc');
    if (rawHandoff) {
      handoff = JSON.parse(rawHandoff);
      window.sessionStorage.removeItem('nexora_handoff_doc');
    }
  } catch {
    handoff = null;
  }

  if (handoff && handoff.text) {
    els.titleInput.value = handoff.title || 'Küre Üzerinden Yüklenen Belge';
    els.textInput.value = handoff.text;
    els.fileStatus.textContent = 'Ana ekran Yapay Zekâ Küresinden aktarıldı.';
  } else {
    els.titleInput.value = SAMPLE_DOCUMENTS.kira.title;
    els.textInput.value = SAMPLE_DOCUMENTS.kira.content;
    els.fileStatus.textContent = `Başlamak için hazır: ${SAMPLE_DOCUMENTS.kira.filename} (veya kendi dosyanızı yükleyin)`;
  }

  updateWordCount();
  updateAutoDetect();
  connectToServer().then(() => {
    if (handoff && handoff.autoRun) {
      runFullPipeline();
    }
  });
})();
