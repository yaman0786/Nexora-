/* ==========================================================================
   Nexora — Sade Türk Hukuku Kavramları Sözlüğü (36 Temel Kavram)
   Yalnızca genel kanun maddesi referansları içerir; uydurma içtihat yoktur.
   ========================================================================== */

export const DICTIONARY_CATEGORIES = [
  { id: 'all', label: 'Tümü' },
  { id: 'kira', label: 'Kira & Gayrimenkul' },
  { id: 'is', label: 'İş & SGK' },
  { id: 'tuketici', label: 'Tüketici & E-Ticaret' },
  { id: 'borclar', label: 'Borçlar & Sözleşmeler' },
  { id: 'kvkk', label: 'KVKK & Bilişim' },
  { id: 'usul', label: 'Usul, İcra & Süreler' }
];

export const DICTIONARY_TERMS = [
  // Kira & Gayrimenkul (6)
  { term: 'TÜFE Artış Sınırı', category: 'kira', ref: 'TBK m. 344', plain: 'Konut ve çatılı işyeri kiralarında yıllık artış oranının, bir önceki kira yılının TÜFE on iki aylık ortalamasını aşamayacağını belirten yasal üst sınırdır.', tip: '“Hangisi yüksekse” gibi sabit yüksek oran kalıpları yerine yasal tavan yazılmalıdır.' },
  { term: 'Güvence Bedeli (Depozito)', category: 'kira', ref: 'TBK m. 342', plain: 'Olası hasar ve borçlara karşı alınan teminattır. Konut ve çatılı işyerlerinde en fazla 3 aylık kira bedeli tutarında olabilir.', tip: 'Vadeli banka hesabında saklanması ve elden nakit verilmemesi ispat açısından kritiktir.' },
  { term: 'Tahliye Taahhüdü', category: 'kira', ref: 'TBK m. 352', plain: 'Kiracının kiralananı belirli bir tarihte boşaltacağına dair yazılı beyanıdır. Geçerli olması için taşınmaz teslim edildikten sonraki bir tarihte düzenlenmelidir.', tip: 'Sözleşmeyle aynı gün veya boş tarihli taahhüt imzalamayın.' },
  { term: 'Kira Tespit Davası', category: 'kira', ref: 'TBK m. 344–345', plain: 'Beş yıldan uzun süreli veya yenilenen kira sözleşmelerinde kira bedelinin rayiç ve hakkaniyet ölçüsünde yeniden belirlenmesi için açılan davadır.', tip: 'Yeni dönemin başlangıcından en az 30 gün önce yazılı ihtar/dava bildirimi önem taşır.' },
  { term: 'Olağan Kullanım / Esaslı Onarım', category: 'kira', ref: 'TBK m. 301 · m. 317', plain: 'Günlük küçük bakım giderleri kiracıya, binanın ana yapısına ve tesisatına ilişkin esaslı onarımlar kiraya verene aittir.', tip: 'Sözleşmede iki gider türünü birbirinden açıkça ayırın.' },
  { term: 'İhtiyaç Nedeniyle Tahliye', category: 'kira', ref: 'TBK m. 350', plain: 'Kiraya verenin kendisi, eşi, altsoyu, üstsoyu veya bakmakla yükümlü olduğu kişilerin konut ya da işyeri ihtiyacı sebebiyle tahliye talep edebilmesidir.', tip: 'İhtiyaç samimi, gerçek ve zorunlu olmalıdır.' },

  // İş & SGK (6)
  { term: 'İhbar Süresi', category: 'is', ref: 'İşK m. 17', plain: 'Belirsiz süreli iş sözleşmesini sonlandırmadan önce karşı tarafa tanınması gereken önceden haber verme süresidir (kıdeme göre 2–8 hafta).', tip: 'Süreye uymayan taraf ihbar tazminatı ödemekle yükümlü olur.' },
  { term: 'Deneme Süresi', category: 'is', ref: 'İşK m. 15', plain: 'Tarafların birbirini tanıması için konulan ve bildirim süresiz fesih imkânı tanıyan dönemdir. Bireysel sözleşmede en fazla 2 aydır.', tip: 'Toplu iş sözleşmesiyle en fazla 4 aya çıkarılabilir; tek taraflı uzatılamaz.' },
  { term: 'Kıdem Tazminatı', category: 'is', ref: '1475 s. İK m. 14', plain: 'En az 1 yıl çalışan işçinin kanunda sayılan hallerde işten ayrılması durumunda, çalıştığı her tam yıl için son brüt ücreti esas alınarak ödenen tazminattır.', tip: 'Tavan tutar yılda iki kez güncellenir.' },
  { term: 'Rekabet Yasağı', category: 'is', ref: 'TBK m. 444–445', plain: 'Çalışanın işten ayrıldıktan sonra belirli süre aynı alanda rakip işletmede çalışmasını sınırlayan maddedir. Özel haller dışında 2 yılı aşamaz.', tip: 'Yer, süre ve iş konusu bakımından makul tutulmalıdır.' },
  { term: 'Fazla Çalışma (270 Saat)', category: 'is', ref: 'İşK m. 41', plain: 'Haftalık 45 saati aşan çalışmalardır. Ücrete dahil hükmü bulunsa bile yıllık 270 saati aşan kısım ayrıca ödenmelidir.', tip: 'Vardiya, giriş-çıkış ve e-posta kayıtlarını saklamak ispatı güçlendirir.' },
  { term: 'Karşılıklılık İlkesi (Cezai Şart)', category: 'is', ref: 'TBK m. 420', plain: 'Hizmet sözleşmelerinde yalnızca işçi aleyhine konulan cezai şartların geçersiz olduğunu belirten işçi koruyucu kuraldır.', tip: 'Tek taraflı işçi cezai şartlarını mutlaka müzakere edin.' },

  // Tüketici & E-Ticaret (6)
  { term: 'Cayma Hakkı', category: 'tuketici', ref: 'TKHK m. 48', plain: 'Mesafeli ve işyeri dışında kurulan sözleşmelerde tüketicinin kural olarak 14 gün içinde gerekçe göstermeden sözleşmeden dönebilmesidir.', tip: 'Yalnızca yönetmelikte sayılan özel istisnalar (anında ifa edilen dijital içerik vb.) hariçtir.' },
  { term: 'Haksız Şart', category: 'tuketici', ref: 'TKHK m. 5', plain: 'Tüketiciyle müzakere edilmeden sözleşmeye konulan ve dürüstlük kuralına aykırı biçimde dengesizlik yaratan şartlardır; kesin hükümsüzdür.', tip: '“Hiçbir koşulda iade yoktur” gibi genel ifadeler haksız şart riski taşır.' },
  { term: 'Otomatik Yenileme', category: 'tuketici', ref: 'TKHK m. 52', plain: 'İptal edilmezse aboneliğin yeni dönem için kendiliğinden uzamasıdır. İptal yöntemi üyeliği başlatmak kadar kolay olmalıdır.', tip: 'Noter şartı dayatılması tüketici açısından itiraza açıktır.' },
  { term: 'Ayıplı Mal / Hizmet', category: 'tuketici', ref: 'TKHK m. 8–11', plain: 'Sözleşmeye veya makul beklentiye uymayan ürün/hizmettir. Tüketici bedel iadesi, indirim, ücretsiz onarım veya değişim seçimlik haklarına sahiptir.', tip: 'Sorunu fotoğraflayıp yazılı olarak satıcıya bildirin.' },
  { term: 'Ön Bilgilendirme Formu', category: 'tuketici', ref: 'TKHK m. 48', plain: 'Mesafeli satışta tüketicinin onayından önce toplam fiyat, teslimat ve cayma koşullarının açıkça sunulması gereken belgedir.', tip: 'Ön bilgilendirme yapılmadıysa cayma süresi uzayabilir.' },
  { term: 'Tüketici Hakem Heyeti', category: 'tuketici', ref: 'TKHK m. 68', plain: 'Belirli parasal sınırın altındaki tüketici uyuşmazlıklarını mahkemeye gitmeden ve hızlı çözen kuruldur; e-Devlet üzerinden başvurulabilir.', tip: 'Fatura, dekont ve yazışma ekran görüntülerini başvuruya ekleyin.' },

  // Borçlar & Sözleşmeler (6)
  { term: 'Cezai Şart (Ceza Koşulu)', category: 'borclar', ref: 'TBK m. 179–182', plain: 'Sözleşmeye aykırılık halinde ödenmesi önceden kararlaştırılan tutardır. Aşırı yüksek cezai şart hâkim tarafından indirilebilir.', tip: 'Fiili zararla orantılı üst sınır eklemek en güvenli yaklaşımdır.' },
  { term: 'Temerrüt (Borçlunun Gecikmesi)', category: 'borclar', ref: 'TBK m. 117', plain: 'Muaccel (vadesi gelmiş) bir borcun zamanında ödenmemesi veya ifa edilmemesidir. Faiz ve fesih sonuçları doğurabilir.', tip: 'Vade tarihi belli değilse yazılı ihtarnameyle temerrüt oluşur.' },
  { term: 'Muacceliyet Şartı', category: 'borclar', ref: 'TBK Genel Hükümler', plain: 'Tek bir taksitin gecikmesiyle gelecekteki tüm borçların bir anda istenebilir hale gelmesini sağlayan ağır hükümdür.', tip: 'Mümkünse ardışık iki gecikme ve yazılı ihtar sonrası ek süre şartına bağlayın.' },
  { term: 'Müteselsil Kefalet', category: 'borclar', ref: 'TBK m. 583–584', plain: 'Alacaklının asıl borçluyu takip etmeden doğrudan kefile başvurabilmesini sağlayan ağır kefalet türüdür.', tip: 'Azami tutar, tarih ve “müteselsil” ibaresinin el yazısıyla yazılması ve eş rızası zorunludur.' },
  { term: 'Mücbir Sebep', category: 'borclar', ref: 'TBK m. 136', plain: 'Deprem, salgın, savaş gibi tarafların kontrolü dışındaki olağanüstü olaylardır. Kusursuz imkânsızlıkta sorumluluğu ortadan kaldırabilir.', tip: 'Hangi olayların mücbir sebep sayıldığını ve bildirim süresini açıkça yazın.' },
  { term: 'Sözleşmenin Feshi', category: 'borclar', ref: 'TBK m. 125', plain: 'Devam eden bir sözleşmenin ileriye dönük olarak sona erdirilmesidir. Haklı neden ve ön bildirim koşulları sonucu belirler.', tip: 'İhlalin giderilmesi için yazılı ek süre tanınması uyuşmazlığı azaltır.' },

  // KVKK & Bilişim (6)
  { term: 'Aydınlatma Yükümlülüğü', category: 'kvkk', ref: 'KVKK m. 10', plain: 'Veri sorumlusunun hangi veriyi, hangi amaçla işlediğini ve kimlere aktardığını veri sahibine açıkça bildirme zorunluluğudur.', tip: 'Aydınlatma metni açık rıza onay kutusuyla birleştirilemez.' },
  { term: 'Açık Rıza', category: 'kvkk', ref: 'KVKK m. 3', plain: 'Belirli bir konuya ilişkin, bilgilendirmeye dayanan ve özgür iradeyle açıklanan veri işleme onayıdır.', tip: 'Hizmetin zorunlu koşulu haline getirilen rıza hukuken sakatlanabilir.' },
  { term: 'Yurt Dışı Veri Aktarımı', category: 'kvkk', ref: 'KVKK m. 9', plain: 'Kişisel verilerin Türkiye dışındaki sunucu veya şirketlere gönderilmesidir; yeterlilik kararı veya uygun güvenceler gerektirir.', tip: 'Bulut altyapısının hangi ülkede barındırıldığını kontrol edin.' },
  { term: 'Veri Sorumlusu / Veri İşleyen', category: 'kvkk', ref: 'KVKK m. 3', plain: 'Veri işleme amaç ve vasıtalarını belirleyen veri sorumlusu; onun adına veriyi işleyen teknik taraf ise veri işleyendir.', tip: 'Hizmet sözleşmesinde KVKK sorumluluk paylaşımı açıkça yer almalıdır.' },
  { term: 'Ticari Elektronik İleti', category: 'kvkk', ref: '6563 s. ETK', plain: 'Pazarlama ve tanıtım amaçlı SMS, e-posta ve aramalardır. Ön onay gerektirir ve İYS üzerinden kolayca reddedilebilir.', tip: 'Pazarlama onayı ana sözleşmeden ayrı, isteğe bağlı kutucukla alınmalıdır.' },
  { term: 'Veri İmha ve Saklama Süresi', category: 'kvkk', ref: 'KVKK m. 7', plain: 'İşlenme amacı ortadan kalkan kişisel verilerin silinmesi, yok edilmesi veya anonim hale getirilmesi zorunluluğudur.', tip: '“Süresiz saklanır” ifadelerini gerekçeli süreyle sınırlandırın.' },

  // Usul, İcra & Süreler (6)
  { term: 'İhtarname', category: 'usul', ref: 'TTK m. 18 · TBK', plain: 'Bir hakkın kullanılması veya borcun yerine getirilmesi için çoğunlukla noter, KEP veya yazılı kanalla gönderilen resmî uyarıdır.', tip: 'Tebliğ tarihini ve verilen süreyi mutlaka takvime kaydedin.' },
  { term: 'Zamanaşımı', category: 'usul', ref: 'TBK m. 146–147', plain: 'Belirli bir süre geçtikten sonra alacağın dava yoluyla zorla tahsil edilmesini engelleyen süredir. Genel süre 10 yıl, kira gibi bazı alacaklarda 5 yıldır.', tip: 'Kanuni zamanaşımı sürelerinden önceden feragat edilemez.' },
  { term: 'Hak Düşürücü Süre', category: 'usul', ref: 'Özel Kanunlar', plain: 'Geçtiğinde hakkın kendisini ortadan kaldıran kesin süredir; hâkim tarafından kendiliğinden dikkate alınır.', tip: 'Sözleşmedeki çok kısa itiraz sürelerine (ör. 24 saat) özellikle dikkat edin.' },
  { term: 'Delil Sözleşmesi', category: 'usul', ref: 'HMK m. 193', plain: 'Bir uyuşmazlığın hangi delillerle ispatlanacağını belirleyen anlaşmadır. Tek tarafın kayıtlarını “tek kesin delil” sayan şartlar hak kaybı doğurur.', tip: 'İspat hakkını eşit koruyan karşılıklı ifadeler tercih edilmelidir.' },
  { term: 'Yetki Sözleşmesi', category: 'usul', ref: 'HMK m. 17', plain: 'Uyuşmazlık halinde hangi yer mahkemesinin bakacağını belirler; kural olarak yalnızca tacirler veya kamu tüzel kişileri arasında geçerlidir.', tip: 'Tüketici ve işçi aleyhine yetki şartları geçersiz sayılabilir.' },
  { term: 'Zorunlu Arabuluculuk', category: 'usul', ref: '7036 s. İMK · TTK m. 5/A', plain: 'İş, ticari ve belirli kira/tüketici uyuşmazlıklarında dava açmadan önce başvurulması zorunlu olan çözüm yoludur.', tip: 'Arabuluculuk süreci zamanaşımı ve hak düşürücü süreleri geçici olarak durdurur.' }
];
