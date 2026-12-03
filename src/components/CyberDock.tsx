import {useEffect, useState} from 'react';
import {useT} from '../i18n';
import {storageKeys} from '../api/storage';
import {Link} from '../ui/ui';
import {warmPage} from '../shell/registry';
import type {NavGroup} from '../shell/view';

export type CyberDockProps = Readonly<{
  groups: readonly NavGroup[];
  busy?: boolean;
}>;

const key = storageKeys.hubPages;

function readLast(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

// Floating Bottom Holographic Cyber-Dock: always visible on desktop and mobile, carrying all 7 primary modules.
export function CyberDock({groups, busy}: CyberDockProps) {
  const t = useT();
  const [last, setLast] = useState(readLast);
  const open = groups.flatMap(group => group.items.filter(item => item.current).map(item => [group.id, item.path] as const))[0];
  if (open && last[open[0]] !== open[1]) setLast({...last, [open[0]]: open[1]});

  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(last));
    } catch {
      /* Storage can be unavailable; the dock keeps its in-memory history for this session. */
    }
  }, [last]);

  return (
    <footer className="gm-dock-wrap">
      <nav className="cyber-dock-blade" aria-label={t('shell.hubs')} aria-busy={busy || undefined}>
        {groups.map(group => {
          const remembered = group.items.find(item => item.path === last[group.id] && !item.unavailable);
          const target = remembered ?? group.items.find(item => !item.unavailable) ?? group.items[0];
          if (!target) return null;
          const active = open?.[0] === group.id;
          const unavailable = group.items.every(item => item.unavailable);
          return (
            <Link
              key={group.id}
              className="gm-dock-item"
              data-hub={group.id}
              data-unavailable={unavailable ? '' : undefined}
              href={target.href}
              aria-current={active ? 'page' : undefined}
              onHoverStart={() => warmPage(target.id)}
              onFocus={() => warmPage(target.id)}
            >
              <span className="gm-dock-glyph" aria-hidden="true">
                {group.glyph}
              </span>
              <span>{group.label}</span>
            </Link>
          );
        })}
      </nav>
    </footer>
  );
}
