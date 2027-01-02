/* ==========================================================================
   Nexora — Önerilen Güvenli Madde Metinleri (Redline Clause Library)
   Her madde şablonu yalnızca genel Türk mevzuatı ilkelerine göre dengeli
   örnek metin sunar; somut sözleşmelerde avukat kontrolü önerilir.
   ========================================================================== */

export const SAFE_CLAUSES = {
  // A1 — Kira & Gayrimenkul
  kira_artis:
    '“Kira bedeli, her yenileme döneminde bir önceki kira yılının TÜFE on iki aylık ortalamaları değişim oranını aşmamak kaydıyla artırılır.”',
  kira_depozito:
    '“Kiracı tarafından verilen güvence bedeli 3 aylık kira bedelini aşamaz ve kiraya verenin onayı olmaksızın çekilemeyen vadeli bir banka hesabında saklanır. Tahliye halinde teslim tutanağına göre gecikmeksizin iade edilir.”',
  kira_tahliye:
    '“Tahliye taahhüdü ancak kiralananın fiilen teslim edilmesinden sonraki bir tarihte, taraflarca yazılı ve açık tarihli olarak ayrıca düzenlenebilir.”',
  kira_gider:
    '“Olağan kullanım ve günlük bakım giderleri kiracıya; ana yapıya ilişkin esaslı onarım, yalıtım ve demirbaş yenilemeleri kiraya verene aittir.”',

  // A2 — İş & SGK
  is_rekabet:
    '“Rekabet yasağı, iş sözleşmesinin çalışanın haklı olmayan feshi dışında sona ermesi halinde, doğrudan görev yapılan il ile sınırlı olmak üzere en fazla 12 ay süreyle geçerlidir.”',
  is_ihbar:
    '“Deneme süresi en fazla 2 aydır. Sözleşmenin feshinde 4857 sayılı İş Kanunu m. 17’de öngörülen yasal bildirim süreleri karşılıklı olarak uygulanır.”',
  is_mesai:
    '“Yıllık 270 saate kadar olan fazla çalışmaların ücretlendirilmesi mevzuata uygun şekilde belirlenir; 270 saati aşan çalışmalar ayrıca ödenir veya çalışanın onayıyla serbest zaman olarak kullandırılır.”',
  is_ceza:
    '“Cezai şart hükümleri yalnızca karşılıklı ve dengeli olarak düzenlenebilir; çalışan aleyhine tek taraflı cezai şart uygulanmaz (TBK m. 420).”',

  // A3 — Tüketici & E-Ticaret
  tuk_cayma:
    '“Tüketici, mesafeli sözleşmelerde yasal istisnalar saklı kalmak üzere teslim veya onay tarihinden itibaren 14 gün içinde gerekçe göstermeksizin ve cezai şart ödemeksizin cayma hakkına sahiptir.”',
  tuk_yenileme:
    '“Belirli süreli abonelik, yenileme tarihinden en az 14 gün önce yazılı bilgilendirme yapılmadıkça otomatik uzamaz. Kullanıcı, üyeliği başlattığı kadar kolay bir yöntemle (uygulama içi veya e-posta) iptal edebilir.”',
  tuk_haksiz:
    '“Fiyat veya hizmet kapsamındaki esaslı değişiklikler en az 30 gün önceden yazılı olarak bildirilir; kabul etmeyen tüketici cezasız fesih hakkına sahiptir.”',

  // A4 — Borçlar & Sözleşmeler
  borc_ceza:
    '“Cezai şart her iki taraf için eşit ve makul bir üst sınırla (örneğin yıllık sözleşme bedelinin %10’unu aşmayacak şekilde) uygulanır; ihlalin giderilmesi için öncelikle yazılı süre tanınır.”',
  borc_fesih:
    '“Esaslı ihlal halinde karşı tarafa durumu gidermesi için yazılı olarak en az 15 iş günü süre verilir. Bu sürede giderilmezse fesih hakkı karşılıklı olarak doğar.”',
  borc_temerrut:
    '“Gecikme halinde yalnızca vadesi geçmiş tutara yasal ticari/temerrüt faizi uygulanır. Muacceliyet şartı ancak ardışık iki taksitin yazılı ihtara rağmen 15 gün içinde ödenmemesi halinde doğar.”',
  borc_kefil:
    '“Kefalet, yalnızca kefilin kendi el yazısıyla belirttiği azami tutar ve tarih ile sınırlıdır; adi kefalet esastır ve yasal eş rızası tamamlanmadıkça hüküm doğurmaz (TBK m. 583–584).”',
  borc_mucbir:
    '“Deprem, salgın, savaş veya resmî idari yasak gibi mücbir sebep hallerinde etkilenen yükümlülükler askıya alınır; halin 60 günü aşması halinde taraflar cezasız fesih hakkını kullanabilir.”',

  // A5 — KVKK & Bilişim
  kvkk_riza:
    '“Kişisel veriler için aydınlatma metni ile açık rıza onayı ayrı ayrı sunulur. Açık rıza hizmetin ön koşulu haline getirilemez ve veri sahibi tarafından her zaman geri alınabilir.”',
  kvkk_aktarim:
    '“Kişisel veriler yalnızca açıkça sayılan alıcı gruplarıyla ve belirtilen amaçla sınırlı olarak paylaşılır. Yurt dışı aktarım ancak 6698 s. KVKK m. 9’daki yasal güvenceler sağlandığında yapılabilir.”',
  kvkk_ticari:
    '“Ticari elektronik ileti onayı isteğe bağlı ayrı bir kutucukla alınır; alıcı dilediği zaman tek adımla ve ücretsiz olarak ileti alımını reddedebilir.”',

  // A6 — Usul, Süre & Uyuşmazlık
  usul_ihtar:
    '“Bildirimler tarafların beyan ettiği KEP, kayıtlı e-posta veya iadeli taahhütlü mektup adreslerine yazılı olarak yapılır; adres değişiklikleri 7 iş günü içinde bildirilmelidir.”',
  usul_yetki:
    '“Uyuşmazlıkların çözümünde HMK kapsamındaki genel yetkili mahkemeler ve varsa zorunlu arabuluculuk yolu geçerlidir. Tek taraflı münhasır delil şartı uygulanmaz.”',
  usul_sure:
    '“Tüm itiraz ve bildirim süreleri, yazılı tebligatın ulaştığı tarihten itibaren en az 7–15 iş günü olarak belirlenir; kanuni zamanaşımı sürelerinden önceden feragat edilmez.”',
  usul_ispat:
    '“Sözleşmenin tüm ekleri, fiyat listeleri ve teslim/demirbaş tutanakları taraflarca paraflanarak tek dosya halinde saklanır; ödemeler banka üzerinden açıklamalı olarak yapılır.”'
};
