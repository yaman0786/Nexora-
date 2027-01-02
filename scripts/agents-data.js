/* ==========================================================================
   Nexora — 7 Ajanlı Hukuki Denetim Sistemi: Veri, Uzmanlık ve Örnek Belgeler
   1 Canlı Baş Denetçi Ajan + 6 Uzman Hukuk Ajanı
   ========================================================================== */

export const CHIEF_AUDITOR_AGENT = {
  id: 'auditor',
  code: 'A0',
  name: 'Baş Denetçi (Canlı Ajan)',
  shortName: 'Baş Denetçi',
  role: 'Canlı Orkestratör & Nihai Karar Mercii',
  specialty: 'Çapraz Sorgu Hakemi, Çelişki Çözümü ve Nihai Sentez',
  laws: ['Genel Sentez', 'Risk Ağırlıklandırma', 'Etik İlkeler'],
  isLive: true,
  description:
    'Altı uzman ajandan gelen bağımsız raporları ve çapraz sorgu sonuçlarını toplar, çelişkileri çözümler ve belgeye ilişkin nihai karar raporunu oluşturarak kullanıcı sorularını canlı yanıtlar.'
};

export const SPECIALIST_AGENTS = [
  {
    id: 'kira',
    code: 'A1',
    name: 'Kira & Gayrimenkul Ajanı',
    shortName: 'Kira',
    role: 'Kira ve Taşınmaz Hukuku Uzmanı',
    specialty: 'Artış oranı, depozito, tahliye taahhüdü, yan giderler ve teslim tutanağı',
    laws: ['TBK m. 299–378', 'TBK m. 342', 'TBK m. 344'],
    weight: 1.0,
    rules: [
      {
        id: 'kira_artis',
        title: 'Yıllık Kira Artış Oranı',
        keywords: ['artış', 'tüfe', 'kira bedeli', 'üfe', 'hangisi yüksekse', 'yenilendiği', 'artırıl'],
        highTriggers: ['hangisi yüksekse', 'üfe', '%45', '%50', '%60', '%70', 'döviz', 'serbestçe'],
        severity: 'high',
        baseScore: 28,
        ref: 'TBK m. 344',
        explanation:
          'Konut ve çatılı işyeri kiralarında yenileme artış oranı, bir önceki kira yılının TÜFE on iki aylık ortalamasını aşamaz. Sabit yüksek oran veya “hangisi yüksekse” kalıpları yasal sınırı zorlayabilir.',
        recommendation:
          'Artış hükmünü “en fazla bir önceki kira yılının TÜFE on iki aylık ortalaması oranında” şeklinde sınırlandırın.'
      },
      {
        id: 'kira_depozito',
        title: 'Güvence Bedeli (Depozito)',
        keywords: ['depozito', 'güvence bedeli', 'teminat'],
        highTriggers: ['4 ay', '5 ay', '6 ay', 'takdirine', 'iade edilmez', 'irad'],
        severity: 'mid',
        baseScore: 20,
        ref: 'TBK m. 342',
        explanation:
          'Konut ve çatılı işyerlerinde depozito en fazla 3 aylık kira bedeli tutarında olabilir ve ev sahibinin şahsi hesabında değil vadeli mevduat hesabında saklanması gerekir.',
        recommendation:
          'Tutarı en fazla 3 aylık kira ile sınırlayın, banka yoluyla açıklama yazarak ödeyin ve iade şartını teslim tutanağına bağlayın.'
      },
      {
        id: 'kira_tahliye',
        title: 'Tahliye Taahhüdü & Boşaltma Şartları',
        keywords: ['tahliye', 'boşalt', 'taahhüt', 'anahtar teslim'],
        highTriggers: ['tarihsiz', 'boş', 'derhal tahliye', 'aynı gün', 'şartsız'],
        severity: 'high',
        baseScore: 26,
        ref: 'TBK m. 352',
        explanation:
          'Geçerli bir tahliye taahhüdünün kiralananın tesliminden sonraki bir tarihte düzenlenmesi ve yazılı olarak belirli bir tahliye tarihi içermesi gerekir.',
        recommendation:
          'Sözleşmeyle aynı gün veya boş tarihli tahliye taahhüdü imzalamayın; teslim sonrası koşulları ayrı kontrol edin.'
      },
      {
        id: 'kira_gider',
        title: 'Aidat, Demirbaş ve Yan Giderler',
        keywords: ['aidat', 'demirbaş', 'bakım', 'onarım', 'boyalı', 'boya', 'yan gider', 'stopaj'],
        highTriggers: ['tüm onarım', 'ana yapı', 'her türlü tadilat', 'tümüyle kiracı'],
        severity: 'mid',
        baseScore: 14,
        ref: 'TBK m. 301 · m. 317',
        explanation:
          'Olağan kullanım giderleri kiracıya, yapısal ve esaslı onarımlar ise kural olarak kiraya verene aittir. Sınırlar belirsiz bırakıldığında tahliye anında ihtilaf doğar.',
        recommendation:
          'Esaslı bina onarımları ile olağan kullanım bakım giderlerini ayrı maddelerde netleştirin.'
      }
    ]
  },
  {
    id: 'is',
    code: 'A2',
    name: 'İş & SGK Ajanı',
    shortName: 'İş Hukuku',
    role: 'İş ve Sosyal Güvenlik Hukuku Uzmanı',
    specialty: 'İhbar, kıdem, deneme süresi, rekabet yasağı, fazla mesai ve karşılıklılık',
    laws: ['4857 s. İşK', 'İşK m. 17', 'TBK m. 420', 'TBK m. 444–445'],
    weight: 1.0,
    rules: [
      {
        id: 'is_rekabet',
        title: 'Rekabet Yasağı Kapsamı',
        keywords: ['rekabet yasağı', 'benzer faaliyet', 'rakip', 'aynı sektörde'],
        highTriggers: ['türkiye genelinde', '3 yıl', '4 yıl', '5 yıl', 'süresiz', 'dünya çapında'],
        severity: 'high',
        baseScore: 30,
        ref: 'TBK m. 444–445',
        explanation:
          'Rekabet yasağı özel koşullar dışında 2 yılı aşamaz ve yer, zaman, iş konusu bakımından çalışanın ekonomik geleceğini ölçüsüz kısıtlayamaz.',
        recommendation:
          'Yasağın süresini 6–12 ay ile ve doğrudan faaliyet gösterilen il/bölge ile sınırlandırın.'
      },
      {
        id: 'is_ihbar',
        title: 'İhbar Süresi ve İşten Çıkış',
        keywords: ['ihbar', 'bildirim süresi', 'istifa', 'iş akdi', 'iş sözleşmesi', 'deneme süresi'],
        highTriggers: ['3 ay ihbar', '60 gün önceden', 'deneme süresi 4', 'deneme süresi 6'],
        severity: 'mid',
        baseScore: 18,
        ref: 'İşK m. 15 · m. 17',
        explanation:
          'Yasal ihbar süreleri kıdeme göre 2–8 haftadır; bireysel iş sözleşmesinde deneme süresi kural olarak en fazla 2 ay (toplu sözleşmede 4 ay) olabilir.',
        recommendation:
          'İhbar ve deneme sürelerinin 4857 sayılı İş Kanunu sınırları içinde tanımlandığını doğrulayın.'
      },
      {
        id: 'is_mesai',
        title: 'Fazla Çalışma ve Ücret Dahil Şartı',
        keywords: ['fazla mesai', 'fazla çalışma', 'brüt maaş', 'ücret', 'mesai dahil', 'prim', 'ikramiye'],
        highTriggers: ['fazla mesai ücrete dahil', 'sınırsız mesai', 'ek ücret ödenmez'],
        severity: 'mid',
        baseScore: 19,
        ref: 'İşK m. 41',
        explanation:
          'Yıllık 270 saate kadar olan fazla çalışmaların ücrete dahil olduğu yönündeki hükümler yargı kararlarında belirli koşullar altında geçerli sayılabilse de, 270 saati aşan kısım ayrıca ödenmelidir.',
        recommendation:
          'Fazla mesai üst sınırını, izin kullanımını ve brüt/net ücret tanımını açık biçimde yazın.'
      },
      {
        id: 'is_ceza',
        title: 'İşçi Aleyhine Tek Taraflı Cezai Şart',
        keywords: ['çalışan', 'personel', 'işçi', 'cezai şart', 'tazminat'],
        highTriggers: ['12 katı', '24 katı', 'tek taraflı', 'derhal ve defaten'],
        severity: 'high',
        baseScore: 25,
        ref: 'TBK m. 420',
        explanation:
          'Hizmet sözleşmelerinde yalnızca işçi aleyhine konulan cezai şartlar geçersiz sayılır; cezai şartın karşılıklı ve orantılı olması gerekir.',
        recommendation:
          'Tek taraflı cezai şartların kaldırılmasını veya karşılıklılık ve makul üst sınır eklenmesini isteyin.'
      }
    ]
  },
  {
    id: 'tuketici',
    code: 'A3',
    name: 'Tüketici & E-Ticaret Ajanı',
    shortName: 'Tüketici',
    role: 'Tüketici Koruma ve Mesafeli Satış Uzmanı',
    specialty: 'Cayma hakkı, otomatik yenileme, abonelik iptali ve haksız şart denetimi',
    laws: ['6502 s. TKHK', 'TKHK m. 5', 'TKHK m. 48', 'TKHK m. 52'],
    weight: 0.95,
    rules: [
      {
        id: 'tuk_cayma',
        title: 'Cayma Hakkı ve İade Kısıtlaması',
        keywords: ['cayma', 'iade', 'geri ödeme', 'üyelik bedeli', 'abonelik'],
        highTriggers: ['hiçbir koşulda', 'iade talep edilemez', 'cayma hakkı yoktur', 'iptal edilemez'],
        severity: 'high',
        baseScore: 27,
        ref: 'TKHK m. 48',
        explanation:
          'Mesafeli sözleşmelerde tüketici kural olarak 14 gün içinde gerekçe göstermeden cayma hakkına sahiptir. Genel nitelikteki “hiçbir koşulda iade yok” ifadeleri haksız şart riski taşır.',
        recommendation:
          'Yasal istisnalar dışındaki cayma ve iade süreçlerini, başvuru kanalını ve sürelerini açıkça belirtin.'
      },
      {
        id: 'tuk_yenileme',
        title: 'Otomatik Yenileme ve İptal Zorluğu',
        keywords: ['otomatik', 'kendiliğinden yenilen', 'yenileme', 'üyelik', 'noter kanalıyla'],
        highTriggers: ['noter kanalıyla', 'güncel liste fiyatı', '30 gün önce', 'onay alınmaksızın'],
        severity: 'high',
        baseScore: 24,
        ref: 'TKHK m. 52',
        explanation:
          'Abonelik sözleşmelerinde iptal yöntemi, üyeliği başlatmak kadar kolay olmalıdır. Sırf noter şartı dayatılması veya önceden bilgilendirme olmadan yüksek fiyatla yenileme yapılması itiraza açıktır.',
        recommendation:
          'Otomatik yenileme öncesi yazılı hatırlatma şartı ve uygulama içi/e-posta ile kolay iptal hakkı ekleyin.'
      },
      {
        id: 'tuk_haksiz',
        title: 'Tek Taraflı Değişiklik & Haksız Şart',
        keywords: ['tek taraflı değiştir', 'önceden haber vermeksizin', 'sorumlu tutulamaz', 'güncel fiyat'],
        highTriggers: ['haber vermeksizin', 'dilediği zaman değiştir', 'sorumlu değildir'],
        severity: 'mid',
        baseScore: 18,
        ref: 'TKHK m. 5',
        explanation:
          'Tüketiciyle müzakere edilmeden konulan ve taraflar arasındaki dengeyi tüketici aleyhine bozan şartlar haksız şart olarak kesin hükümsüz olabilir.',
        recommendation:
          'Fiyat ve hizmet kapsamı değişikliklerinde makul ön bildirim ve cezasız fesih hakkı tanımlayın.'
      }
    ]
  },
  {
    id: 'borclar',
    code: 'A4',
    name: 'Borçlar & Sözleşmeler Ajanı',
    shortName: 'Borçlar',
    role: 'Genel Sözleşme Riski ve Borçlar Uzmanı',
    specialty: 'Cezai şart, fesih, mücbir sebep, kefalet, temerrüt, muacceliyet ve sorumluluk sınırı',
    laws: ['6098 s. TBK', 'TBK m. 117', 'TBK m. 179–182', 'TBK m. 583'],
    weight: 1.15,
    rules: [
      {
        id: 'borc_ceza',
        title: 'Cezai Şart Dengesi',
        keywords: ['cezai şart', 'ceza koşulu', 'defaten', 'cayma bedeli'],
        highTriggers: ['12 katı', '6 aylık', 'sınırsız', 'tamamı', 'derhal ve defaten'],
        severity: 'high',
        baseScore: 25,
        ref: 'TBK m. 179–182',
        explanation:
          'Cezai şart, sözleşme ihlaline karşı caydırıcı bir tutardır; ancak aşırı yüksek veya tek taraflı olduğunda uyuşmazlık riskini büyütür ve hâkim tarafından indirilebilir.',
        recommendation:
          'Cezai şartı fiili zararla orantılı bir üst sınıra bağlayın ve karşılıklı uygulanmasını sağlayın.'
      },
      {
        id: 'borc_fesih',
        title: 'Fesih ve Sözleşmeden Dönme',
        keywords: ['fesih', 'feshi', 'feshed', 'sona er', 'tek taraflı'],
        highTriggers: ['tazminatsız derhal', 'gerekçesiz fesih', 'cezasız fesih hakkı yoktur'],
        severity: 'mid',
        baseScore: 17,
        ref: 'TBK m. 125 · Genel Hükümler',
        explanation:
          'Sözleşmenin hangi hallerde, hangi bildirim süresiyle ve hangi sonuçlarla sona erdirileceği belirsizse taraflar beklenmedik tazminat talepleriyle karşılaşabilir.',
        recommendation:
          'İhlalin giderilmesi için yazılı süre tanınmasını (ör. 10–15 iş günü) ve karşılıklı fesih dengesini düzenleyin.'
      },
      {
        id: 'borc_temerrut',
        title: 'Temerrüt, Gecikme Faizi ve Muacceliyet',
        keywords: ['temerrüt', 'gecikme faizi', 'muaccel', 'muacceliyet', 'tüm borç', 'vade'],
        highTriggers: ['tüm dönem', 'muacceliyet', 'bileşik faiz', 'aylık %'],
        severity: 'high',
        baseScore: 24,
        ref: 'TBK m. 117 · m. 120',
        explanation:
          'Tek bir ödemenin gecikmesiyle gelecekteki tüm borçların bir anda muaccel hale gelmesi ciddi nakit akışı ve icra riski yaratır.',
        recommendation:
          'Muacceliyet şartını en az ardışık iki temerrüde ve yazılı ihtar sonrası ek ödeme süresine bağlayın.'
      },
      {
        id: 'borc_kefil',
        title: 'Kefalet ve Şahsi Teminat Riski',
        keywords: ['kefil', 'kefalet', 'müteselsil', 'şahsi teminat'],
        highTriggers: ['müteselsil', 'eş rızası', 'sınırsız kefalet'],
        severity: 'high',
        baseScore: 26,
        ref: 'TBK m. 583–584',
        explanation:
          'Kefaletin geçerliliği için azami sorumlu tutar, kefalet tarihi ve müteselsil kefalet ibaresinin kefilin kendi el yazısıyla yazılması ve evliyse eş rızası gerekir.',
        recommendation:
          'Kefalet tutarını ve süresini kesin bir rakamla sınırlayın; şekil şartlarını eksiksiz tamamlayın.'
      },
      {
        id: 'borc_mucbir',
        title: 'Mücbir Sebep ve Sorumluluk Sınırı',
        keywords: ['mücbir sebep', 'sorumluluk sınırı', 'dolaylı zarar', 'tazminat'],
        highTriggers: ['mücbir sebep kabul edilmez', 'sınırsız sorumluluk', 'tüm zararlardan'],
        severity: 'mid',
        baseScore: 15,
        ref: 'TBK m. 112 · m. 136',
        explanation:
          'Öngörülemeyen ve engellenemeyen olaylarda (deprem, salgın, yasal yasaklar) sorumluluğun nasıl paylaştırılacağı açıkça yazılmalıdır.',
        recommendation:
          'Mücbir sebep halinde yükümlülüklerin askıya alınacağı ve belirli süre sonunda cezasız fesih hakkı doğacağı eklenmelidir.'
      }
    ]
  },
  {
    id: 'kvkk',
    code: 'A5',
    name: 'KVKK & Bilişim Ajanı',
    shortName: 'KVKK',
    role: 'Kişisel Verilerin Korunması ve Veri Hukuku Uzmanı',
    specialty: 'Aydınlatma, açık rıza, üçüncü taraf/yurt dışı aktarım ve saklama süreleri',
    laws: ['6698 s. KVKK', 'KVKK m. 5–6', 'KVKK m. 9', 'KVKK m. 10'],
    weight: 0.9,
    rules: [
      {
        id: 'kvkk_riza',
        title: 'Açık Rıza ve Aydınlatma Ayrımı',
        keywords: ['kvkk', 'açık rıza', 'kişisel veri', 'aydınlatma', 'gizlilik'],
        highTriggers: ['peşinen', 'koşul olarak', 'geri alınamaz', 'süresiz rıza'],
        severity: 'high',
        baseScore: 24,
        ref: '6698 s. KVKK m. 3 · m. 10',
        explanation:
          'Açık rıza belirli bir konuya ilişkin, bilgilendirmeye dayanan ve özgür iradeyle verilmelidir. Hizmetin ön koşulu haline getirilen genel rıza cümleleri geçersizlik riski taşır.',
        recommendation:
          'Aydınlatma metni ile açık rıza onayını birbirinden ayırın ve rızanın istenildiği zaman geri alınabileceğini belirtin.'
      },
      {
        id: 'kvkk_aktarim',
        title: 'Üçüncü Taraf ve Yurt Dışı Veri Aktarımı',
        keywords: ['üçüncü taraf', 'üçüncü kişi', 'yurt dışı', 'yurtdışı', 'paylaş', 'aktar', 'bulut'],
        highTriggers: ['tüm iş ortaklarıyla', 'pazarlama amacıyla paylaş', 'yurt dışına aktar'],
        severity: 'high',
        baseScore: 22,
        ref: 'KVKK m. 8 · m. 9',
        explanation:
          'Verilerin hangi alıcı gruplarıyla ve hangi amaçla paylaşıldığı somutlaştırılmalı; yurt dışı aktarımda kanunda öngörülen güvence mekanizmaları yer almalıdır.',
        recommendation:
          'Veri alıcı kategorilerini, saklama süresini ve yurt dışı aktarım güvencelerini açıkça listeleyin.'
      },
      {
        id: 'kvkk_ticari',
        title: 'Ticari Elektronik İleti & Pazarlama',
        keywords: ['pazarlama', 'reklam', 'ticari ileti', 'sms', 'bülten', 'e-posta'],
        highTriggers: ['otomatik kabul', 'reddetme hakkı bulunmaz'],
        severity: 'mid',
        baseScore: 15,
        ref: '6563 s. ETK · KVKK',
        explanation:
          'Ticari pazarlama onayları ana sözleşmeden ayrı alınmalı ve kullanıcıya kolayca reddetme/çıkış imkânı sağlanmalıdır.',
        recommendation:
          'Pazarlama iletişim onayını isteğe bağlı ayrı bir kutucuğa taşıyın.'
      }
    ]
  },
  {
    id: 'usul',
    code: 'A6',
    name: 'Usul, Süre & Uyuşmazlık Ajanı',
    shortName: 'Usul & Süre',
    role: 'Usul Hukuku, Tebligat ve İspat Stratejisi Uzmanı',
    specialty: 'İhtarname, zamanaşımı, yetkili mahkeme, tahkim/arabuluculuk ve delil kuralları',
    laws: ['HMK', 'İİK', 'TBK m. 146–147', '7036 s. İMK'],
    weight: 1.0,
    rules: [
      {
        id: 'usul_ihtar',
        title: 'Tebligat ve İhtarname Şekil Şartları',
        keywords: ['ihtar', 'ihtarname', 'noter', 'tebligat', 'yazılı bildirim', 'kep'],
        highTriggers: ['noter kanalıyla', 'sözlü bildirim', 'delil sayılmaz'],
        severity: 'mid',
        baseScore: 18,
        ref: 'TTK m. 18 · TBK',
        explanation:
          'Bildirimlerin hangi kanaldan (noter, KEP, kayıtlı e-posta) ve kaç gün içinde yapılacağı ispat açısından belirleyicidir. Tek tarafa aşırı ağır bildirim yükü dengesizlik yaratır.',
        recommendation:
          'Karşılıklı yazılı bildirim kanallarını (e-posta + KEP/iadeli taahhütlü mektup) netleştirip adres değişikliği kuralı ekleyin.'
      },
      {
        id: 'usul_yetki',
        title: 'Yetkili Mahkeme, Tahkim ve Delil Şartı',
        keywords: ['mahkeme', 'yetkili', 'tahkim', 'arabulucu', 'icra', 'delil', 'uyuşmazlık'],
        highTriggers: ['tek yetkili', 'kesin delil', 'sadece şirket kayıtları', 'yabancı tahkim'],
        severity: 'high',
        baseScore: 22,
        ref: 'HMK m. 17 · m. 193',
        explanation:
          'Tüketici veya işçi aleyhine yetki şartları geçersiz olabilir. “Yalnızca bir tarafın defter/kayıtları kesin delildir” gibi münhasır delil sözleşmeleri ispat hakkını ciddi ölçüde kısıtlar.',
        recommendation:
          'Tek taraflı münhasır delil hükümlerini kaldırın ve tarafların eşit ispat haklarını koruyun.'
      },
      {
        id: 'usul_sure',
        title: 'Kritik Süreler ve Zamanaşımı',
        keywords: ['gün', 'ay', 'yıl', 'zamanaşımı', 'süre', 'hak düşürücü', 'derhal'],
        highTriggers: ['24 saat', 'derhal', '3 gün içinde', 'feragat'],
        severity: 'mid',
        baseScore: 16,
        ref: 'TBK m. 146–147',
        explanation:
          'Kısa itiraz veya bildirim süreleri hak kaybına yol açabilir. Kanuni zamanaşımı sürelerinden önceden feragat edilmesi kural olarak geçersizdir.',
        recommendation:
          'Metindeki tüm tarih ve gün bazlı yükümlülükleri imza öncesi bir takvime aktararak takip edin.'
      },
      {
        id: 'usul_ispat',
        title: 'Eksik Belge & İmzalı Ek Kontrolü',
        keywords: ['ek', 'tutanak', 'fatura', 'makbuz', 'teslim', 'onay', 'sözleşme'],
        highTriggers: ['sözlü anlaşma', 'ekli değildir', 'elden nakit'],
        severity: 'low',
        baseScore: 10,
        ref: 'HMK m. 200',
        explanation:
          'Ödemelerin banka üzerinden açıklamalı yapılması ve teslim/onay tutanaklarının saklanması uyuşmazlık halinde en güçlü ispat aracıdır.',
        recommendation:
          'Sözleşmede atıf yapılan tüm ekleri, fiyat tablolarını ve teslim tutanaklarını imzadan önce tek dosyada birleştirin.'
      }
    ]
  }
];

