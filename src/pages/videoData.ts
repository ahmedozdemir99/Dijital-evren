export type Section = { title: string; videos: [id: string, title: string, start?: number][] };

/** Each video appears in one place only. */
export const TABS: { name: string; sections: Section[] }[] = [
  { name: 'Siyer Dersleri', sections: [
    { title: 'Mekke: baştan sona sırayla', videos: [
      ['E8RJN-oxa_E', '1 · Neden, nasıl, niçin siyer?'],
      ['gbh0TjYiT4w', '2 · Peygamberlik öncesi dünya ve Mekke'],
      ['UKxjntyZ_CM', '3 · Doğumu ve çocukluğu'],
      ['tt4r1gyaxEM', '4 · Gençliği ve Hz. Hatice ile evliliği'],
      ['W2jrmy3ZV3I', '5 · Hira ve ilk vahiy'],
      ['5ybbhKLk2mw', '6 · Vahyin ilk günleri ve nübüvvet evi'],
      ['KTk9OGg7GYc', '7 · Özel davet yılları ve Dârü’l-Erkam'],
      ['8wxFRH-2KCY', '8 · Açık davet ve tepkiler'],
      ['N7tpbsDw--U', '9 · Muhasara günleri'],
      ['4-l_nENACkc', '10 · Hüzünlü ayrılıklar ve Tâif'],
      ['2WATR2jBIrw', '11 · İsrâ ve Mi’rac'],
      ['bw_qKVfQ1-Q', '12 · Mina çadırlarından yükselen seda'],
    ] },
    { title: 'Hicret ve Medine', videos: [
      ['jf25l9u4DtI', '13 · Ufukta Yesrib: hicret stratejisi'],
      ['PUXfmKtV-nc', '14 · Yesrib nurlanıyor'],
      ['A3KGr2WxP6M', '15 · Yesrib Medine oluyor'],
      ['eXIN49P51lQ', '16 · Bedir gecesi'],
      ['PFz_5MAAs2M', '17 · Hz. Âişe’nin gelişi ve Medine’nin ilkleri'],
      ['qGEoOjBymhw', '18 · Uhud: mağlubiyetin zaferi'],
      ['9VB-l61XUOc', '19 · Hamrâülesed: yeniden şahlanış'],
      ['U18NnO5vNRc', '20 · Mustalik Oğulları Gazvesi'],
      ['zerDKQPz0nU', '21 · Hendek Gazvesi'],
      ['kZHmsd0t2qI', '22 · Hudeybiye Barışı'],
      ['G5mApYV5qus', '23 · Hayber'],
      ['QI0Q_fyqJuY', '24 · Mûte Destanı'],
    ] },
    { title: 'Fetih ve veda', videos: [
      ['WrS_kj5Au9w', '25 · Mekke’nin fethi'],
      ['vBDUkr3hEMY', '26 · Huneyn mektebi'],
      ['6H3ps2eF8bs', '27 · Heyetler yılı'],
      ['u69vZiOsY2k', '28 · Zorluk seferi Tebük'],
      ['RVGpf7rYm-k', '29 · Veda Haccı'],
      ['6kjArkYcwAk', '30 · Resûlullah’ın vefatı'],
    ] },
  ] },
  { name: 'Her Yönüyle', sections: [
    { title: 'Hayatı', videos: [
      ['8jhcbvOYPjc', 'Hz. Muhammed’in Hayatı – Sesli kitap (Diyanet Dijital)'],
      ['ra58iBLJjgA', 'Bir Peygamberin Mirası – Diyanet TV'],
      ['nrzkDMT4BBI', 'Âlemlere Rahmet – çocuklar için (Diyanet Dijital)'],
      ['0hb3s7vWaJI', 'Peygamberimizin Hayatı – İrfan Yücel (Diyanet Dijital)'],
      ['95NwFE2wfrU', 'Peygamberimizin hayatı ve yüksek ahlâkı – Diyanet Dijital'],
    ] },
    { title: 'Ahlâkı', videos: [
      ['sY85nk6etAI', 'Güzel ahlâkından örnekler – Osman Nuri Topbaş'],
      ['krpxHSvFm0s', 'Hz. Peygamber’in Ahlâkı – Muhammed Emin Yıldırım'],
      ['95NwFE2wfrU', 'Doğruluk, merhamet ve tevazu – Diyanet Dijital', 4131],
      ['8jhcbvOYPjc', 'Örnek kişiliği ve güzel ahlâkı – Diyanet Dijital', 18286],
    ] },
    { title: 'Merhameti', videos: [
      ['fCCcCsHNhek', 'Hz. Peygamber’in Merhameti'],
      ['9TUECXvPBxQ', 'Hayvanlara şefkat ve merhameti'],
      ['95NwFE2wfrU', 'Peygamberimizin merhameti – Diyanet Dijital', 4457],
      ['8jhcbvOYPjc', 'İnsan ilişkilerinde merhamet – Diyanet Dijital', 12047],
    ] },
    { title: 'Eş, baba ve dede olarak', videos: [
      ['OB9tSsC2u0s', 'Peygamberimizin Aile Hayatı – Prof. Dr. Huriye Martı'],
      ['vE4lwIU2ndw', 'Peygamberimiz ve Aile – Sesli kitap'],
      ['zPDX2mXHOB4', 'Telefonun değil, eşinin yüzüne bak – Diyanet'],
      ['95NwFE2wfrU', 'Peygamberimizin aile hayatı – Diyanet Dijital', 7176],
      ['8jhcbvOYPjc', 'Aile hayatı – Diyanet Dijital', 18286],
    ] },
    { title: 'Çocuklar ve gençlerle', videos: [
      ['_57P2SNbRPQ', 'Peygamberimiz nasıl bir dedeydi? – Doç. Dr. Fatih Kurt'],
      ['Ubqcxam4a_I', 'Peygamberimiz ve Gençlik – Diyanet'],
      ['JYLrg4NKa9w', 'Gençlerle iletişimi – Diyanet TV'],
      ['95NwFE2wfrU', 'Peygamberimizin çocuk sevgisi – Diyanet Dijital', 7204],
    ] },
    { title: 'Kulluğu ve duası', videos: [
      ['5g0siHbcO6U', 'Onun tavsiye ettiği şekilde dua'],
      ['NW3mr8LZifE', 'Peygamberimizin dilinden 40 dua'],
      ['8jhcbvOYPjc', 'İbadet hayatı – Diyanet Dijital', 20627],
      ['95NwFE2wfrU', 'Peygamberimizin ibadeti – Diyanet Dijital', 6638],
    ] },
    { title: 'Öğretmenliği', videos: [
      ['3EnJtrHMhnE', 'Bir Eğitimci Olarak Hz. Peygamber – M. Emin Yıldırım'],
      ['x3KzCjz4Z2s', 'Eğitim ve öğretim yöntemleri'],
      ['8jhcbvOYPjc', 'İnsan ilişkileri ve eğitim anlayışı – Diyanet Dijital', 19247],
    ] },
    { title: 'Liderliği ve adaleti', videos: [
      ['ncGAh5gMxFs', 'Bir Devlet Başkanı Olarak Hz. Peygamber'],
      ['_WRh-Czbu9k', 'Hz. Peygamber ve Adalet – M. Emin Yıldırım'],
      ['544JRJbcoJA', 'Hz. Peygamber örnekliğinde adalet'],
      ['95NwFE2wfrU', 'Peygamberimizin adaleti – Diyanet Dijital', 5837],
      ['8jhcbvOYPjc', 'Örnek bir lider olarak Peygamberimiz – Diyanet Dijital', 21026],
    ] },
    { title: 'Ticareti ve güvenilirliği', videos: [
      ['T3UeuQwV180', 'Peygamberimiz ve ortağı'],
      ['D_i9IXWKsxA', 'Peygamberimiz ve alacaklı adam'],
      ['COH2q8yWg7E', 'Haksızlığa karşı çıkması'],
      ['0hb3s7vWaJI', 'Ticaret hayatı ve güvenilirliği – Diyanet Dijital', 2396],
    ] },
    { title: 'Sabrı ve affediciliği', videos: [
      ['lM4lO5GLBcE', 'Tâif: taşlandığı yerde sabrı'],
      ['cGnG8hZgx4A', 'Peygamberimizin affedici oluşu'],
      ['95NwFE2wfrU', 'Hoşgörü ve bağışlayıcılık – Diyanet Dijital', 5577],
    ] },
  ] },
  { name: 'Siyer', sections: [
    { title: 'Doğumu ve gençliği', videos: [
      ['StIPGbK9F5Y', 'Hayatı: doğumu ve çocukluğu'],
      ['0hb3s7vWaJI', 'Çocukluk ve gençlik yılları – Diyanet Dijital', 1420],
    ] },
    { title: 'Vahiy ve Mekke dönemi', videos: [
      ['UUe6VnOdnjc', 'İlk vahiy ve ilk çağrı'],
      ['8jhcbvOYPjc', 'İlk vahiy ve peygamberlik görevi – Diyanet Dijital', 3791],
      ['0hb3s7vWaJI', 'Mekke dönemi ve ilk Müslümanlar – Diyanet Dijital', 2866],
    ] },
    { title: 'Hicret ve Medine', videos: [
      ['VA33ddl_OVY', 'Hicret: Mekke’den ayrılış ve dönüş'],
      ['BxJRpdZYmWk', 'Bedir, Uhud, Hendek, Hayber, Tebük'],
      ['WZc3bidw56A', 'Peygamberimizin İzinde 1 – Diyanet TV'],
      ['0hb3s7vWaJI', 'Medine’de yeni toplum – Diyanet Dijital', 8421],
      ['8jhcbvOYPjc', 'Medine dönemi ve kardeşlik – Diyanet Dijital', 8118],
    ] },
    { title: 'Fetih ve veda', videos: [
      ['XwgHUGWXpeQ', 'Peygamberimizin İzinde: Mekke’nin Fethi'],
      ['QEu7Af49XeM', 'Diyanet TV: Mekke’nin Fethi'],
      ['sk9rwyDVinE', 'Veda Hutbesi'],
      ['-bBXPP5aPzw', 'Diyanet TV: Veda Haccı'],
      ['Hqt1fwMwQdY', 'Diyanet TV: Peygamberimizin Vefatı'],
      ['0hb3s7vWaJI', 'Veda Haccı ve Veda Hutbesi – Diyanet Dijital', 22020],
      ['8jhcbvOYPjc', 'Vefatı ve Veda Hutbesi – Diyanet Dijital', 16959],
    ] },
  ] },
  { name: 'Şemâil', sections: [
    { title: 'Görünüşü ve hâlleri', videos: [
      ['PuRpWPSAUQ8', 'Hilye-i Şerif'],
      ['Xw0xmZzrpdk', 'Uyku âdâbı – Resul Ortaç'],
      ['95NwFE2wfrU', 'Peygamberimizin güzel hâlleri ve özellikleri – Diyanet Dijital', 7330],
    ] },
  ] },
  { name: '40 Hadis', sections: [
    { title: 'Nevevî’nin Kırk Hadisi', videos: [
      ['PQRHwwVjP4Y', '40 Hadis – Türkçe sesli kitap'],
      ['TuGLz8nv_uQ', 'Kırk Hadis 1. Bölüm'],
      ['7kFsgcXWDTM', '40 Hadis – Arapça ve Türkçe'],
      ['95NwFE2wfrU', 'Peygamberimizin hadislerle öğrettiği ahlâk – Diyanet Dijital', 4131],
    ] },
  ] },
  { name: 'Soyu', sections: [
    { title: 'Kureyş, Hâşimîler ve nesebi', videos: [
      ['G6tRQ-BiwUA', 'Peygamberimizin Dedeleri – Diyanet TV'],
      ['yuT9M0aPtGs', 'Hz. Muhammed’in Soyu (Nesebi) – Siyer-i Nebi, Diyanet Dijital', 601],
      ['yuT9M0aPtGs', 'Abdülmuttalib ve Zemzem’in ortaya çıkarılması – Siyer-i Nebi', 259],
      ['yuT9M0aPtGs', 'Abdullah ve Âmine validemiz – Siyer-i Nebi', 511],
    ] },
    { title: 'Aile kökleri ve peygamberler silsilesi', videos: [
      ['yuT9M0aPtGs', 'Hz. İbrahim’den gelen soy bağına dair anlatım – Siyer-i Nebi', 601],
      ['G6tRQ-BiwUA', 'Dedeleri ve Kureyş içindeki yeri – Diyanet TV'],
    ] },
  ] },
  { name: 'Sahabe', sections: [
    { title: 'Hulefâ-yi Râşidîn', videos: [
      ['0l0dE8Xzs5k', 'Hz. Ebû Bekir es-Sıddîk (r.a.) – Sahabe Hatıraları', 11],
      ['0l0dE8Xzs5k', 'Hz. Ömer (r.a.) – Sahabe Hatıraları', 424],
      ['0l0dE8Xzs5k', 'Hz. Osman (r.a.) – Sahabe Hatıraları', 802],
      ['0l0dE8Xzs5k', 'Hz. Ali (r.a.) – Sahabe Hatıraları', 1127],
    ] },
    { title: 'Aile efradı ve hanım sahabiler', videos: [
      ['0l0dE8Xzs5k', 'Hz. Hatice (r.a.)', 1532],
      ['0l0dE8Xzs5k', 'Hz. Fâtıma (r.a.)', 2231],
      ['0l0dE8Xzs5k', 'Hz. Âişe (r.a.)', 2543],
      ['0l0dE8Xzs5k', 'Ümmü Seleme (r.a.)', 2971],
      ['0l0dE8Xzs5k', 'Ümmü Eymen ve Ümmü Süleym (r.a.)', 7068],
    ] },
    { title: 'Öne çıkan sahabiler', videos: [
      ['0l0dE8Xzs5k', 'Cafer b. Ebû Tâlib (r.a.)', 3962],
      ['0l0dE8Xzs5k', 'Bilâl-i Habeşî (r.a.)', 4276],
      ['0l0dE8Xzs5k', 'Mus‘ab b. Umeyr (r.a.)', 4683],
      ['0l0dE8Xzs5k', 'Zeyd b. Hârise (r.a.)', 5043],
      ['0l0dE8Xzs5k', 'Ebû Zer el-Gıfârî (r.a.)', 5614],
      ['0l0dE8Xzs5k', 'Abdurrahman b. Avf (r.a.)', 5993],
      ['0l0dE8Xzs5k', 'Abdullah b. Mes‘ûd (r.a.)', 7068],
      ['0l0dE8Xzs5k', 'Enes b. Mâlik (r.a.)', 8969],
      ['0l0dE8Xzs5k', 'Muâz b. Cebel (r.a.)', 10152],
      ['0l0dE8Xzs5k', 'Ebû Hüreyre (r.a.)', 11709],
      ['0l0dE8Xzs5k', 'Abdullah b. Abbâs (r.a.)', 12885],
    ] },
  ] },
  { name: 'Büyük Âlimler', sections: [
    { title: 'Fıkıh imamları', videos: [
      ['0H2d-296k3w', 'İmam-ı Âzam Ebû Hanîfe (1/2) – Diyanet Dijital'],
      
      ['x4vVIfBwiUc', 'İmam Mâlik (1/2) – Diyanet Dijital'],
      
    ] },
    { title: 'Hadis imamları', videos: [
      ['pJn0Lj5TKZU', 'İmam Buhârî (1/2) – Diyanet Dijital'],
      ['30VHkwFSWo4', 'İmam Buhârî (2/2) – Diyanet Dijital'],
    ] },
  ] },
  { name: 'Sünnetler', sections: [
    { title: 'Günlük sünnetler', videos: [
      ['CE1jE7-Hrz4', 'Peygamberimizin 100 sünneti'],
      ['uTYsflr3YLQ', 'Yeme içme ve sofra âdâbı'],
      ['UbIeTg9belg', 'Uyku âdâbı – çocuklar için'],
      ['95NwFE2wfrU', 'Temizlik, misafirperverlik ve günlük sünnetler – Diyanet Dijital', 6595],
    ] },
  ] },
];
