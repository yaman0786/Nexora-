# Nexora

> **“Nexora – hukuk artık herkes için anlaşılır.”**

Nexora, karmaşık sözleşmeleri, bildirimleri ve gündelik hukuk metinlerini **sade Türkçe** ile anlaşılır hale getirmeyi hedefleyen, gizlilik öncelikli ve şeffaf bir dijital hukuk rehberi projesidir.

---

## Öne Çıkan Özellikler

- **Editöryal ve Sade Tanıtım Deneyimi:** Yüksek okunabilirlik sunan sıcak parşömen ve koyu çam paleti, Türkçe karakter desteği tam tipografi (`Newsreader`, `Plus Jakarta Sans`, `IBM Plex Mono`) ve mobil uyumlu düzen.
- **Etkileşimli Sadeleştirme Önizlemesi:**
  - *Kira Sözleşmesi* (`TBK m. 342 · m. 344`), *İş Sözleşmesi* (`İşK m. 17 · TBK m. 444–445`) ve *Abonelik & Cayma* (`TKHK m. 48 · m. 52`) hazır senaryoları.
  - **Madde Analizi** ve **Yol Haritası** görünüm geçişi.
  - **Kendi Metniniz** modu: Tamamen tarayıcıda çalışan, 15 temel hukuki kavramı tespit edip sade Türkçe açıklamalarını ve mevzuat referanslarını sunan kural tabanlı terim çözümleyici.
  - Tek tıkla **Özeti Kopyala** desteği ve bildirim geri bildirimi.
- **Nasıl Çalışır & Kullanım Alanları:** Bireyler ve küçük işletmeler/girişimler için net fayda özeti.
- **Erişilebilir SSS Akordiyonu:** Klavye ve ekran okuyucu uyumlu (`aria-expanded`, `aria-controls`, `role="region"`) sıkça sorulan sorular bölümü.
- **Sıfır Bağımlılık:** Build aracı gerektirmeyen temiz HTML5, Vanilla CSS ve modern JavaScript mimarisi.

---

## Dizin Yapısı

```text
Nexora-/
├── index.html               # Ana sayfa ve semantik HTML5 yapısı
├── styles/
│   ├── tokens.css           # Renk, tipografi, boşluk ve gölge tasarım tokenları
│   └── main.css             # Responsive düzen ve bileşen stilleri
├── scripts/
│   └── app.js               # Etkileşimli önizleme, terim sözlüğü, akordiyon ve doğrulama
├── assets/
│   ├── hero-desk.jpg        # Editöryal hero görseli
│   ├── clarity-scene.jpg    # Süreç bölümü görseli
│   └── favicon.svg          # Minimalist marka ikonu
├── docs/
│   ├── architecture.md      # Teknik mimari ve gelecek entegrasyon planı
│   ├── design-system.md     # Marka dili, renk paleti ve tipografi rehberi
│   └── roadmap.md           # Faz bazlı ürün yol haritası
├── CONTRIBUTING.md          # Katkı kuralları ve geliştirme akışı
├── LICENSE                  # MIT Lisansı
└── README.md
```

---

## Yerel Ortamda Çalıştırma

Proje herhangi bir derleme adımı gerektirmez. Depoyu klonladıktan sonra basit bir yerel HTTP sunucusuyla görüntüleyebilirsiniz:

```bash
# Python 3 ile
python3 -m http.server 8080
```

Ardından tarayıcınızda `http://localhost:8080` adresini açın.

Alternatif olarak Node.js ile:

```bash
npx serve .
```

---

## Sorumluluk ve Etik İlkeler

- Nexora yalnızca **bilgilendirme ve sadeleştirme** amacı taşır; avukatlık hizmeti veya resmi hukuki danışmanlık yerine geçmez.
- Canlı önizleme ve özel metin çözümleyici **tamamen istemci tarafında** çalışır; girilen metinler hiçbir sunucuya gönderilmez veya saklanmaz.
- Yüksek riskli ya da uyuşmazlık içeren durumlarda yetkin bir avukata danışılması önerilir.

---

## Dokümantasyon

- [Mimari Tasarım](./docs/architecture.md)
- [Tasarım Sistemi](./docs/design-system.md)
- [Yol Haritası](./docs/roadmap.md)
- [Katkı Rehberi](./CONTRIBUTING.md)

---

## Lisans

Bu proje [MIT Lisansı](./LICENSE) ile lisanslanmıştır.
