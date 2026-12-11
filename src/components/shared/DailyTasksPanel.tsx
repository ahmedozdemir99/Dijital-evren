import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Target } from 'lucide-react';
import { DAILY_TASK_KEY, dailyClubGame, dailyStep, dailyTaskGroups, dailyTasks, istanbulDay, readDailyChecks } from '../../core/services/dailyTasks';
import { independentApplicationHref } from '../../integrations/shared/liveApplications';
import { IndependentApplicationLink } from '../../integrations/shared/IndependentApplicationLink';

function readChecks(day: string) {
  try { return readDailyChecks(localStorage.getItem(DAILY_TASK_KEY), day); }
  catch { return []; }
}

export function DailyTasksPanel() {
  const [day, setDay] = useState(istanbulDay);
  const [checks, setChecks] = useState(() => readChecks(day));
  const [persistent, setPersistent] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const featured = ['siir-deryasi', 'dijital-kutuphanem', 'sohbet-arsivi', 'oyun-kulubu'];

  useEffect(() => {
    function updateDay() {
      const today = istanbulDay();
      if (today !== day) {
        setDay(today);
        setChecks(readChecks(today));
      }
    }
    function sync(event: StorageEvent) {
      if (event.key === DAILY_TASK_KEY || event.key === null) setChecks(readChecks(istanbulDay()));
      updateDay();
    }
    const interval = window.setInterval(updateDay, 15_000);
    window.addEventListener('focus', updateDay);
    document.addEventListener('visibilitychange', updateDay);
    window.addEventListener('storage', sync);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', updateDay);
      document.removeEventListener('visibilitychange', updateDay);
      window.removeEventListener('storage', sync);
    };
  }, [day]);

  function toggle(appId: string) {
    const today = istanbulDay();
    const current = persistent ? readChecks(today) : today === day ? checks : [];
    const next = current.includes(appId) ? current.filter((id) => id !== appId) : [...current, appId];
    setDay(today);
    setChecks(next);
    try {
      localStorage.setItem(DAILY_TASK_KEY, JSON.stringify({ day: today, checks: next }));
      setPersistent(true);
    } catch { setPersistent(false); }
  }

  const visible = expanded ? dailyTasks : featured.flatMap((id) => dailyTasks.filter((task) => task.appId === id));

  return (
    <section id="gunun-gorevleri" aria-labelledby="daily-tasks-title" className="scroll-mt-24 space-y-4 rounded-3xl border border-current/10 bg-white p-4 dark:bg-[#1C2633] sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="daily-tasks-title" className="flex items-center gap-2 text-xl font-semibold sm:text-2xl">
            <Target aria-hidden="true" className="size-5 shrink-0 text-[#84632E] dark:text-[#D6B782]" /> Günün Görevleri
          </h2>
          <p className="mt-1 text-sm text-[#546070] dark:text-[#A9B4C1]">Bugün içinden gelen bir görevi seç. Bitirince burada işaretle.</p>
        </div>
        <p aria-live="polite" className="rounded-full bg-[#F4EBDD] px-3 py-1 text-xs font-semibold text-[#5A421D] dark:bg-[#403421] dark:text-[#F3DDB5]">{checks.length} / {dailyTasks.length} tamamlandı</p>
      </header>
      {!persistent && <p role="status" className="text-sm">Bu tarayıcı kaydetmeye izin vermedi. İşaretler yalnız bu ekran açıkken kalır.</p>}
      <div id="daily-task-list" className="space-y-4">
        {(expanded ? dailyTaskGroups : [null]).map((group) => (
          <div key={group ?? 'featured'}>
            {group && <h3 className="mb-2 text-sm font-semibold">{group}</h3>}
            <ul className="grid gap-2 sm:grid-cols-2">
              {visible.filter((task) => !group || task.group === group).map((task) => {
                const done = checks.includes(task.appId);
                const game = task.appId === 'oyun-kulubu' ? dailyClubGame(day) : undefined;
                const suffix = game?.search ?? task.section;
                return (
                  <li key={task.appId} className="flex min-w-0 items-start gap-2 rounded-2xl border border-current/10 p-3 sm:p-4">
                    <button type="button" onClick={() => toggle(task.appId)} aria-pressed={done} aria-label={task.title + ' tamamlandı'}
                      className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-current/20 focus-visible:outline-2">
                      <span aria-hidden="true" className={done ? 'grid size-6 place-items-center rounded-md bg-[#236148] text-white' : 'block size-5 rounded-md border-2 border-current/40'}>
                        {done && <Check className="size-4" />}
                      </span>
                    </button>
                    <div className="min-w-0 flex-1">
                      <IndependentApplicationLink appId={task.appId} href={suffix ? independentApplicationHref(task.appId) + suffix : undefined} className="inline-flex max-w-full items-start gap-1 rounded-sm text-sm font-semibold hover:underline focus-visible:outline-2 sm:text-base">
                        <span>{task.title}{game && `: ${game.name}`}</span><ArrowUpRight aria-hidden="true" className="mt-0.5 size-4 shrink-0" /><span className="sr-only"> ({task.appName}, yeni sekme)</span>
                      </IndependentApplicationLink>
                      <p className="mt-1 text-xs leading-relaxed text-[#546070] dark:text-[#A9B4C1] sm:text-sm">{dailyStep(task, day)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <button aria-expanded={expanded} aria-controls="daily-task-list" type="button" onClick={() => setExpanded(!expanded)}
        className="min-h-11 cursor-pointer rounded-xl px-3 text-sm font-semibold underline decoration-current/30 underline-offset-4 hover:decoration-current focus-visible:outline-2">
        {expanded ? 'Daha az göster' : 'Tüm görevleri göster'}
      </button>
      <p className="text-xs text-[#546070] dark:text-[#A9B4C1]">İşaretler bu tarayıcıda kalır. Görevler Türkiye saatiyle her gün yenilenir.</p>
    </section>
  );
}
