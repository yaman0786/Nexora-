-- ==========================================================================
-- Nexora — 11 Milyon Yargıtay Kararı İçin Üretim Veritabanı Şeması
-- PostgreSQL 16+ | pg_trgm | pgvector | Türkçe Tam Metin Arama (FTS)
-- DEĞİŞMEZ KURAL:
--   Ajanlar ve arama servisleri ASLA ham tabloyu doğrudan sorgulamaz;
--   yalnızca 3-kilit garantili publishable_yargitay_decisions görünümünü okur.
-- ==========================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Karar Deposu (11M+ kayıt için yıllık veya daire bazlı bölümlenebilir)
CREATE TABLE IF NOT EXISTS yargitay_decisions (
  id                TEXT PRIMARY KEY,              -- yrg-<sha256_prefix>
  chamber           TEXT NOT NULL,                 -- Ör. "3. Hukuk Dairesi", "Hukuk Genel Kurulu"
  chamber_rank      SMALLINT NOT NULL DEFAULT 40,  -- İBK=100, HGK/CGK=75, Daire=40
  esas_no           TEXT NOT NULL,                 -- YYYY/SAYI
  karar_no          TEXT NOT NULL,                 -- YYYY/SAYI
  karar_tarihi      DATE NOT NULL,
  karar_yili        SMALLINT NOT NULL,
  law_refs          TEXT[] NOT NULL DEFAULT '{}',
  keywords          TEXT[] NOT NULL DEFAULT '{}',
  agent_domains     TEXT[] NOT NULL DEFAULT '{}',  -- kira, is, tuketici, borclar, kvkk, usul
  summary           TEXT NOT NULL,
  full_text         TEXT,
  source_url        TEXT,
  content_hash      CHAR(64) NOT NULL UNIQUE,      -- SHA-256 bütünlük özeti

  -- 3-Kilit Yayın Doğrulaması (Değişmez Kural: ZH-3LOCK-V1)
  verified          BOOLEAN NOT NULL DEFAULT FALSE,
  published         BOOLEAN NOT NULL DEFAULT FALSE,
  finalized         BOOLEAN NOT NULL DEFAULT FALSE,

  -- Yürürlük ve Güncellik Takibi (aşılmış / mülga içtihatları ayır)
  is_superseded     BOOLEAN NOT NULL DEFAULT FALSE,
  superseded_note   TEXT,

  -- Türkçe Tam Metin + Anlamsal Vektör İndeksi
  search_tsv        TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('turkish', coalesce(chamber, '') || ' ' || coalesce(esas_no, '') || ' ' || coalesce(karar_no, '') || ' ' || coalesce(summary, ''))
  ) STORED,
  embedding         VECTOR(1536),

  ingested_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_esas_format  CHECK (esas_no  ~ '^[0-9]{4}/[0-9]+$'),
  CONSTRAINT chk_karar_format CHECK (karar_no ~ '^[0-9]{4}/[0-9]+$')
);

-- 2. Ajanların TEK OKUMA KAPISI: Doğrulanmış + Yayınlanmış + Kesinleşmiş + Yürürlükte
CREATE OR REPLACE VIEW publishable_yargitay_decisions AS
SELECT
  id, chamber, chamber_rank, esas_no, karar_no, karar_tarihi, karar_yili,
  law_refs, keywords, agent_domains, summary, source_url, content_hash,
  search_tsv, embedding
FROM yargitay_decisions
WHERE verified = TRUE
  AND published = TRUE
  AND finalized = TRUE
  AND is_superseded = FALSE;

-- 3. Karantina Tablosu (doğrulanmamış / yayınlanmamış / kesinleşmemiş / bozuk kayıtlar)
CREATE TABLE IF NOT EXISTS quarantined_yargitay_decisions (
  id              BIGSERIAL PRIMARY KEY,
  raw_esas_no     TEXT,
  raw_karar_no    TEXT,
  reasons         TEXT[] NOT NULL,
  raw_payload     JSONB,
  quarantined_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. İçtihat Üstünlük / Aşılma İlişkisi (İBK, HGK, yeni tarihli karar eski kararı aşar)
CREATE TABLE IF NOT EXISTS decision_supersedes (
  newer_decision_id TEXT NOT NULL REFERENCES yargitay_decisions(id) ON DELETE CASCADE,
  older_decision_id TEXT NOT NULL REFERENCES yargitay_decisions(id) ON DELETE CASCADE,
  relation_type     TEXT NOT NULL CHECK (relation_type IN ('IBK_OVERRULES', 'HGK_CLARIFIES', 'LAW_CHANGE_SUPERSEDED', 'CHAMBER_UPDATE')),
  note              TEXT,
  recorded_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (newer_decision_id, older_decision_id)
);

-- 5. Yüksek Hızlı İndeksler (11M+ ölçek)
CREATE INDEX IF NOT EXISTS idx_yrg_tsv         ON yargitay_decisions USING GIN (search_tsv);
CREATE INDEX IF NOT EXISTS idx_yrg_law_refs    ON yargitay_decisions USING GIN (law_refs);
CREATE INDEX IF NOT EXISTS idx_yrg_domains     ON yargitay_decisions USING GIN (agent_domains);
CREATE INDEX IF NOT EXISTS idx_yrg_esas_trgm   ON yargitay_decisions USING GIN (esas_no gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_yrg_karar_trgm  ON yargitay_decisions USING GIN (karar_no gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_yrg_rank_date   ON yargitay_decisions (chamber_rank DESC, karar_tarihi DESC)
  WHERE verified = TRUE AND published = TRUE AND finalized = TRUE AND is_superseded = FALSE;

-- Vektör indeksi (embedding doldurulduğunda etkinleştirilir)
-- CREATE INDEX IF NOT EXISTS idx_yrg_embedding_hnsw
--   ON yargitay_decisions USING hnsw (embedding vector_cosine_ops);

-- 6. Kalıcı Ajan Öğrenme ve Benchmark Kayıtları
CREATE TABLE IF NOT EXISTS agent_learned_rules (
  id              TEXT PRIMARY KEY,
  agent_id        TEXT NOT NULL,
  title           TEXT NOT NULL,
  keywords        TEXT[] NOT NULL,
  severity        TEXT NOT NULL CHECK (severity IN ('high', 'mid', 'low')),
  law_ref         TEXT NOT NULL,
  explanation     TEXT NOT NULL,
  recommendation  TEXT NOT NULL,
  source_decision_id TEXT REFERENCES yargitay_decisions(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS benchmark_runs (
  id                      BIGSERIAL PRIMARY KEY,
  run_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  hallucination_rate      NUMERIC(5,2) NOT NULL,  -- Hedef: 0.00
  quarantine_precision    NUMERIC(5,2) NOT NULL,  -- Hedef: 100.00
  critical_risk_recall    NUMERIC(5,2) NOT NULL,
  cross_exam_conflict_hit NUMERIC(5,2) NOT NULL,
  notes                   TEXT
);
