/* ==========================================================================
   Nexora — Etkileşimli İstemci Tarafı Mantığı
   Tüm metin analizleri gizlilik gereği yalnızca tarayıcıda çalışır.
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Örnek Hukuki Senaryolar
     ------------------------------------------------------------------------ */
  const SCENARIOS = {
    kira: {
      badge: 'Simülasyon · TBK m. 342 · m. 344',
      leftLabel: 'Orijinal Sözleşme Maddesi',
      leftMeta: 'Kira Kontratı · Md. 7',
      sourceNote: 'Konut kira sözleşmelerinde sık karşılaşılan artış ve depozito maddesi',
      refPill: 'TBK m. 342 · m. 344',
      sourceText:
        '“Kiracı, sözleşmenin yenilendiği her yıl için kira bedelinin %45 oranında veya TÜFE oranından hangisi yüksekse o oranda artırılacağını kabul eder. Ayrıca 4 aylık kira bedeli tutarındaki güvence bedeli kiralananın tahliyesinde ev sahibinin takdirine bağlı olarak iade edilir.”',
      summary:
        'Bu maddedeki sabit yüksek artış oranı ve 4 aylık depozito şartı, kanundaki kiracı koruyucu sınırları aşıyor.',
      analysis: [
        {
          title: 'Yıllık Kira Artış Sınırı',
          risk: 'high',
          riskLabel: 'Yüksek Risk',
          text: '“Hangisi yüksekse” ifadesi yasal üst sınırı aşabilir. Konut ve çatılı işyeri kiralarında artış kural olarak bir önceki kira yılının TÜFE 12 aylık ortalamasını geçemez.'
        },
        {
          title: 'Güvence Bedeli (Depozito) Tutarı',
          risk: 'mid',
          riskLabel: 'Dikkat',
          text: 'Depozito en fazla 3 aylık kira bedeli kadar istenebilir ve kiraya verenin takdirine bırakılmadan vadeli bir mevduat hesabında saklanması gerekir.'
        },
        {
          title: 'İade Koşulları',
          risk: 'safe',
          riskLabel: 'Açıklık Gerekir',
          text: 'Teslim sırasında tutulan tutanak yoksa hasar tartışması çıkabilir; depozitonun hangi sürede ve ne şekilde iade edileceği açıkça yazılmalıdır.'
        }
      ],
      roadmap: [
        {
          title: 'Artış cümlesini güncelleyin',
          risk: 'safe',
          riskLabel: 'Adım 1',
          text: 'İmzadan önce “en fazla TÜFE on iki aylık ortalaması oranında” şeklinde düzenleme talep edin.'
        },
        {
          title: 'Depozitoyu 3 ayla sınırlayın',
          risk: 'mid',
          riskLabel: 'Adım 2',
          text: 'Tutarı en çok 3 aylık kiraya indirin ve ödemeyi banka üzerinden açıklama yazarak gerçekleştirin.'
        },
        {
          title: 'Giriş tutanağı ve fotoğraf alın',
          risk: 'safe',
          riskLabel: 'Adım 3',
          text: 'Evi teslim alırken sayaç ve demirbaş durumunu fotoğraflayıp iki tarafın imzaladığı kısa bir tutanakta birleştirin.'
        }
      ]
    },
    is: {
      badge: 'Simülasyon · İşK m. 17 · TBK m. 444',
      leftLabel: 'Orijinal Sözleşme Maddesi',
      leftMeta: 'İş Sözleşmesi · Md. 11',
      sourceNote: 'Teklif ve hizmet sözleşmelerinde sık görülen ayrılma ve rekabet hükmü',
      refPill: 'İşK m. 17 · TBK m. 444–445',
      sourceText:
        '“Çalışan, iş akdinin sona ermesini müteakip 3 yıl süreyle Türkiye genelinde benzer faaliyette bulunan herhangi bir işletmede çalışamaz. İşbu yasağa aykırılık halinde çalışan, son brüt maaşının 12 katı tutarında cezai şartı derhal ve defaten ödemeyi taahhüt eder.”',
      summary:
        'Süre, coğrafi kapsam ve cezai şart oldukça geniş yazılmış; bu haliyle tamamen veya kısmen geçersiz sayılabilir.',
      analysis: [
        {
          title: 'Süre ve Coğrafi Alan',
          risk: 'high',
          riskLabel: 'Yüksek Risk',
          text: 'Rekabet yasağı kural olarak özel durumlar dışında 2 yılı aşamaz ve çalışanın ekonomik geleceğini haksız yere tehlikeye atacak kadar geniş (örneğin tüm ülke) tutulamaz.'
        },
        {
          title: 'Aşırı Cezai Şart',
          risk: 'high',
          riskLabel: 'Yüksek Risk',
          text: '12 aylık brüt maaş gibi orantısız tutarlar uyuşmazlık halinde hâkim tarafından indirilebilir; ancak imzalamadan önce daraltmak her zaman daha güvenlidir.'
        },
        {
          title: 'İhbar ve Fesih Bağlamı',
          risk: 'mid',
          riskLabel: 'Kontrol Edin',
          text: 'Çalışan işten haklı nedenle ayrılırsa veya işveren haksız fesih yaparsa rekabet yasağı çoğunlukla sona erer.'
        }
      ],
      roadmap: [
        {
          title: 'Coğrafi ve sektörel sınırı daraltın',
          risk: 'safe',
          riskLabel: 'Adım 1',
          text: 'Yasağın yalnızca doğrudan çalıştığınız şehir veya belirli müşteri çevresiyle sınırlı olmasını isteyin.'
        },
        {
          title: 'Süreyi kısaltın',
          risk: 'mid',
          riskLabel: 'Adım 2',
          text: '3 yıllık sürenin en fazla 6–12 aya çekilip çekilemeyeceğini insan kaynaklarıyla müzakere edin.'
        },
        {
          title: 'Cezai şartı ve istisnaları netleştirin',
          risk: 'safe',
          riskLabel: 'Adım 3',
          text: 'Cezai şartın fiili zararla orantılı tutulmasını ve işveren kaynaklı fesihte geçerli olmayacağının açıkça yazılmasını talep edin.'
        }
      ]
    },
    tuketici: {
      badge: 'Simülasyon · TKHK m. 48 · m. 52',
      leftLabel: 'Orijinal Kullanım Şartı',
      leftMeta: 'Abonelik Sözleşmesi · Md. 4',
      sourceNote: 'Dijital servis ve üyelik sözleşmelerinde otomatik yenileme örneği',
      refPill: 'TKHK m. 48 · m. 52',
      sourceText:
        '“Yıllık üyelik, süre bitiminden en az 30 gün önce noter kanalıyla iptal bildirimi yapılmadıkça bir sonraki dönem için güncel liste fiyatı üzerinden otomatik olarak yenilenir ve tahsil edilen yıllık bedel için hiçbir koşulda cayma veya iade talep edilemez.”',
      summary:
        'Otomatik yenilemede önceden yazılı bilgilendirme, kolay iptal kanalı ve mesafeli sözleşmede cayma haklarınız korunur.',
      analysis: [
        {
          title: 'Noter Şartı ile İptal Zorluğu',
          risk: 'high',
          riskLabel: 'Yüksek Risk',
          text: 'Tüketiciye sunulan aboneliklerde iptal işlemi, üyeliği başlatmak kadar kolay olmalıdır; sırf noter şartı koymak tüketici aleyhine haksız şart sayılabilir.'
        },
        {
          title: 'Otomatik Yenileme ve Fiyat Değişikliği',
          risk: 'mid',
          riskLabel: 'Dikkat',
          text: 'Belirli süreli aboneliklerde süre sonunda açık onay veya yönetmelikte öngörülen bilgilendirme olmadan güncel fiyattan çekim yapılması itiraza açıktır.'
        },
        {
          title: 'Cayma Hakkı İfadesi',
          risk: 'safe',
          riskLabel: 'İstisnalara Bakın',
          text: 'Mesafeli satışlarda kural olarak 14 günlük cayma hakkı vardır; yalnızca anında ifa edilen dijital içerik gibi kanunda sayılan özel istisnalar hariçtir.'
        }
      ],
      roadmap: [
        {
          title: 'Yenileme tarihini takvime ekleyin',
          risk: 'safe',
          riskLabel: 'Adım 1',
          text: 'Otomatik ödeme tarihinden en az 7–10 gün önce hatırlatıcı kurun ve e-posta/hesap ekran görüntüsü saklayın.'
        },
        {
          title: 'Yazılı iptal başvurusu yapın',
          risk: 'mid',
          riskLabel: 'Adım 2',
          text: 'Uygulama içi iptal, kayıtlı e-posta veya müşteri destek hattı üzerinden tarih-saat bilgili iptal talebi oluşturun.'
        },
        {
          title: 'İade olmazsa başvuru kanalı',
          risk: 'safe',
          riskLabel: 'Adım 3',
          text: 'İzinsiz çekim durumunda bankanızla harcama itirazını görüşün veya Tüketici Hakem Heyeti’ne başvurun.'
        }
      ]
    }
  };

  /* ------------------------------------------------------------------------
     2. Özel Metin Analizi İçin Sadeleştirilmiş Hukuki Kavram Sözlüğü
     ------------------------------------------------------------------------ */
  const LEGAL_GLOSSARY = [
    {
      keywords: ['cezai şart', 'ceza koşulu'],
      title: 'Cezai Şart',
      risk: 'high',
      riskLabel: 'Yüksek Dikkat',
      ref: 'TBK m. 179–182',
      text: 'Taraflardan biri sözleşmeye uymadığında önceden belirlenen bir tutarı ödemeyi kabul etmiş olur. Aşırı yüksek tutarlar hâkim tarafından indirilebilir.'
    },
    {
      keywords: ['cayma hakkı', 'cayma'],
      title: 'Cayma Hakkı',
      risk: 'safe',
      riskLabel: 'Tüketici Hakkı',
      ref: 'TKHK m. 48',
      text: 'Mesafeli ve işyeri dışında yapılan sözleşmelerde kural olarak 14 gün içinde gerekçe göstermeden sözleşmeden dönme imkânıdır.'
    },
    {
      keywords: ['depozito', 'güvence bedeli'],
      title: 'Depozito (Güvence Bedeli)',
      risk: 'mid',
      riskLabel: 'Sınırlı Hak',
      ref: 'TBK m. 342',
      text: 'Konut ve çatılı işyeri kiralarında depozito en fazla 3 aylık kira bedeli olabilir ve vadeli hesapta saklanması gerekir.'
    },
    {
      keywords: ['otomatik yenileme', 'kendiliğinden yenilen'],
      title: 'Otomatik Yenileme',
      risk: 'mid',
      riskLabel: 'Dikkat',
      ref: 'TKHK m. 52',
      text: 'İptal edilmezse sözleşmenin uzayacağı anlamına gelir. İptal süresini ve fiyat artış bildirim koşulunu mutlaka kontrol edin.'
    },
    {
      keywords: ['fesih', 'feshi', 'feshed'],
      title: 'Fesih',
      risk: 'mid',
      riskLabel: 'Kritik İşlem',
      ref: 'TBK / İşK',
      text: 'Devam eden bir sözleşmeyi ileriye dönük olarak sona erdirmektir. Haklı neden, yazılı bildirim ve süre kuralları sonuca doğrudan etki eder.'
    },
    {
      keywords: ['ihbar', 'bildirim süresi'],
      title: 'İhbar (Bildirim) Süresi',
      risk: 'safe',
      riskLabel: 'Süre Kuralı',
      ref: 'İşK m. 17',
      text: 'Sözleşmeyi bitirmeden önce karşı tarafa tanınması gereken önceden haber verme süresidir; çalışma süresine göre 2 ile 8 hafta arasında değişir.'
    },
    {
      keywords: ['ihtarname', 'ihtar'],
      title: 'İhtarname',
      risk: 'high',
      riskLabel: 'Resmi Uyarı',
      ref: 'TBK / İİK',
      text: 'Bir borcun ödenmesi veya yükümlülüğün yerine getirilmesi için genellikle noter aracılığıyla gönderilen resmi yazılı uyarıdır. İçindeki sürelere dikkat edin.'
    },
    {
      keywords: ['temerrüt', 'temerrüde'],
      title: 'Temerrüt (Gecikme)',
      risk: 'high',
      riskLabel: 'Yüksek Risk',
      ref: 'TBK m. 117',
      text: 'Vadesi gelen bir ödemenin veya borcun zamanında yerine getirilmemesidir. Gecikme faizi ve sözleşme feshi gibi sonuçlar doğurabilir.'
    },
    {
      keywords: ['tahliye', 'tahliyesi'],
      title: 'Tahliye',
      risk: 'high',
      riskLabel: 'Kritik Konu',
      ref: 'TBK m. 347–356',
      text: 'Kiracının kiralanan yeri boşaltması anlamına gelir. Geçerli bir tahliye taahhüdünün yazılı olması ve belirli şekil şartlarını taşıması gerekir.'
    },
    {
      keywords: ['rekabet yasağı'],
      title: 'Rekabet Yasağı',
      risk: 'high',
      riskLabel: 'Yüksek Dikkat',
      ref: 'TBK m. 444–445',
      text: 'İşten ayrıldıktan sonra belirli bir süre aynı alanda rakip firmada çalışmayı kısıtlar. Süre, yer ve iş konusu bakımından makul olmalıdır.'
    },
    {
      keywords: ['mücbir sebep'],
      title: 'Mücbir Sebep',
      risk: 'safe',
      riskLabel: 'Koruma Maddesi',
      ref: 'TBK Genel İlkeler',
      text: 'Deprem, salgın veya savaş gibi öngörülemeyen ve engellenemeyen olaylarda tarafların gecikme ya da ihlalden sorumlu tutulmasını önleyebilir.'
    },
    {
      keywords: ['kvkk', 'açık rıza', 'kişisel veri'],
      title: 'KVKK & Açık Rıza',
      risk: 'mid',
      riskLabel: 'Veri Gizliliği',
      ref: '6698 s. KVKK',
      text: 'Kişisel verilerinizin hangi amaçla işlendiği ve kimlerle paylaşıldığı açıkça bildirilmelidir. Açık rıza belirli bir konuya ilişkin ve özgür iradeyle verilmelidir.'
    },
    {
      keywords: ['kefil', 'kefalet'],
      title: 'Kefalet',
      risk: 'high',
      riskLabel: 'Yüksek Risk',
      ref: 'TBK m. 583',
      text: 'Asıl borçlu ödemezse borcu üstlenme sorumluluğudur. Geçerliliği için sorumlu olunan azami tutar ve tarihin kefilin el yazısıyla yazılması gerekir.'
    },
    {
      keywords: ['zamanaşımı'],
      title: 'Zamanaşımı',
      risk: 'mid',
      riskLabel: 'Süre Sınırı',
      ref: 'TBK m. 146–147',
      text: 'Bir alacağın veya hakkın yasal yoldan talep edilebileceği sürenin dolmasıdır. Genel süre çoğu borçta 10 yıl, kira gibi bazı alacaklarda 5 yıldır.'
    },
    {
      keywords: ['muacceliyet', 'muaccel'],
      title: 'Muacceliyet',
      risk: 'high',
      riskLabel: 'Yüksek Dikkat',
      ref: 'TBK Genel Hükümler',
      text: 'Örn. tek bir taksit geciktiğinde gelecekteki tüm borçların bir anda ödenebilir hale gelmesidir. Ödeme planlarında özellikle kontrol edilmelidir.'
    }
  ];

  const CUSTOM_SAMPLES = {
    'kira-custom':
      'Sözleşmenin süresinden önce feshi halinde 3 aylık kira bedeli tutarında cezai şart uygulanır ve depozito iadesi temerrüt veya tahliye gecikmesinde kesilir.',
    'kvkk-custom':
      'Kullanıcı, KVKK kapsamındaki kişisel veri işleme ve üçüncü taraflarla paylaşım şartlarına açık rıza verdiğini kabul eder; bildirim süresi 15 gündür.',
    'cayma-custom':
      'Üyelik iptal edilmedikçe otomatik yenileme ile uzar; ancak noter ihtarname şartı aranmaksızın 14 gün içinde cayma hakkı kullanılabilir.'
  };

  /* ------------------------------------------------------------------------
     3. Yardımcı Fonksiyonlar
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2600);
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ------------------------------------------------------------------------
     4. Üst Menü, Kaydırma Gölgesi ve Mobil Çekmece
     ------------------------------------------------------------------------ */
  const headerEl = document.getElementById('site-header');
  const menuToggle = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');

  function updateHeaderState() {
    if (!headerEl) return;
    headerEl.classList.toggle('is-scrolled', window.scrollY > 12);
  }

  window.addEventListener('scroll', updateHeaderState, { passive: true });
  updateHeaderState();

  function setMobileMenu(open) {
    if (!menuToggle || !mobileNav) return;
    mobileNav.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
  }

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mobileNav.classList.contains('is-open');
      setMobileMenu(!isOpen);
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMobileMenu(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mobileNav.classList.contains('is-open')) {
        setMobileMenu(false);
        menuToggle.focus();
      }
    });
  }

  // Aktif bölüm bağlantısını takip et
  const navLinks = Array.from(document.querySelectorAll('.nav-desktop .nav-link'));
  const observedSections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window && observedSections.length > 0) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const targetId = `#${entry.target.id}`;
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.getAttribute('href') === targetId);
            });
          }
        });
      },
      { rootMargin: '-30% 0px -58% 0px', threshold: 0 }
    );

    observedSections.forEach((section) => sectionObserver.observe(section));
  }

  /* ------------------------------------------------------------------------
     5. Canlı Önizleme / Etkileşimli Sadeleştirici
     ------------------------------------------------------------------------ */
  const demoTabs = Array.from(document.querySelectorAll('.demo-tab'));
  const modeButtons = Array.from(document.querySelectorAll('.demo-mode-btn'));
  const modeSwitchEl = document.getElementById('demo-mode-switch');
  const sourceBadgeEl = document.getElementById('demo-source-badge');
  const leftLabelEl = document.getElementById('demo-left-label');
  const leftMetaEl = document.getElementById('demo-left-meta');
  const sourceNoteEl = document.getElementById('demo-source-note');
  const presetViewEl = document.getElementById('demo-preset-view');
  const sourceTextEl = document.getElementById('demo-source-text');
  const customViewEl = document.getElementById('demo-custom-view');
  const customInputEl = document.getElementById('custom-legal-input');
  const customAnalyzeBtn = document.getElementById('custom-analyze-btn');
  const outputSummaryEl = document.getElementById('demo-output-summary');
  const outputListEl = document.getElementById('demo-output-list');
  const refPillEl = document.getElementById('demo-ref-pill');
  const copyBtn = document.getElementById('copy-summary-btn');

  let activeScenario = 'kira';
  let activeMode = 'analysis';
  let currentCopyText = '';

  function renderPoints(items) {
    outputListEl.innerHTML = items
      .map(
        (item) => `
        <li class="demo-point">
          <div class="demo-point-top">
            <span class="demo-point-title">${escapeHtml(item.title)}</span>
            <span class="risk-tag risk-tag--${item.risk}">${escapeHtml(item.riskLabel)}</span>
          </div>
          <p class="demo-point-text">${escapeHtml(item.text)}</p>
        </li>`
      )
      .join('');
  }

  function renderPresetScenario() {
    const data = SCENARIOS[activeScenario];
    if (!data) return;

    presetViewEl.hidden = false;
    customViewEl.hidden = true;
    customAnalyzeBtn.hidden = true;
    modeSwitchEl.hidden = false;

    sourceBadgeEl.textContent = data.badge;
    leftLabelEl.textContent = data.leftLabel;
    leftMetaEl.textContent = data.leftMeta;
    sourceNoteEl.textContent = data.sourceNote;
    sourceTextEl.textContent = data.sourceText;
    refPillEl.textContent = data.refPill;

    const listItems = activeMode === 'analysis' ? data.analysis : data.roadmap;
    outputSummaryEl.textContent = data.summary;
    renderPoints(listItems);

    currentCopyText = [
      `Nexora Sade Özeti (${data.leftMeta})`,
      data.summary,
      '',
      ...listItems.map((item, idx) => `${idx + 1}. ${item.title}: ${item.text}`),
      '',
      `İlgili Mevzuat: ${data.refPill}`
    ].join('\n');
  }

  function analyzeCustomText() {
    const raw = (customInputEl.value || '').trim();
    const normalized = raw.toLocaleLowerCase('tr-TR');

    if (!raw) {
      outputSummaryEl.textContent =
        'İncelemek için sol alana kısa bir sözleşme cümlesi yazın veya hazır örneklerden birini seçin.';
      outputListEl.innerHTML = `
        <li class="demo-empty-hint">
          Tanınabilen örnek terimler: <strong>cezai şart, cayma hakkı, depozito, otomatik yenileme,
          fesih, ihbar, ihtarname, temerrüt, tahliye, rekabet yasağı, mücbir sebep, KVKK, kefil, zamanaşımı</strong>.
        </li>`;
      refPillEl.textContent = 'Terim Sözlüğü Hazır';
      currentCopyText = '';
      return;
    }

    const matches = LEGAL_GLOSSARY.filter((entry) =>
      entry.keywords.some((kw) => normalized.includes(kw))
    );

    if (matches.length === 0) {
      outputSummaryEl.textContent =
        'Bu demo sürümünde sözlüğümüzdeki belirli anahtar terimlerden doğrudan eşleşme bulunamadı.';
      outputListEl.innerHTML = `
        <li class="demo-empty-hint">
          Bu önizleme tarayıcı içinde kural tabanlı çalışır. Şu kelimelerden birini içeren bir cümle
          deneyebilirsiniz: <strong>cezai şart, depozito, fesih, cayma hakkı, ihtarname, KVKK, rekabet yasağı</strong>.
        </li>`;
      refPillEl.textContent = 'Doğrudan Eşleşme Yok';
      currentCopyText = '';
      return;
    }

    const refs = Array.from(new Set(matches.map((m) => m.ref))).join(' · ');
    outputSummaryEl.textContent = `Metninizde dikkat edilmesi gereken ${matches.length} hukuki kavram tespit edildi.`;
    renderPoints(matches);
    refPillEl.textContent = refs;

    currentCopyText = [
      'Nexora Terim Özeti (Demo Simülasyonu)',
      outputSummaryEl.textContent,
      '',
      ...matches.map((m, idx) => `${idx + 1}. ${m.title} (${m.ref}): ${m.text}`)
    ].join('\n');
  }

  function renderCustomMode() {
    presetViewEl.hidden = true;
    customViewEl.hidden = false;
    customAnalyzeBtn.hidden = false;
    modeSwitchEl.hidden = true;

    sourceBadgeEl.textContent = 'Tarayıcı İçi Terim Çözümleyici';
    leftLabelEl.textContent = 'İncelenecek Kısa Metin';
    leftMetaEl.textContent = 'Kural Tabanlı Demo';
    sourceNoteEl.textContent = 'Metniniz sunucuya gönderilmez; yalnızca bu tarayıcıda incelenir.';

    analyzeCustomText();
  }

  function updateDemo() {
    if (activeScenario === 'custom') {
      renderCustomMode();
    } else {
      renderPresetScenario();
    }
  }

  demoTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeScenario = tab.dataset.scenario;
      demoTabs.forEach((t) => {
        const selected = t === tab;
        t.classList.toggle('is-active', selected);
        t.setAttribute('aria-selected', String(selected));
      });
      updateDemo();
    });
  });

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeMode = btn.dataset.mode;
      modeButtons.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle('is-active', isActive);
        b.setAttribute('aria-pressed', String(isActive));
      });
      updateDemo();
    });
  });

  if (customAnalyzeBtn && customInputEl) {
    customAnalyzeBtn.addEventListener('click', analyzeCustomText);
    customInputEl.addEventListener('input', () => {
      if (activeScenario === 'custom') {
        analyzeCustomText();
      }
    });
  }

  document.querySelectorAll('.sample-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const sampleText = CUSTOM_SAMPLES[chip.dataset.sample];
      if (sampleText && customInputEl) {
        customInputEl.value = sampleText;
        analyzeCustomText();
      }
    });
  });

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      if (!currentCopyText) {
        showToast('Kopyalanacak bir özet henüz oluşmadı.');
        return;
      }

      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(currentCopyText);
        } else {
          const temp = document.createElement('textarea');
          temp.value = currentCopyText;
          temp.setAttribute('readonly', '');
          temp.style.position = 'absolute';
          temp.style.left = '-9999px';
          document.body.appendChild(temp);
          temp.select();
          document.execCommand('copy');
          document.body.removeChild(temp);
        }
        showToast('Sade özet panoya kopyalandı.');
      } catch {
        showToast('Kopyalama sırasında bir sorun oluştu.');
      }
    });
  }

  // İlk senaryoyu yükle
  updateDemo();

  /* ------------------------------------------------------------------------
     6. Sıkça Sorulan Sorular Akordiyonu
     ------------------------------------------------------------------------ */
  const faqTriggers = Array.from(document.querySelectorAll('.faq-trigger'));

  faqTriggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const panelId = trigger.getAttribute('aria-controls');
      const panel = document.getElementById(panelId);
      if (!panel) return;

      const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
      trigger.setAttribute('aria-expanded', String(!isExpanded));
      panel.classList.toggle('is-open', !isExpanded);
    });
  });

  /* ------------------------------------------------------------------------
     7. Erken Erişim Formu Doğrulama (İstemci Tarafı Demo)
     ------------------------------------------------------------------------ */
  const waitlistForm = document.getElementById('waitlist-form');
  const waitlistEmail = document.getElementById('waitlist-email');
  const waitlistFeedback = document.getElementById('waitlist-feedback');

  if (waitlistForm && waitlistEmail && waitlistFeedback) {
    waitlistForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const email = waitlistEmail.value.trim();
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

      if (!emailPattern.test(email)) {
        waitlistFeedback.textContent = 'Lütfen geçerli bir e-posta adresi girin.';
        waitlistFeedback.className = 'waitlist-feedback is-error';
        waitlistEmail.focus();
        return;
      }

      waitlistFeedback.textContent = `Teşekkürler. ${email} adresi demo önizlemesinde doğrulandı.`;
      waitlistFeedback.className = 'waitlist-feedback is-success';
      waitlistForm.reset();
      showToast('Doğrulama tamamlandı.');
    });
  }

  /* ------------------------------------------------------------------------
     8. Yumuşak Görünüm Geçişleri (Scroll Reveal)
     ------------------------------------------------------------------------ */
  const revealItems = document.querySelectorAll('.reveal');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    revealItems.forEach((el) => revealObserver.observe(el));
  }
})();
