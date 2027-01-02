# Ürün Yol Haritası

## Tamamlanan Özellikler

- [x] Marka kimliği ve sıcak editöryal tasarım sistemi (`styles/tokens.css`, `styles/main.css`, `styles/agents.css`)
- [x] Ana ekran **Yapay Zekâ Küresi** (`index.html`, `scripts/sphere-hub.js`) — özel görsele hazır tek merkez + otomatik belge tanımlama + stüdyoya tek tıkla aktarım
- [x] **7 Canlı Ajan Stüdyosu** (`ajanlar.html`): 1 Canlı Baş Denetçi (`A0`) + 6 Uzman Hukuk Ajanı (`A1–A6`)
- [x] **6×6 Çapraz Sorgulama Matrisi**, canlı 7 ajan sohbeti, geri bildirimle öğrenme ve sürüm takibi (`v1.0.x`)
- [x] **Sıfır Halüsinasyon (`ZH-3LOCK-V1`)**: `verified && published && finalized && !isSuperseded`, SHA-256 hash, İBK/HGK/Daire önceliği, sohbet çıkış filtresi (`filterUnverifiedCitations`) ve `POST /api/yargitay/verify-text`
- [x] **KVKK Gizlilik Kalkanı** (`maskSensitiveData` — TCKN, IBAN, telefon, e-posta, kart no)
- [x] **Güvenli Madde Metinleri (Redline)**: 23 uzman kuralının tamamı için tek tıkla kopyalanabilir güvenli örnek madde metinleri
- [x] **Sade Türk Hukuku Sözlüğü** (`sozluk.html` — 36 kavram, kanun referanslı, aranabilir ve filtrelenebilir)
- [x] **11M Yargıtay Hazırlık Araçları**: PostgreSQL üretim şeması (`db/schema.sql`), esnek adaptör (`server/corpus-adapter.mjs`), akışkan JSONL içe aktarım CLI (`scripts/ingest-yargitay.mjs`), format tanıyıcı (`scripts/sample-format-detector.mjs`)
- [x] **Canlı Node.js Sunucusu**, otomatik `.env` yükleyici, güvenlik başlıkları, `Dockerfile` ve GitHub Actions CI (`.github/workflows/ci.yml`)
- [x] **Otomatik Testler & Benchmark**: `npm test` (12/12) ve `npm run benchmark` (%0 halüsinasyon, %100 karantina)

## Gerçek Saha Bağlantı Adımları (Sonraki Faz)

- [ ] Kullanıcının sunucusundaki **11 milyon gerçek Yargıtay kararının** şema tespiti ve `db/schema.sql` / REST API üzerinden bağlanması
- [ ] **İsteğe bağlı LLM API** (`LLM_API_KEY`) ve **hibrit arama (BM25 + pgvector / OpenSearch)** bağlantısının canlı ortamda ölçülmesi
- [ ] Hukukçu incelemesinden geçmiş gerçek sözleşme benchmark setiyle saha doğrulaması
- [ ] Taranmış görsel PDF’ler için OCR desteği ve dilekçe oluşturucu modülü
