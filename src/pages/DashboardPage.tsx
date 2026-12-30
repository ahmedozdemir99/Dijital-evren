import { CommandShortcut } from './CommandShortcut';
import { Link } from 'react-router-dom';
import { Bot, ArrowRight, BookHeart } from 'lucide-react';
import { useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { EXISTING_APPS_LIST } from '../core/registry/modules';
import { IndependentApplicationLink } from '../integrations/shared/IndependentApplicationLink';
import { useAppStore } from '../store/useAppStore';
import { ApplicationLauncher } from './IntegrationsPage';

export function DashboardPage() {
  const externalApps = useAppStore((state) => state.externalApps);
  const { hash } = useLocation();
  const summaries = EXISTING_APPS_LIST.flatMap(({ appId, name }) => {
    const app = externalApps.find((entry) => entry.appId === appId);
    const progress = app?.sourceProgress;
    return !app?.disabled && progress?.metrics?.length ? [{ appId, name, ...progress }] : [];
  });

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [hash]);

  return (
    <div className="space-y-10">
      <CommandShortcut />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-stretch">
      <Link to="/komutan-logar" className="group flex min-h-32 h-full items-center gap-4 rounded-2xl border border-[#D6B782]/30 bg-gradient-to-r from-[#172B3B] to-[#254657] p-4 text-white shadow-sm transition hover:border-[#D6B782]/70 hover:shadow-md sm:p-5">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-[#E9C98E]/30 bg-[#E9C98E]/10 text-[#E9C98E]"><Bot className="size-7" aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className="mt-1 block font-serif text-xl font-semibold sm:text-2xl">Komutan Logar</span>
          <span className="mt-1 block text-xs text-slate-200 sm:text-sm">Sor, araştır, planla ve üret.</span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-[#E9C98E] transition group-hover:translate-x-1" aria-hidden="true" />
      </Link>
      <Link to="/peygamberimizi-tani" className="group flex min-h-32 h-full items-center gap-4 rounded-2xl border border-[#B99A62]/30 bg-[#F0E8D8] p-4 text-[#253446] shadow-sm transition hover:border-[#B99A62]/70 dark:bg-[#202B35] dark:text-[#F1F3F5] sm:p-5">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-[#B99A62]/40 bg-[#B99A62]/10 text-[#94713B]"><BookHeart className="size-7" aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-xl font-semibold sm:text-2xl">Peygamberimizi Tanı ve Sünnetiyle Yaşa</span>
          <span className="mt-1 block text-xs opacity-75 sm:text-sm">Siyer, şemail, ahlâk, hadis ve günlük sünnet uygulamaları.</span>
        </span>
        <ArrowRight className="size-5 shrink-0 opacity-70 transition group-hover:translate-x-1" aria-hidden="true" />
      </Link>
      </div>
      <ApplicationLauncher />
      {summaries.length > 0 && (
        <section aria-labelledby="progress-title" className="space-y-3 border-t border-current/10 pt-6">
          <div>
            <h2 id="progress-title" className="text-2xl font-semibold sm:text-3xl">İlerleme</h2>
            <p className="mt-1 text-sm text-[#546070] dark:text-[#9BA7B6]">Bağımsız uygulamalardan aktarılan son ilerleme.</p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-current/10 bg-white dark:bg-[#1C2633]">
            {summaries.map(({ appId, name, metrics, recent }) => (
              <details key={appId} name="application-progress" className="group border-b border-current/10 last:border-0">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 hover:bg-black/5 focus-visible:outline-2 focus-visible:-outline-offset-2 dark:hover:bg-white/5 sm:px-5 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold sm:text-base">{name}</span>
                    <span className="mt-0.5 block text-xs text-[#546070] dark:text-[#9BA7B6]">
                      {metrics.map(({ label, value }) => `${value} ${label.toLocaleLowerCase('tr-TR')}`).join(' · ')}
                    </span>
                  </span>
                  <ChevronDown aria-hidden="true" className="size-5 shrink-0 group-open:rotate-180" />
                </summary>
                <div className="space-y-4 px-4 pb-4 sm:px-5">
                  {recent?.filter(({ entries }) => entries.length > 0).map(({ label, entries }) => (
                    <div key={label}>
                      <h3 className="text-base font-semibold">{label}</h3>
                      <ul className="mt-1 divide-y divide-current/10">
                        {entries.map(({ id, title, detail }) => (
                          <li key={id} className="break-words px-2 py-2 text-sm">
                            <span className="line-clamp-2 font-medium">{title}</span>
                            {detail && <span className="block text-xs text-[#546070] dark:text-[#9BA7B6]">{detail}</span>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  <IndependentApplicationLink appId={appId} className="inline-flex min-h-10 items-center text-sm font-semibold underline underline-offset-4">
                    Uygulamayı aç
                  </IndependentApplicationLink>
                </div>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
