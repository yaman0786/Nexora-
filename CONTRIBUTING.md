# Nexora’ya Katkı Rehberi

Nexora’nın amacı hukuki bilgiyi herkes için sade, erişilebilir ve güvenilir kılmaktır. Her türlü dokümantasyon, kavram sözlüğü, arayüz ve erişilebilirlik katkısına açığız.

## Katkı Akışı

1. Depoyu fork edin veya yeni bir çalışma dalı (branch) oluşturun:
   ```bash
   git checkout -b ozellik/yeni-kavramlar
   ```
2. Değişikliklerinizi sade, anlaşılır ve mevcut tasarım tokenlarına (`styles/tokens.css`) uygun biçimde yapın.
3. Yerel ortamda `python3 -m http.server 8080` ile sayfayı açıp masaüstü ve mobil görünümlerde test edin.
4. Açıklayıcı bir commit mesajı yazarak dalınızı gönderin ve bir Pull Request açın.

## İçerik ve Dil İlkeleri

- Yeni hukuki kavram eklerken **günlük Türkçe** açıklamaya ve ilgili **kanun maddesi referansına** yer verin.
- Hukuki danışmanlık izlenimi veren kesin taahhüt ifadelerinden kaçının.
- Erişilebilirlik (`aria-*`, klavye navigasyonu, renk kontrastı) ve Türkçe karakter doğruluğunu koruyun.

## Sorun Bildirimi

Bir hata, yanlış mevzuat referansı veya geliştirme önerisi fark ettiğinizde GitHub Issues üzerinden kısa ve anlaşılır bir kayıt açabilirsiniz.