export const SAMPLE_DOCUMENTS = {
  kira: {
    id: 'kira',
    title: 'Konut Kira Sözleşmesi (Riskli Taslak)',
    filename: 'konut-kira-sozlesmesi-taslak.txt',
    badge: 'Kira · Borçlar · Usul',
    content: `KONUT KİRA SÖZLEŞMESİ TASLAĞI

Madde 1 — Konu ve Süre:
İşbu sözleşme 12 ay süreli olup kiracı, sözleşmenin imzalandığı gün düzenlenmiş boş tarihli tahliye taahhüdü vermeyi kabul eder.

Madde 4 — Kira Artışı ve Depozito:
Kiracı, sözleşmenin yenilendiği her yıl için kira bedelinin %45 oranında veya TÜFE oranından hangisi yüksekse o oranda artırılacağını kabul eder. Ayrıca 4 aylık kira bedeli tutarındaki güvence bedeli (depozito) elden nakit teslim edilir ve tahliye anında ev sahibinin takdirine bağlı olarak iade edilir.

Madde 6 — Yan Giderler ve Onarım:
Taşınmazdaki tüm onarım, ana yapı tadilatı ve her türlü bakım gideri tamamen kiracıya aittir.

Madde 8 — Temerrüt ve İspat:
Tek bir kira ödemesinin 3 gün gecikmesi halinde yıl sonuna kadarki tüm dönem kira bedelleri muacceliyet kazanır ve ev sahibinin tutacağı kayıtlar uyuşmazlıkta tek kesin delil sayılır.

Madde 9 — Kişisel Veriler:
Kiracının iletişim bilgileri ve kimlik verileri, KVKK kapsamında tüm iş ortaklarıyla pazarlama amacıyla paylaşılmak üzere peşinen açık rıza ile işlenir.`
  },
  is: {
    id: 'is',
    title: 'İş Sözleşmesi & Rekabet Yasağı',
    filename: 'is-sozlesmesi-rekabet-yasagi.txt',
    badge: 'İş Hukuku · Borçlar · KVKK',
    content: `BELİRSİZ SÜRELİ İŞ SÖZLEŞMESİ

Madde 3 — Deneme Süresi ve Çalışma Düzeni:
Taraflar arasında deneme süresi 4 ay olarak belirlenmiştir. Çalışan, ihtiyaç halinde yapılacak tüm fazla mesai çalışmalarının brüt maaş ücretine dahil olduğunu ve ek ücret talep etmeyeceğini kabul eder.

Madde 7 — Rekabet Yasağı ve Cezai Şart:
Çalışan, iş akdinin sona ermesini müteakip 3 yıl süreyle Türkiye genelinde benzer faaliyette bulunan herhangi bir işletmede çalışamaz. İşbu yasağa aykırılık halinde çalışan, son brüt maaşının 12 katı tutarında cezai şartı derhal ve defaten ödemeyi tek taraflı olarak taahhüt eder.

Madde 9 — Bildirim ve Fesih:
Çalışan işten ayrılmak isterse en az 60 gün önceden yazılı bildirim süresi ile istifa etmek zorundadır; işveren ise gerekçesiz ve tazminatsız derhal fesih hakkını saklı tutar.

Madde 11 — Veri İşleme:
Personel kişisel verileri ve konum bilgileri, KVKK aydınlatma metnine ayrıca ihtiyaç duyulmaksızın yurt dışına aktarılabilir ve geri alınamaz açık rıza ile saklanır.

Madde 12 — Uyuşmazlık:
İşbu sözleşmeden doğacak tüm uyuşmazlıklarda yalnızca işveren kayıtları kesin delil sayılır ve yetkili mahkeme sadece işveren merkez mahkemeleridir.`
  },
  abonelik: {
    id: 'abonelik',
    title: 'Dijital Abonelik & KVKK Paketi',
    filename: 'dijital-abonelik-kullanim-sartlari.txt',
    badge: 'Tüketici · KVKK · Borçlar',
    content: `DİJİTAL HİZMET VE ABONELİK SÖZLEŞMESİ

Madde 2 — Otomatik Yenileme ve İptal:
Yıllık üyelik, süre bitiminden en az 30 gün önce noter kanalıyla ihtarname gönderilerek iptal edilmedikçe bir sonraki dönem için onay alınmaksızın güncel liste fiyatı üzerinden otomatik yenileme ile uzar.

Madde 4 — Cayma ve İade Koşulları:
Satın alınan dijital hizmet ve abonelik paketleri için hiçbir koşulda cayma hakkı yoktur ve tahsil edilen üyelik bedeli iade talep edilemez. Şirket hizmet içeriğini ve fiyatını önceden haber vermeksizin dilediği zaman değiştirme hakkını saklı tutar.

Madde 6 — Gecikme ve Sorumluluk:
Ödeme temerrüt halinde aylık %8 gecikme faizi uygulanır. Mücbir sebep halleri ödeme yükümlülüğü bakımından kabul edilmez.

Madde 8 — Kişisel Veriler ve Ticari İleti:
Kullanıcı, sözleşmeyi onaylayarak KVKK kapsamındaki kişisel verilerinin pazarlama amacıyla tüm iş ortaklarıyla paylaşılmasına, reklam amaçlı SMS ve e-posta ticari ileti gönderimine koşul olarak açık rıza vermiş sayılır. Reddetme hakkı bulunmaz.`
  },
  tedarik: {
    id: 'tedarik',
    title: 'Tedarik & Hizmet Sözleşmesi (KOBİ)',
    filename: 'tedarik-hizmet-sozlesmesi.txt',
    badge: 'Borçlar · Usul · Kefalet',
    content: `TİCARİ HİZMET VE TEDARİK SÖZLEŞMESİ

Madde 3 — Teslim ve Fesih:
Hizmet sağlayıcı taahhütlerini geciktirirse alıcı herhangi bir ek süre tanımadan tazminatsız derhal fesih yapabilir. Hizmet sağlayıcı ise hiçbir gerekçeyle sözleşmeden dönemez.

Madde 5 — Cezai Şart ve Temerrüt:
Fatura vadesinin aşılması durumunda gecikme faizi uygulanır ve tek bir taksitin gecikmesinde kalan tüm borç tutarı muacceliyet kazanır. Sözleşmeye aykırılıkta 6 aylık hizmet bedeli tutarında cezai şart uygulanır.

Madde 7 — Kefalet:
Şirket yetkilisi, doğacak tüm borçlardan tutar ve süre sınırı olmaksızın sınırsız müteselsil kefil olarak şahsi teminat verir.

Madde 9 — Mücbir Sebep ve Yetki:
Deprem veya yasal kısıtlamalar dahil olmak üzere mücbir sebep kabul edilmez; tarafların zarar sorumluluğu sınırsız sorumluluk esasına tabidir. Uyuşmazlıklarda tek yetkili merci alıcının belirleyeceği yabancı tahkim merkezidir ve 24 saat içinde yazılı itiraz edilmeyen faturalar kesinleşir.`
  }
};
