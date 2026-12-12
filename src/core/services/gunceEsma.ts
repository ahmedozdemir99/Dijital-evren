// Names follow the commonly used list described in the Diyanet İlmihal.
export const esmaSource = 'https://webdosya.diyanet.gov.tr/diyanetanasayfa/userfiles/dinibilgiler/ilmihal_cilt_1.pdf#page=112';
const names = ('Allah|Er-Rahmân|Er-Rahîm|El-Melik|El-Kuddûs|Es-Selâm|El-Mü’min|El-Müheymin|El-Azîz|El-Cebbâr|El-Mütekebbir|El-Hâlık|El-Bâri’|El-Musavvir|El-Gaffâr|El-Kahhâr|El-Vehhâb|Er-Rezzâk|El-Fettâh|El-Alîm|El-Kâbız|El-Bâsıt|El-Hâfıd|Er-Râfi’|El-Muiz|El-Müzil|Es-Semî’|El-Basîr|El-Hakem|El-Adl|El-Latîf|El-Habîr|El-Halîm|El-Azîm|El-Gafûr|Eş-Şekûr|El-Aliyy|El-Kebîr|El-Hafîz|El-Mukît|El-Hasîb|El-Celîl|El-Kerîm|Er-Rakîb|El-Mücîb|El-Vâsi’|El-Hakîm|El-Vedûd|El-Mecîd|El-Bâis|Eş-Şehîd|El-Hakk|El-Vekîl|El-Kaviyy|El-Metîn|El-Veliyy|El-Hamîd|El-Muhsî|El-Mübdi’|El-Muîd|El-Muhyî|El-Mümît|El-Hayy|El-Kayyûm|El-Vâcid|El-Mâcid|El-Vâhid|Es-Samed|El-Kâdir|El-Muktedir|El-Mukaddim|El-Muahhir|El-Evvel|El-Âhir|Ez-Zâhir|El-Bâtın|El-Vâlî|El-Müteâlî|El-Berr|Et-Tevvâb|El-Müntekim|El-Afüvv|Er-Raûf|Mâlikü’l-Mülk|Zü’l-Celâli ve’l-İkrâm|El-Muksit|El-Câmi’|El-Ganiyy|El-Muğnî|El-Mâni’|Ed-Dârr|En-Nâfi’|En-Nûr|El-Hâdî|El-Bedî’|El-Bâkî|El-Vâris|Er-Reşîd|Es-Sabûr').split('|');
export function dailyEsma(day:string) {
  const index = Math.floor((Date.parse(day+'T00:00:00Z')-Date.UTC(2026,11,12))/86400000)*2;
  const slot=((index%names.length)+names.length)%names.length;
  return [names[slot],names[(slot+1)%names.length]] as const;
}
