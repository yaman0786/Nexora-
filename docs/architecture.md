# Mimari Tasarım

Nexora’nın ilk sürümü, yüksek hız, sıfır derleme karmaşıklığı ve kolay bakım ilkeleriyle **saf HTML5 + Vanilla CSS + Vanilla JavaScript** mimarisinde geliştirilmiştir.

## 1. Katman Ayrımı

| Katman | Dosya | Sorumluluk |
| --- | --- | --- |
| Yapı & SEO | `index.html` | Semantik bölümler, meta/Open Graph etiketleri, ARIA rolleri |
| Tasarım Tokenları | `styles/tokens.css` | Renk, tipografi, aralık, köşe ve gölge değişkenleri |
| Arayüz & Düzen | `styles/main.css` | Duyarlı grid sistemleri, bileşen stilleri ve hareket kuralları |
| Etkileşim | `scripts/app.js` | Senaryo geçişleri, Türkçe terim çözümleyici, akordiyon, form ve gözlemciler |
| Görseller | `assets/` | Optimize edilmiş editöryal görseller ve vektörel favicon |

## 2. Veri ve Gizlilik Modeli

- **Sunucusuz Önizleme:** Canlı demo senaryoları ve `Kendi Metniniz` çözümleyicisi tamamen tarayıcı belleğinde çalışır. Hiçbir metin dışarıya gönderilmez veya `localStorage` üzerinde kalıcı olarak tutulmaz.
- **Güvenli DOM Oluşturma:** Kullanıcı girdisinden türetilen veya şablona aktarılan tüm metinler `escapeHtml` yardımcısı ile arındırılır.
- **Türkçe Normalizasyon:** Metin eşleştirme işlemleri `toLocaleLowerCase('tr-TR')` kullanılarak `İ/i` ve `I/ı` dönüşüm hatalarını önler.

## 3. Erişilebilirlik Standartları

- Klavye kullanıcıları için **Ana içeriğe atla** bağlantısı (`.skip-link`)
- Yüksek kontrastlı odak göstergeleri (`:focus-visible`)
- Akordiyon ve sekme gruplarında `role="tablist"`, `role="tab"`, `aria-selected`, `aria-expanded`, `aria-controls` ve `aria-live="polite"` kullanımı
- `prefers-reduced-motion: reduce` tercihi için animasyon kapatma desteği

## 4. Gelecek Arka Uç Entegrasyonu (Faz 3 Hazırlığı)

İleride PDF/DOCX yükleme ve kaynaklı yapay zeka çözümlemesi eklendiğinde önerilen yapı:

1. **Belge Ayrıştırıcı (Parser):** İstemci veya izole servis üzerinde metin çıkarımı ve PII maskeleme.
2. **Mevzuat İndeksi (RAG):** Güncel TBK, İşK, TKHK ve KVKK maddeleriyle doğrulanabilir kaynak eşleştirme.
3. **Analiz API’si:** Yapılandırılmış JSON yanıtı (`summary`, `risks[]`, `references[]`, `nextSteps[]`).
4. **Sıfır Kalıcılık Seçeneği:** Kullanıcının açık onayı olmadan yüklenen belgelerin saklanmaması.
