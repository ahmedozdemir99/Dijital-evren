export const TEK_ORIGIN = 'https://tekamul-yolunda.vercel.app';
export const TEK_EVENT = 'evren-tekamul';
export const TEK_KEY = 'evren.tekamul.v1';
type Target = { name: string; count: number; goal: number };
export type Summary = {
  day: string;
  amounts: number[];
  targets: Target[];
  quran: number;
  books: number;
  memory: number[];
  saved: number;
  include: boolean;
  ezber?: { name: string; status: string }[];
};
export type History = Record<string, Summary>;
const valid = (n: unknown): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1e9;
const numbers = (a: unknown, n: number): a is number[] =>
  Array.isArray(a) && a.length === n && a.every(valid);
export function parseSummary(value: unknown, today: string): Summary | null {
  if (!value || typeof value !== 'object') return null;
  const m = value as Summary;
  if (
    m.day !== today ||
    !numbers(m.amounts, 14) ||
    !numbers(m.memory, 3) ||
    !valid(m.quran) ||
    !valid(m.books) ||
    !Array.isArray(m.targets) ||
    m.targets.length > 3
  )
    return null;
  const targets: Target[] = [];
  for (const t of m.targets) {
    if (
      !t ||
      typeof t.name !== 'string' ||
      t.name.length > 90 ||
      !valid(t.goal) ||
      !valid(t.count)
    )
      return null;
    targets.push({ name: t.name, count: t.count, goal: t.goal });
  }
  return {
    day: today,
    amounts: m.amounts.slice(),
    memory: m.memory.slice(),
    books: m.books,
    quran: m.quran,
    targets,
    saved: Date.now(),
    include: false,
    ...(Array.isArray(m.ezber)
      ? { ezber: m.ezber.slice(0, 500)
            .filter(e => e && typeof e.name === 'string' && e.name.length <= 90 && typeof e.status === 'string')
            .map(e => ({ name: e.name, status: e.status })) }
      : {}),
  };
}
export function readTek(): History {
  try {
    return JSON.parse(localStorage.getItem(TEK_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
export function saveTek(item: Summary) {
  const all = readTek();
  all[item.day] = item;
  // The memorisation list is current state, so only the newest day needs a copy.
  const newest = Object.keys(all).filter(day => all[day].ezber).sort().pop();
  for (const day of Object.keys(all)) if (day !== newest && all[day].ezber) delete all[day].ezber;
  localStorage.setItem(TEK_KEY, JSON.stringify(all));
  window.dispatchEvent(new Event(TEK_EVENT));
}
export function goals(s?: Summary) {
  if (!s) return [];
  return [
    ...s.amounts.slice(0, 5).map((n) => ({ done: n > 0 })),
    ...s.targets
      .filter((t) => t.goal > 0)
      .map((t) => ({ done: t.count >= t.goal })),
  ];
}
export function counted(s?: Summary) {
  return s?.include ? goals(s) : [];
}
export function dailyCounts(s: Summary) {
  const friday = new Date(s.day + 'T12:00:00').getDay() === 5;
  const split = s.targets.length === 3;
  const total = s.targets.slice(0, 2).reduce((n, t) => n + t.count, 0);
  return {
    friday,
    vird: s.amounts[11],
    esma: Math.max(s.amounts[12], !split && friday ? 0 : total),
    salavat: Math.max(
      s.amounts[13],
      split ? s.targets[2].count : friday ? total : 0,
    ),
    quran: Math.max(s.amounts[9], s.quran),
  };
}

// Same rotation as Tekâmül Yolunda, until the user's actual selections arrive.
const names = [
  'Er-Rahmân',
  'Er-Rahîm',
  'El-Melik',
  'El-Kuddûs',
  'Es-Selâm',
  "El-Mü'min",
  'El-Müheymin',
  'El-Azîz',
  'El-Cebbâr',
  'El-Mütekebbir',
  'El-Hâlık',
  'El-Bâri',
  'El-Musavvir',
  'El-Gaffâr',
  'El-Kahhâr',
  'El-Vehhâb',
  'Er-Rezzâk',
  'El-Fettâh',
  'El-Alîm',
  'El-Kâbıd',
  'El-Bâsıt',
  'El-Hâfid',
  'Er-Râfi',
  'El-Muizz',
  'El-Müzill',
  'Es-Semî',
  'El-Basîr',
  'El-Hakem',
  'El-Adl',
  'El-Latîf',
  'El-Habîr',
  'El-Halîm',
  'El-Azîm',
  'El-Gafûr',
  'Eş-Şekûr',
  'El-Aliyy',
  'El-Kebîr',
  'El-Hafîz',
  'El-Mukît',
  'El-Hasîb',
  'El-Celîl',
  'El-Kerîm',
  'Er-Rakîb',
  'El-Mucîb',
  'El-Vâsi',
  'El-Hakîm',
  'El-Vedûd',
  'El-Mecîd',
  'El-Bâis',
  'Eş-Şehîd',
  'El-Hakk',
  'El-Vekîl',
  'El-Kaviyy',
  'El-Metîn',
  'El-Veliyy',
  'El-Hamîd',
  'El-Muhsî',
  'El-Mübdi',
  'El-Muîd',
  'El-Muhyî',
  'El-Mümît',
  'El-Hayy',
  'El-Kayyûm',
  'El-Vâcid',
  'El-Mâcid',
  'El-Vâhid',
  'El-Ehad',
  'Es-Samed',
  'El-Kâdir',
  'El-Muktedir',
  'El-Mukaddim',
  'El-Muahhir',
  'El-Evvel',
  'El-Âhir',
  'Ez-Zâhir',
  'El-Bâtın',
  'El-Vâlî',
  'El-Müteâlî',
  'El-Berr',
  'Et-Tevvâb',
  'El-Müntakım',
  'El-Afüvv',
  'Er-Raûf',
  "Mâlikü'l-Mülk",
  "Zü'l-Celâli ve'l-İkrâm",
  'El-Muksit',
  'El-Câmi',
  'El-Ganiyy',
  'El-Muğnî',
  'El-Mâni',
  'Ed-Dârr',
  'En-Nâfi',
  'En-Nûr',
  'El-Hâdî',
  'El-Bedî',
  'El-Bâkî',
  'El-Vâris',
  'Er-Reşîd',
  'Es-Sabûr',
];
const salavats = [
  'Salavât-ı İbrâhimiyye',
  'Kısa Salavât-ı Şerîfe',
  'Salât-ı Tefriciye',
];
export function suggestions(day: string) {
  const n = Math.floor(Date.parse(day) / 86400000);
  const esma = [
    names[(n * 2) % names.length],
    names[(n * 2 + 1) % names.length],
  ];
  // Salavat is a Friday-only practice; weekdays show the two daily Esma cards.
  return new Date(day + 'T12:00:00').getDay() === 5
    ? [...esma, salavats[Math.floor(n / 7) % salavats.length]]
    : esma;
}
