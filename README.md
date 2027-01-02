# Nexora

> **“Nexora – hukuk artık herkes için anlaşılır.”**

Nexora, karmaşık sözleşmeleri ve hukuki metinleri **1 Canlı Baş Denetçi Ajan** ve **6 Uzman Hukuk Ajanı**ndan oluşan toplam **7 ajanlı** iş akışıyla inceleyen, gizlilik öncelikli ve şeffaf bir dijital hukuk denetim platformudur.

---

## 7 Ajanlı Hukuki Denetim Mimarisi (`ajanlar.html`)

- **A1 — Kira & Gayrimenkul Ajanı** (`TBK m. 299–378`)
- **A2 — İş & SGK Ajanı** (`4857 s. İşK`, `TBK m. 420`, `TBK m. 444–445`)
- **A3 — Tüketici & E-Ticaret Ajanı** (`6502 s. TKHK`)
- **A4 — Borçlar & Sözleşmeler Ajanı** (`6098 s. TBK`)
- **A5 — KVKK & Bilişim Ajanı** (`6698 s. KVKK`, `6563 s. ETK`)
- **A6 — Usul, Süre & Uyuşmazlık Ajanı** (`HMK`, `İİK`, `TBK m. 146–147`)
- **A0 — Baş Denetçi (Canlı Ajan):** 6 uzman raporu ve **6×6 çapraz sorgulama** kayıtlarını derler, çelişkileri çözümler, **Nihai Karar Raporu** üretir ve sorularınızı canlı yanıtlar.

### Temel Özellikler

- **Dosya Yükleme:** `.docx`, `.txt`, `.md`, `.html`, `.csv` ve metin tabanlı `.pdf` dosyaları tamamen tarayıcı içinde okunur.
- **6 Ayrı Uzman Raporu:** Her ajan kendi alanında risk skoru (`0–100`), eşleşen madde alıntısı, mevzuat dayanağı ve revizyon önerisi üretir.
- **Çapraz Sorgulama Matrisi:** Ajanlar birbirlerinin raporlarını sorgular; *Çelişki Tespit*, *Şerh Düşüldü*, *Güçlendirildi* ve *Onaylandı* kayıtları üretip skorları revize eder.
- **Nihai Karar & Canlı Sohbet:** Ağırlıklı risk endeksi, mutabakat oranı, öncelikli revizyon listesi, tespit edilen süreler ve Baş Denetçi canlı soru-cevap paneli.
- **Dışa Aktarma:** Tam raporu Markdown (`.md`) olarak indirebilir veya doğrudan yazdırıp PDF olarak kaydedebilirsiniz.

---

## Dizin Yapısı

```text
Nexora-/
├── index.html               # Tanıtım sayfası, 7 ajan mimarisi ve hızlı önizleme
├── ajanlar.html             # 7 ajanlı belge yükleme, çapraz sorgu ve Baş Denetçi stüdyosu
├── styles/
│   ├── tokens.css           # Renk, tipografi, boşluk ve gölge tasarım tokenları
│   ├── main.css             # Ana sayfa stilleri
│   └── agents.css           # 7 ajanlı stüdyo, 6×6 matris ve yazdırma (@media print) stilleri
├── scripts/
│   ├── app.js               # Ana sayfa etkileşimleri ve hızlı sadeleştirme simülasyonu
│   ├── agents-data.js       # 7 ajan tanımları, kurallar ve 4 örnek Türkçe belge
│   ├── agent-engine.js      # DOCX/metin okuma, analiz, çapraz sorgu ve Baş Denetçi motoru
│   └── agents-ui.js         # Stüdyo arayüz kontrolcüsü
├── assets/
│   ├── hero-desk.jpg
│   ├── clarity-scene.jpg
│   └── favicon.svg
├── docs/
│   ├── agent-system.md      # 7 ajanlı iş akışı ve LLM API adaptör rehberi
│   ├── architecture.md      # Teknik mimari
│   ├── design-system.md     # Tasarım sistemi ve dil ilkeleri
│   └── roadmap.md           # Yol haritası
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

---

## Yerel Ortamda Çalıştırma

### 1. Canlı 7-Ajanlı Sunucu (Önerilen — sıfır harici paket)

```bash
cp .env.example .env   # isteğe bağlı: SEARCH_API_KEY ve LLM_API_KEY ekleyin
npm start              # node server/index.mjs
```

- Tanıtım sayfası: `http://127.0.0.1:4175/index.html`
- 7 Canlı Ajan Stüdyosu: `http://127.0.0.1:4175/ajanlar.html`
- Sağlık kontrolü: `http://127.0.0.1:4175/api/health`

### 2. Yalnızca Statik Önizleme (tarayıcı `localStorage` hafızasıyla)

```bash
python3 -m http.server 8080
```

> **Dürüstlük Notu:** Canlı internet araması (`Tavily / Serper / Brave`) ve LLM tabanlı muhakeme için `.env` ortam değişkenleri tanımlanabilir. Anahtar girilmediğinde sistem sahte sonuç üretmeden açık web denemesi, resmi mevzuat portalları ve yerel canlı/öğrenme motoruyla şeffaf biçimde çalışır.

---

## Sorumluluk ve Gizlilik

- Nexora **bilgilendirme ve ön inceleme** aracıdır; avukatlık veya resmi hukuki danışmanlık yerine geçmez.
- Mevcut sürümde tüm dosya okuma, 6 ajan raporu, çapraz sorgulama ve Baş Denetçi sentezi **tarayıcı içi yerel kurallarla** çalışır; yüklenen dosyalar dış sunucuya gönderilmez.

---

## Sıfır Halüsinasyon & 11M Yargıtay Araçları

- **Değişmez Kural (`ZH-3LOCK-V1`):** Yalnızca `verified === true`, `published === true` ve `finalized === true` kararlar raporlara ve sohbet yanıtlarına girebilir; eşleşmeyen bulgularda karar numarası uydurulmaz.
- **Otomatik Testler:** `npm test` (`tests/verify-all.mjs` — 7/7)
- **Kalite Benchmark:** `npm run benchmark` (`tests/benchmark-checkmate.mjs` — %0 halüsinasyon, %100 karantina)
- **11M Akışkan İçe Aktarım:** `npm run ingest -- ./ham-kararlar.jsonl` (`scripts/ingest-yargitay.mjs`)
- **Sunucu Format Tanıyıcı:** `npm run detect -- ./ornek.jsonl` (`scripts/sample-format-detector.mjs`)
- **Üretim DB Şeması:** [db/schema.sql](./db/schema.sql) (PostgreSQL 16+ · Türkçe FTS · `pgvector` · `decision_supersedes` yürürlük ilişkisi)

---

## Dokümantasyon

- [Sıfır Halüsinasyon & 11M Yargıtay Mimarisi](./docs/zero-hallucination-yargitay.md)
- [7 Ajan Sistemi](./docs/agent-system.md)
- [Mimari Tasarım](./docs/architecture.md)
- [Tasarım Sistemi](./docs/design-system.md)
- [Yol Haritası](./docs/roadmap.md)
- [Katkı Rehberi](./CONTRIBUTING.md)

## Lisans

[MIT Lisansı](./LICENSE)
