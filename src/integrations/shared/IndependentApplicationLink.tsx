import { openTek } from '../../core/services/tekamulLink';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { independentApplicationHref, independentSourceUrl, preconnectApplication } from './liveApplications';

export function IndependentApplicationLink({ appId, className, children, href, color }: {
  appId: string;
  className?: string;
  children: ReactNode;
  href?: string;
  color?: string;
}) {
  const warm = () => preconnectApplication(href ?? independentSourceUrl(appId) ?? '');
  if (appId === 'yazili-asistani' && !href) {
    return <Link className={className} data-menu-color={color} to="/uygulamalar/yazili-asistani" onPointerDown={warm} onPointerEnter={warm}>{children}</Link>;
  }
  return <a className={className} data-menu-color={color} href={href ?? independentApplicationHref(appId)}
    onClick={appId === 'tekamul-yolunda-v4' ? (e) => {
      if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && openTek()) e.preventDefault();
    } : undefined}
    onPointerDown={warm} onPointerEnter={warm} target="_blank" rel="noopener noreferrer">{children}</a>;
}
