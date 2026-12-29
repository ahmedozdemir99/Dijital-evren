const hisn = (id: number) => `https://www.hisnmuslim.com/audio/ar/${id}.mp3`;
const ayah = (code: string) => `https://everyayah.com/data/Alafasy_128kbps/${code}.mp3`;

export type Dua = {
  title: string;
  arabic: string;
  reading: string;
  meaning: string;
  source: string;
  audio?: { src: string; label: string }[];
};

export const duas: Dua[] = [
  {
    title: 'İstiğfar',
    arabic: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
    reading: 'Estağfirullâhe ve etûbü ileyh.',
    meaning: 'Allah’tan bağışlanma diler ve O’na tövbe ederim.',
    source: '33 defa okunabilir.',
    audio: [{ src: hisn(96), label: 'Ses kaydı' }],
  },
  {
    title: 'Seyyidü’l-İstiğfar',
    arabic: 'اللَّهُمَّ أَنْتَ رَبِّي، لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.',
    reading: 'Allahümme ente Rabbî, lâ ilâhe illâ ente, halaktenî ve ene abdük. Ve ene alâ ahdike ve va’dike mesteta’t. Eûzü bike min şerri mâ sana’t. Ebûü leke bi-ni’metike aleyye ve ebûü bi-zenbî. Fağfir lî, fe innehû lâ yağfiruz-zünûbe illâ ente.',
    meaning: 'Allah’ım! Sen benim Rabbimsin. Senden başka ilah yoktur. Beni Sen yarattın, ben Senin kulunum. Gücüm yettiğince Sana verdiğim söz üzereyim. Yaptıklarımın şerrinden Sana sığınırım. Bana verdiğin nimetleri kabul eder, günahlarımı itiraf ederim. Beni bağışla. Çünkü günahları Senden başka bağışlayacak yoktur.',
    source: 'Buhârî, Deavât, 2',
    audio: [{ src: hisn(79), label: 'Ses kaydı' }],
  },
  {
    title: 'Rabbenâ Âtinâ (Dünya ve Ahiret Duası)',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    reading: 'Rabbenâ âtinâ fid-dünyâ haseneten ve fil-âhireti haseneten ve kınâ azâben-nâr.',
    meaning: 'Rabbimiz! Bize dünyada iyilik, ahirette de iyilik ver ve bizi cehennem azabından koru.',
    source: 'Bakara Sûresi, 2/201',
    audio: [{ src: ayah('002201'), label: 'Ayetin tamamı' }],
  },
  {
    title: 'Hz. Âdem’in (a.s.) Duası',
    arabic: 'رَبَّنَا ظَلَمْنَا أَنْفُسَنَا وَإِنْ لَمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ',
    reading: 'Rabbenâ zalemnâ enfüsenâ ve in lem tağfir lenâ ve terhamnâ lenekûnenne minel-hâsirîn.',
    meaning: 'Rabbimiz! Biz kendimize zulmettik. Eğer bizi bağışlamaz ve bize merhamet etmezsen mutlaka hüsrana uğrayanlardan oluruz.',
    source: 'A’râf Sûresi, 7/23',
    audio: [{ src: ayah('007023'), label: 'Ayetin tamamı' }],
  },
  {
    title: 'İlim Duası',
    arabic: 'رَبِّ زِدْنِي عِلْمًا',
    reading: 'Rabbi zidnî ilmâ.',
    meaning: 'Rabbim! İlmimi artır.',
    source: 'Tâhâ Sûresi, 20/114',
    audio: [{ src: ayah('020114'), label: 'Ayetin tamamı (dua sonundadır)' }],
  },
  {
    title: 'Anne ve Baba İçin Dua',
    arabic: 'رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    reading: 'Rabbiğfir lî ve li-vâlideyye verhamhümâ kemâ rabbeyânî sağîrâ.',
    meaning: 'Rabbim! Beni ve anne babamı bağışla. Onlar beni küçükken yetiştirdikleri gibi Sen de onlara merhamet et.',
    source: 'İki ayetteki ifadelerin birleşimi: Nûh 71/28 ve İsrâ 17/24',
    audio: [
      { src: ayah('071028'), label: 'Nûh 71/28' },
      { src: ayah('017024'), label: 'İsrâ 17/24' },
    ],
  },
  {
    title: 'Kalbin Dinde Sebatı',
    arabic: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
    reading: 'Yâ mukallibel-kulûb, sebbit kalbî alâ dînik.',
    meaning: 'Ey kalpleri hâlden hâle çeviren Allah’ım! Kalbimi dinin üzere sabit kıl.',
    source: 'Tirmizî, Kader, 7',
  },
  {
    title: 'Af ve Afiyet Duası',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ',
    reading: 'Allahümme innî es’elükel-afve vel-âfiyete fid-dünyâ vel-âhireh.',
    meaning: 'Allah’ım! Senden dünyada ve ahirette bağışlanma ve afiyet isterim.',
    source: 'Ebû Dâvûd, Edeb (no. 5074); İbn Mâce, Dua (no. 3871)',
    audio: [{ src: hisn(84), label: 'Duanın uzun rivayeti' }],
  },
  {
    title: 'Hidayet ve Takva Duası',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى',
    reading: 'Allahümme innî es’elükel-hüdâ vet-tükâ vel-afâfe vel-ğınâ.',
    meaning: 'Allah’ım! Senden hidayet, takva, iffet ve gönül zenginliği isterim.',
    source: 'Müslim, Zikir (no. 2721); Tirmizî, Deavât (no. 3489)',
  },
  {
    title: 'İbadette Yardım Duası',
    arabic: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
    reading: 'Allahümme einnî alâ zikrike ve şükrike ve hüsni ibâdetik.',
    meaning: 'Allah’ım! Seni zikretmek, Sana şükretmek ve Sana güzelce ibadet etmek için bana yardım et.',
    source: 'Ebû Dâvûd, Vitr, 26',
    audio: [{ src: hisn(59), label: 'Ses kaydı' }],
  },
  {
    title: 'Kişisel Dua',
    arabic: 'اللَّهُمَّ اغْفِرْ لِي وَارْحَمْنِي وَاهْدِنِي وَعَافِنِي وَارْزُقْنِي، وَأَصْلِحْ قَلْبِي وَعَمَلِي، وَتَقَبَّلْ مِنِّي.',
    reading: 'Allahümmağfir lî verhamnî vehdinî ve âfinî verzuknî, ve aslih kalbî ve amelî, ve tekabbel minnî.',
    meaning: 'Allah’ım! Beni bağışla, bana merhamet et, bana hidayet ver, bana afiyet ve rızık ihsan et. Kalbimi ve amelimi düzelt. Benden kabul buyur.',
    source: 'Derleme dua',
  },
  {
    title: 'Salât-ı Tüncînâ',
    arabic: 'اللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ صَلَاةً تُنْجِينَا بِهَا مِنْ جَمِيعِ الْأَهْوَالِ وَالْآفَاتِ، وَتَقْضِي لَنَا بِهَا جَمِيعَ الْحَاجَاتِ، وَتُطَهِّرُنَا بِهَا مِنْ جَمِيعِ السَّيِّئَاتِ، وَتَرْفَعُنَا بِهَا عِنْدَكَ أَعْلَى الدَّرَجَاتِ، وَتُبَلِّغُنَا بِهَا أَقْصَى الْغَايَاتِ مِنْ جَمِيعِ الْخَيْرَاتِ فِي الْحَيَاةِ وَبَعْدَ الْمَمَاتِ.',
    reading: 'Allahümme salli alâ seyyidinâ Muhammedin salâten tüncînâ bihâ min cemî’il-ehvâli vel-âfât. Ve takdî lenâ bihâ cemî’al-hâcât. Ve tutahhirunâ bihâ min cemî’is-seyyiât. Ve terfeunâ bihâ indeke a’led-derecât. Ve tübelliğunâ bihâ aksal-ğâyâti min cemî’il-hayrâti fil-hayâti ve ba’del-memât.',
    meaning: 'Allah’ım! Efendimiz Muhammed’e öyle bir salât eyle ki onun hürmetine bizi bütün korkulardan ve belalardan kurtar; bütün ihtiyaçlarımızı gider; bizi bütün günahlardan arındır; katında derecelerimizi yükselt; hayatımızda ve ölümümüzden sonra bütün hayırlara ulaştır.',
    source: 'Geleneksel salavat',
  },
  {
    title: 'Nimet, Afiyet ve Hüsn-i Hâtime Duası',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ تَمَامَ النِّعْمَةِ، وَدَوَامَ الْعَافِيَةِ، وَحُسْنَ الْخَاتِمَةِ، وَرِزْقًا وَاسِعًا، وَعِلْمًا نَافِعًا، وَأَوْلَادًا صَالِحِينَ، وَقَلْبًا خَاشِعًا، وَلِسَانًا ذَاكِرًا، رِضَاءً لِلَّهِ تَعَالَى.',
    reading: 'Allahümme innî es’elüke temâmen-ni’meti, ve devâmel-âfiyeti, ve hüsnel-hâtimeti, ve rizkan vâsiâ, ve ilmen nâfiâ, ve evlâden sâlihîn, ve kalben hâşiâ, ve lisânen zâkirâ, rızâen lillâhi teâlâ.',
    meaning: 'Allah’ım! Senden nimetin tamamını, afiyetin devamını, güzel bir son, geniş bir rızık, faydalı bir ilim, salih evlatlar, huşû sahibi bir kalp ve Seni zikreden bir dil istiyorum. Allah Teâlâ’nın rızası için.',
    source: 'Derleme dua',
  },
];
