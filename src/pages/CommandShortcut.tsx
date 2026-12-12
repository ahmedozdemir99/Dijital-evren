import { Link } from 'react-router-dom';
import { ListChecks, ArrowRight } from 'lucide-react';
import { localDateIso } from '../core/services/integrationService';
export const key = 'evren.ajanda.v1';
import { stats, activeTasks } from '../core/services/tally';
import {useTek} from '../core/services/tekamulLink';
import {counted} from '../core/services/tekamul';
export function CommandShortcut() {
  const tek = useTek();
  const t = stats([
    ...activeTasks<{ id: string; done: boolean }>(
      JSON.parse(localStorage.getItem(key) || '{}')[localDateIso()]?.items || [],
    ),...counted(tek[localDateIso()])
  ]);
  return (
    <Link
      to="/komuta"
      className="flex items-center gap-3 rounded-2xl px-4 py-3 bg-[#203345] text-white hover:bg-[#294359]"
    >
      <ListChecks color="#ebc98c" />
      <strong className="text-sm">Komuta Merkezi</strong>
      <span className="ml-auto text-xs text-[#f3d79e]">
        {t.n ? 'Bugün · ' + t.d + '/' + t.n + ' · %' + t.p : 'Günü planla'}
      </span>
      <ArrowRight size={17} />
    </Link>
  );
}
