# 7 Canlı Ajanlı Öz-Gelişen Hukuki Denetim Sistemi

Nexora’daki **7 ajanın tamamı (`A0–A6`)** canlı, durum bilgisine sahip, geri bildirimle kendini geliştiren ve internet araması / mevzuat kontrolü yapabilen tekil mimariyle tasarlanmıştır.

## Kadro

| Kod | Ajan | Uzmanlık Alanı | Dayanak Çerçeve |
| --- | --- | --- | --- |
| **A0** | **Baş Denetçi (Canlı)** | Orkestrasyon, çelişki çözümü, nihai sentez ve canlı soru-cevap | Tüm raporlar + çapraz sorgu |
| **A1** | Kira & Gayrimenkul Ajanı | Kira artışı, depozito, tahliye taahhüdü, yan giderler | `TBK m. 299–378` |
| **A2** | İş & SGK Ajanı | İhbar, deneme süresi, rekabet yasağı, fazla mesai, cezai şart | `4857 s. İşK`, `TBK m. 420`, `m. 444–445` |
| **A3** | Tüketici & E-Ticaret Ajanı | Cayma hakkı, otomatik yenileme, abonelik iptali, haksız şart | `6502 s. TKHK` |
| **A4** | Borçlar & Sözleşmeler Ajanı | Cezai şart, fesih, temerrüt, muacceliyet, kefalet, mücbir sebep | `6098 s. TBK` |
| **A5** | KVKK & Bilişim Ajanı | Açık rıza/aydınlatma ayrımı, yurt dışı aktarım, ticari ileti | `6698 s. KVKK`, `6563 s. ETK` |
| **A6** | Usul, Süre & Uyuşmazlık Ajanı | Tebligat/ihtarname, yetkili mahkeme, delil sözleşmesi, zamanaşımı | `HMK`, `İİK`, `TBK m. 146–147` |

## Canlı Çalışma, İnternet Araması ve Öz-Gelişim Mimarisi

```text
Tarayıcı (ajanlar.html) ──► Node.js Canlı Orkestratör (server/index.mjs)
                              ├── /api/agents              (7 ajanın sürüm & durumları)
                              ├── /api/analyze             (6 uzman + çapraz sorgu + A0 sentezi)
                              ├── /api/agents/:id/chat     (A0–A6 canlı sohbet + isteğe bağlı LLM API)
                              ├── /api/agents/:id/search   (Tavily/Serper/Brave veya açık web + resmi portallar)
                              ├── /api/agents/:id/feedback (geri bildirim + yeni kural öğretme → sürüm artışı)
                              └── /api/agents/sync         (manuel & periyodik öz-güncelleme döngüsü)
                                         │
                                         ▼
                              data/knowledge-store.json (kalıcı öğrenme hafızası & evrim günlüğü)
```

### 1. Kendini Geliştirme (Sürekli Öğrenme)
- Kullanıcı herhangi bir uzman raporu için **Faydalı / Geliştirilmeli** geri bildirimi verebilir.
- **Ajana Yeni Kural Öğret** formuyla eklenen her kural (`anahtar kelime`, `mevzuat`, `başlık`, `açıklama`, `risk düzeyi`) kalıcı olarak saklanır, ajanın sürümü yükseltilir (`1.0.0 → 1.0.1`) ve **bir sonraki belge analizine otomatik olarak dahil edilir**.

### 2. Canlı İnternet Araması
- `server/web-search.mjs`, `.env` dosyasında `SEARCH_API_KEY` ve `SEARCH_PROVIDER` (`tavily`, `serper`, `brave`) tanımlandığında doğrudan canlı arama API’sini kullanır.
- Anahtar yoksa açık web (`DuckDuckGo Instant Answer`) denemesi yapar ve resmi Türk hukuku portallarının (`mevzuat.gov.tr`, `resmigazete.gov.tr`, `karararama.yargitay.gov.tr`, `kvkk.gov.tr`) bağlantılarını ekler.
- Ağ kısıtlıysa durumu **dürüstçe** (`Ağ Kısıtlı`) raporlar; sahte arama sonucu üretmez.

### 3. Periyodik Öz-Güncelleme
- `server/index.mjs`, varsayılan olarak her 6 saatte bir (`AUTO_SYNC_INTERVAL_MS`) arka planda mevzuat bağlantı kontrolü ve sürüm denetimi yürütür.
- Arayüzdeki **7 Ajanı Şimdi Güncelle** butonuyla aynı döngü anında tetiklenebilir.

### 4. İsteğe Bağlı LLM Yükseltmesi
- `.env` içinde `LLM_API_KEY`, `LLM_API_URL` ve `LLM_MODEL` tanımlandığında **7 ajanın tamamının sohbet yanıtları** gerçek LLM API’sine yönlendirilir. Anahtar tanımlı değilse yerel canlı + öğrenme motoru çalışmaya devam eder.
- Hibrit tasarım sayesinde Node.js sunucusu kapalıyken (ör. statik GitHub Pages) arayüz otomatik olarak tarayıcı `localStorage` hafızasıyla çalışmayı sürdürür.
