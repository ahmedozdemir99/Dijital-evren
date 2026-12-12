import type { Task } from './commandBackup';
import { independentApplicationHref as path } from '../../integrations/shared/liveApplications';

const templates = [
  ['ready-reading', 'dijital-kutuphanem', 'Kitap okuma', 'Okuduğun kitaba devam et', '?tab=today'],
  ['ready-hatim', 'tekamul-yolunda-v4', 'Hatim', 'Hatimden planladığın sayfaları oku', '#progress'],
  ['ready-zikir', 'tekamul-yolunda-v4', 'Zikir', 'Günün Esmâ ve salavat hedefini tamamla', '#zikir'],
  ['ready-prayer', 'tekamul-yolunda-v4', 'Namaz', 'Bugünkü namaz takibini güncelle', '#checklist'],
] as const;

export function readyCommandTasks(daily: Task[], items: Task[], enabled: (appId: string) => boolean): Task[] {
  const used = new Set(items.map(task => task.id));
  return [
    ...daily,
    ...templates.filter(([, appId]) => enabled(appId)).map(([id, appId, label, title, suffix]) => ({
      id, label, title, url: path(appId) + suffix, done: false,
    })),
  ].filter(task => {
    if (used.has(task.id)) return false;
    used.add(task.id);
    return true;
  });
}
