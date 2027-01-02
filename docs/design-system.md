# Tasarım Sistemi

Nexora’nın görsel dili **sıcak editöryal güvenilirlik** üzerine kuruludur. Soğuk kurumsal şablonlar veya göz yoran koyu neon temalar yerine; okuma kolaylığını, sakin otoriteyi ve şeffaflığı öne çıkarır.

## Renk Paleti

| Rol | Değişken | Değer | Kullanım |
| --- | --- | --- | --- |
| Ana Zemin | `--surface-canvas` | `#FAF8F4` | Sayfa arka planı (sıcak parşömen) |
| İkincil Bant | `--surface-linen` | `#F2EDE4` | Bölüm ritmi ve alt bilgi yüzeyi |
| Yükseltilmiş Yüzey | `--surface-elevated` | `#FFFFFF` | Kartlar ve önizleme paneli |
| Ana Marka | `--brand-pine` | `#0F4C4A` | Başlık vurguları, birincil butonlar, etik bant |
| İkincil Vurgu | `--brand-brass` | `#A87932` | İnce çizgiler, adım numaraları, üst etiketler |
| Ana Mürekkep | `--ink-primary` | `#14181F` | Gövde ve başlık metni |
| İkincil Mürekkep | `--ink-secondary` | `#49515F` | Açıklama metinleri |

## Tipografi

- **Editöryal Başlıklar (`--font-display`):** `Newsreader` — optik boyutlandırmalı serif; hukuk yayınlarının ciddiyetini modern okunabilirlikle birleştirir.
- **Arayüz & Gövde (`--font-sans`):** `Plus Jakarta Sans` — Türkçe karakter (`ç, ğ, ı, İ, ö, ş, ü`) desteği güçlü, dengeli humanist sans-serif.
- **Mevzuat Referansları (`--font-mono`):** `IBM Plex Mono` — `TBK m. 344`, `İşK m. 17` gibi madde kodlarında görsel ayrım sağlar.

## Dil ve Ton İlkeleri

1. **Kısa ve net cümleler:** Her paragraf ilk cümlede ana fikri verir.
2. **Jargonsuz anlatım:** Teknik bir terim geçiyorsa hemen günlük Türkçe karşılığı açıklanır.
3. **Abartısız güven:** Kesin yargılar veya “garanti” ifadeleri yerine kaynaklı ve ölçülü bilgilendirme dili kullanılır.
4. **Sınırları görünür tutma:** Bilgilendirme uyarısı kullanıcının kolayca görebileceği yerlerde sakin bir tonda yer alır.

## Kırılım Noktaları

- `> 980px`: Masaüstü çift sütunlu editöryal düzen
- `≤ 980px`: Önizleme, süreç ve kapanış kutuları tek sütuna geçer
- `≤ 820px`: Üst menü mobil çekmeceye dönüşür
- `≤ 640px`: Özellik kartları, kullanım alanları ve alt bilgi tek sütuna iner
