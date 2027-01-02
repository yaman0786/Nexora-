/* ==========================================================================
   Nexora — Kalıcı Ajan Hafızası ve Öz-Gelişim Deposu
   7 ajanın sürümlerini, öğrendiği kuralları, geri bildirimlerini ve
   güncelleme geçmişini JSON dosyasında kalıcı olarak saklar.
   ========================================================================== */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHIEF_AUDITOR_AGENT, SPECIALIST_AGENTS } from '../scripts/agents-data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const STORE_PATH = path.join(DATA_DIR, 'knowledge-store.json');

const ALL_AGENTS = [CHIEF_AUDITOR_AGENT, ...SPECIALIST_AGENTS];

function bumpPatch(version) {
  const parts = String(version || '1.0.0').split('.').map((n) => Number.parseInt(n, 10) || 0);
  return `${parts[0] || 1}.${parts[1] || 0}.${(parts[2] || 0) + 1}`;
}

function createInitialStore() {
  const now = new Date().toISOString();
  const agents = {};

  for (const agent of ALL_AGENTS) {
    agents[agent.id] = {
      id: agent.id,
      code: agent.code,
      name: agent.name,
      shortName: agent.shortName,
      isLive: true,
      version: '1.0.0',
      state: 'live',
      webSearchEnabled: true,
      autoUpdateEnabled: true,
      lastSyncAt: now,
      lastLearningAt: null,
      feedback: { positive: 0, negative: 0 },
      learnedRules: [],
      searchHistory: [],
      crossExamLessons: 0
    };
  }

  return {
    schemaVersion: 1,
    createdAt: now,
    updatedAt: now,
    totalRuns: 0,
    agents,
    evolutionLog: [
      {
        id: `ev-${Date.now()}`,
        timestamp: now,
        agentId: 'all',
        agentCode: 'A0–A6',
        type: 'init',
        summary: '7 canlı ajan çekirdek bilgi deposu v1.0.0 sürümüyle başlatıldı.'
      }
    ],
    recentRuns: []
  };
}

let cachedStore = null;

export async function loadStore() {
  if (cachedStore) return cachedStore;
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && parsed.agents) {
      // Eksik ajan kaydı varsa tamamla
      for (const agent of ALL_AGENTS) {
        if (!parsed.agents[agent.id]) {
          const fresh = createInitialStore().agents[agent.id];
          parsed.agents[agent.id] = fresh;
        }
      }
      cachedStore = parsed;
      return cachedStore;
    }
  } catch {
    // İlk açılışta yeni dosya oluştur
  }

  cachedStore = createInitialStore();
  await saveStore(cachedStore);
  return cachedStore;
}

export async function saveStore(store = cachedStore) {
  if (!store) return;
  store.updatedAt = new Date().toISOString();
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${STORE_PATH}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(store, null, 2), 'utf-8');
  await fs.rename(tempPath, STORE_PATH);
}

export function appendEvolution(store, { agentId, agentCode, type, summary }) {
  store.evolutionLog.unshift({
    id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    agentId,
    agentCode,
    type, // init | feedback | rule_learned | web_search | sync | analysis
    summary
  });
  store.evolutionLog = store.evolutionLog.slice(0, 80);
}

export function recordFeedback(store, agentId, payload = {}) {
  const agent = store.agents[agentId];
  if (!agent) {
    throw new Error(`Geçersiz ajan kimliği: ${agentId}`);
  }

  const now = new Date().toISOString();
  let learnedRule = null;

  if (payload.rating === 'up') {
    agent.feedback.positive += 1;
  } else if (payload.rating === 'down') {
    agent.feedback.negative += 1;
  }

  // Yeni kural / bilgi öğretildiyse kalıcı hafızaya ekle ve sürüm yükselt
  const keyword = String(payload.keyword || '').trim();
  const title = String(payload.title || '').trim();
  const explanation = String(payload.explanation || '').trim();
  if (keyword && explanation) {
    learnedRule = {
      id: `learned-${Date.now()}`,
      title: title || `Öğrenilen Kural: ${keyword}`,
      keywords: keyword
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean),
      highTriggers: [],
      severity: ['high', 'mid', 'low'].includes(payload.severity) ? payload.severity : 'mid',
      baseScore: payload.severity === 'high' ? 24 : payload.severity === 'low' ? 10 : 16,
      ref: String(payload.ref || 'Kullanıcı Geri Bildirimi / Güncel Kaynak').trim(),
      explanation,
      recommendation:
        String(payload.recommendation || '').trim() ||
        'Bu maddeyi ilgili mevzuat ve somut olay kapsamında gözden geçirin.',
      learnedAt: now
    };
    agent.learnedRules.unshift(learnedRule);
    agent.learnedRules = agent.learnedRules.slice(0, 40);
    agent.version = bumpPatch(agent.version);
    agent.lastLearningAt = now;

    appendEvolution(store, {
      agentId: agent.id,
      agentCode: agent.code,
      type: 'rule_learned',
      summary: `${agent.code} ${agent.shortName} yeni kural öğrendi (“${learnedRule.title}”) → v${agent.version}`
    });
  } else {
    agent.lastLearningAt = now;
    if (payload.rating === 'down' && payload.comment) {
      agent.version = bumpPatch(agent.version);
    }
    appendEvolution(store, {
      agentId: agent.id,
      agentCode: agent.code,
      type: 'feedback',
      summary: `${agent.code} ${agent.shortName} geri bildirim aldı (${payload.rating === 'up' ? 'Olumlu' : payload.rating === 'down' ? 'Geliştirme Gerekli' : 'Not'})${payload.comment ? `: “${String(payload.comment).slice(0, 80)}”` : ''}`
    });
  }

  return { agent, learnedRule };
}

export function getLearnedRulesMap(store) {
  const map = {};
  for (const [agentId, entry] of Object.entries(store.agents)) {
    map[agentId] = entry.learnedRules || [];
  }
  return map;
}

export function recordSearch(store, agentId, searchResult) {
  const agent = store.agents[agentId];
  if (!agent) return;
  agent.searchHistory.unshift({
    timestamp: searchResult.checkedAt,
    query: searchResult.query,
    mode: searchResult.mode,
    count: searchResult.results.length
  });
  agent.searchHistory = agent.searchHistory.slice(0, 15);
  agent.lastSyncAt = searchResult.checkedAt;

  appendEvolution(store, {
    agentId: agent.id,
    agentCode: agent.code,
    type: 'web_search',
    summary: `${agent.code} ${agent.shortName} canlı arama yaptı: “${searchResult.query}” (${searchResult.modeLabel})`
  });
}

export function recordRun(store, { docTitle, overallRiskScore, consensusScore, totalFindings, crossExamCount }) {
  store.totalRuns += 1;
  for (const agent of SPECIALIST_AGENTS) {
    if (store.agents[agent.id]) {
      store.agents[agent.id].crossExamLessons += 1;
    }
  }
  store.recentRuns.unshift({
    id: `run-${Date.now()}`,
    timestamp: new Date().toISOString(),
    docTitle,
    overallRiskScore,
    consensusScore,
    totalFindings,
    crossExamCount
  });
  store.recentRuns = store.recentRuns.slice(0, 20);

  appendEvolution(store, {
    agentId: 'all',
    agentCode: 'A0–A6',
    type: 'analysis',
    summary: `“${docTitle}” 7 ajan tarafından incelendi (Risk: ${overallRiskScore}/100, Mutabakat: %${consensusScore}, Çapraz sorgu: ${crossExamCount}).`
  });
}

export { bumpPatch, STORE_PATH };
