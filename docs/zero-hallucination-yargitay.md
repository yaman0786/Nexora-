# Sıfır Halüsinasyon ve 11 Milyon Yargıtay Kararı Mimarisi

> **Değişmez Sistem Kuralı:** Doğrulanmamış, yayınlanmamış veya kesinleşmemiş hiçbir karar/belge Nexora tarafından **yayınlanamaz** ve hiçbir raporun/yanıtın dayanağı olarak kullanılamaz.

## 1. Üç Kilitli Yayın İlkesi (`ZH-3LOCK-V1`)

Bir Yargıtay kararının herhangi bir ajan raporuna, çapraz sorgu kaydına veya Baş Denetçi Nihai Karar Raporu’na girebilmesi için **aşağıdaki tüm koşulların aynı anda sağlanması zorunludur**:

1. `verified === true` — Karar resmî veya onaylı bir kaynaktan **doğrulanmış** olmalıdır.
2. `published === true` — Karar resmî olarak **yayınlanmış** olmalıdır.
3. `finalized === true` — Karar hukuken **kesinleşmiş** olmalıdır.
4. **Tam Künye Zorunluluğu:** `chamber` (Daire), `esasNo` (`YYYY/SAYI`), `kararNo` (`YYYY/SAYI`), `kararTarihi` ve metin/özet dolu olmalıdır.
5. **SHA-256 Bütünlük İmzası:** Her doğrulanmış kayıt içe aktarım sırasında özetlenir (`contentHash`).

Bu koşullardan herhangi birini sağlamayan kayıtlar otomatik olarak **karantinaya** alınır ve hiçbir arama/raporlama uç noktası tarafından döndürülmez.

## 2. Sıfır Uydurma (No Fabrication) Politikası

- Havuzda ilgili konu için doğrulanmış bir Yargıtay kararı yoksa, sistem **asla** tahminî bir `Esas No / Karar No` üretmez.
- Rapor üzerinde ilgili bulgu `Doğrulanmış Yargıtay kararı bulunamadı — karar atfı engellendi` şeklinde işaretlenir.
- Arayüzde ve API yanıtlarında `publicationGate` nesnesi her raporun doğrulama durumunu (`VERIFIED_CASELAW_GROUNDED`, `PARTIAL_VERIFIED_CASELAW`, `STATUTORY_ONLY_NO_VERIFIED_CASELAW`) açıkça taşır.

## 3. 11 Milyon Karar Ölçeği İçin İçe Aktarım Hattı

### Adım A — Satır Satır (Streaming) Doğrulama ve Karantina

11 milyon karar belleğe (RAM) tek seferde yüklenmeden `scripts/ingest-yargitay.mjs` ile satır satır taranır:

```bash
node scripts/ingest-yargitay.mjs ./ham-kararlar.jsonl \
  --out ./data/verified-decisions.jsonl \
  --quarantine ./data/quarantined-decisions.jsonl
```

Beklenen JSONL satır şeması:

```json
{
  "chamber": "3. Hukuk Dairesi",
  "esasNo": "YYYY/SAYI",
  "kararNo": "YYYY/SAYI",
  "kararTarihi": "GG.AA.YYYY",
  "lawRefs": ["TBK m. 344"],
  "keywords": ["kira artış", "TÜFE"],
  "agentDomains": ["kira"],
  "summary": "Resmî yayınlanmış karar özeti...",
  "sourceUrl": "https://karararama.yargitay.gov.tr/...",
  "verified": true,
  "published": true,
  "finalized": true
}
```

### Adım B — Üretim İndeksi Önerisi (11M+ Ölçek)

- **Tam Metin & Künye Arama:** PostgreSQL (partitioned by `chamber` / year + `GIN` Turkish FTS) veya **OpenSearch / Elasticsearch** (BM25 + exact keyword match on `esasNo`, `kararNo`, `lawRefs`).
- **Anlamsal Eşleştirme (RAG):** `pgvector` veya `Qdrant` ile yalnızca `verified = true AND published = true AND finalized = true` filtresi altında vektör araması (filtre asla opsiyonel değildir).
- **LLM Üretim Sınırı:** İsteğe bağlı `LLM_API_KEY` devredeyken bile modele **yalnızca** doğrulama kapısından geçmiş karar pasajları bağlam olarak verilir; bağlam dışı karar numarası çıktısı post-filter ile reddedilir.
