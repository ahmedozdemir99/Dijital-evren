import {openTek} from '../../core/services/tekamulLink';
import type { ReactNode } from 'react';
import { independentApplicationHref } from './liveApplications';

export function IndependentApplicationLink({ appId, className, children, href, color }: {
  appId: string;
  className?: string;
  children: ReactNode;
  href?: string;
  color?: string;
}) {
  return <a className={className} data-menu-color={color} href={href ?? independentApplicationHref(appId)}
    onClick={appId==='tekamul-yolunda-v4' ? e=>{
      if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&openTek())e.preventDefault();
    }:undefined}
    target="_blank"  rel="noopener noreferrer">{children}</a>;
}
