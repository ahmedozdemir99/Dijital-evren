import { independentApplicationHref as path } from '../../integrations/shared/liveApplications';
import type { Task } from './commandBackup';

export const commandGames = [
  ['Satranç', '?satranc=oyna'], ['Mangala', '?oyun=mangala'], ['Türk Daması', '?oyun=dama'],
  ['Dokuz Taş', '?oyun=dokuz-tas'], ['Nim', '?oyun=nim'], ['Reversi', '?oyun=reversi'],
  ['Üç Taş', '?oyun=uc-tas'], ['Nokta ve Kutu', '?oyun=nokta-kutu'], ['Döner Sıra', '?oyun=orbit'],
  ['Yol Yarışı', '?oyun=path'], ['Sudoku', '?oyun=sudoku'], ['Kendoku', '?oyun=kendoku'],
  ['Apartman', '?oyun=apartman'], ['Resfebe', '?oyun=rebus'],
] as const;
export const commandPoem = path('siir-deryasi') + '#gunun-siiri';
export const commandMemory = path('mihrap-ve-minber') + '?ders=ezber';
export const commandMemoryTitle = 'Mihrap ve Minber’de kaldığın ezbere devam et';
export const commandPoemTitle = 'Şiir Deryası’nda günün şiirini oku';
export function commandTaskLink(task: Task): Task {
  // The daily vird is only a check mark; lists saved earlier still carry its link.
  if ((task.id === 'vird' || task.id === 'ready-zikir') && task.url) return { ...task, url: '' };
  // Keep completed and personal entries, but don't open the retired app.
  if (/^https?:\/\/(?:[a-z0-9-]+\.)?tek-mul-yolunda\.pages\.dev(?=[/?#]|$)/i.test(task.url) ||
      /^\/(?:modul|uygulamalar|entegrasyonlar)\/tekamul-yolunda(?=[/?#]|$)/.test(task.url))
    return { ...task, url: '' };
  if (task.id === 'game' && task.url === path('zeka-pro-ligi')) {
    const game = commandGames.find(([name]) => task.title.startsWith(name + ' ·'));
    if (game) return { ...task, url: path('oyun-kulubu') + game[1] };
  }
  if (task.id === 'memory' && task.url.startsWith(path('namaz-yolculugum') + '#sure-'))
    return { ...task, title: / suresini oku ve ezberden tekrarla$/.test(task.title) ? commandMemoryTitle : task.title, url: commandMemory };
  if (task.id === 'poem' && task.url === path('siir-deryasi'))
    return { ...task, title: commandPoemTitle, url: commandPoem };
  return task;
}
