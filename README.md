# Nexora

> **“Nexora – hukuk artık herkes için anlaşılır.”**

Nexora; tek merkezli **Yapay Zekâ Küresi**, **7 canlı ajan** (`A0` Baş Denetçi + `A1–A6` Uzman Hukuk Ajanı), **Sade Türk Hukuku Sözlüğü**, **KVKK Gizlilik Kalkanı**, **Güvenli Madde (Redline)** şablonları ve **Sıfır Halüsinasyon (`ZH-3LOCK-V1`)** yayın kapısıyla tasarlanmış Türkçe hukuki denetim platformudur.

---

## Temel Bileşenler

| Sayfa / Araç | Açıklama |
| --- | --- |
| `index.html` | Tanıtım sayfası + tek merkezli **Yapay Zekâ Küresi** (`scripts/sphere-hub.js`, özel görsele hazır yuva) ve otomatik belge tanımlama |
| `ajanlar.html` | **7 Canlı Ajan Stüdyosu**: `.docx/.txt/.md/.html/.pdf` yükleme, **KVKK Maskeleme**, 6 ayrı uzman raporu, **Redline** güvenli madde metinleri, **6×6 çapraz sorgulama**, **Nihai Karar Raporu**, canlı 7 ajan sohbeti ve Markdown/PDF çıktı |
| `sozluk.html` | **36 kavramlık** aranabilir, kategori filtreli ve kanun referanslı **Sade Türk Hukuku Sözlüğü** |
| `server/index.mjs` | Sıfır harici bağımlılıklı canlı Node.js orkestratör (`.env` otomatik okuma, güvenlik başlıkları, `POST /api/yargitay/verify-text`, canlı arama adaptörü, kalıcı öğrenme ve periyodik öz-güncelleme) |
| `db/schema.sql` | **11 milyon Yargıtay kararı** için PostgreSQL 16+ + Türkçe FTS + `pgvector` + `publishable_yargitay_decisions` görünümü + `decision_supersedes` yürürlük ilişkisi |

---

## Değişmez Kural: Sıfır Halüsinasyon (`ZH-3LOCK-V1`)

1. Bir karar yalnızca **`verified === true`**, **`published === true`**, **`finalized === true`**, **`isSuperseded !== true`** ve eksiksiz resmi künyeyle (`Daire`, `Esas No`, `Karar No`, `Tarih`, `SHA-256`) yayınlanabilir.
2. Doğrulanmış karar havuzunda eşleşme yoksa hiçbir ajan tahminî karar numarası üretmez; yalnızca kanun maddesi uyarısı verilir ve *"doğrulanmış karar bulunamadı"* notu düşülür.
3. Sohbet ve LLM yanıtları çıkışta **`filterUnverifiedCitations`** filtresinden geçer; havuz dışı her `YYYY/SAYI E./K.` atfı engellenir.

---

## Hızlı Başlangıç

### Node.js Canlı Sunucu (Önerilen)

```bash
cp .env.example .env   # isteğe bağlı: SEARCH_API_KEY, LLM_API_KEY, YARGITAY_API_URL
npm start              # http://127.0.0.1:4175
```

### Docker ile Çalıştırma

```bash
docker build -t nexora-legal .
docker run -p 4175:4175 -v "$(pwd)/data:/app/data" nexora-legal
```

### Test, Benchmark ve 11M Yargıtay Araçları

```bash
npm test                                    # 12/12 birim & entegrasyon testi
npm run benchmark                           # %0 halüsinasyon, %100 karantina, risk & çapraz sorgu ölçümü
npm run detect -- ./ornek.jsonl             # Sunucu veri formatı ve eksik kilit tanıyıcı
npm run ingest -- ./ham-kararlar.jsonl      # 11M satır streaming doğrulama ve karantina
```

---

## Dokümantasyon

- [Sıfır Halüsinasyon & 11M Yargıtay Mimarisi](./docs/zero-hallucination-yargitay.md)
- [7 Ajan Sistemi](./docs/agent-system.md)
- [Mimari Tasarım](./docs/architecture.md)
- [Tasarım Sistemi](./docs/design-system.md)
- [Yol Haritası](./docs/roadmap.md)
- [Katkı Rehberi](./CONTRIBUTING.md)

## Lisans

[MIT Lisansı](./LICENSE) — Bilgilendirme amaçlıdır; hukuki danışmanlık yerine geçmez.
