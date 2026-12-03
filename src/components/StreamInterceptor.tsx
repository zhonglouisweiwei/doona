import {useT} from '../i18n';
import {Link} from '../ui/ui';
import {HoloPanel} from './HoloPanel';

export type StreamItem = Readonly<{
  id: string;
  protocol: string;
  host: string;
  target: string;
  metric: string;
  href: string;
  blocked?: boolean;
}>;

export type StreamInterceptorProps = Readonly<{
  items: readonly StreamItem[];
}>;

// Live SSE neural stream feed showing active sessions and packet routing decisions.
export function StreamInterceptor({items}: StreamInterceptorProps) {
  const t = useT();
  return (
    <HoloPanel
      title={t('cockpit.streamInterceptor')}
      accent="cyan"
      meta={
        <span className="gm-sse-pill">
          <span className="gm-live-dot" aria-hidden="true" />
          {t('cockpit.sseLive')}
        </span>
      }
    >
      <div className="gm-stream-list">
        {items.length ? (
          items.map(item => (
            <Link key={item.id} className="gm-stream-row" href={item.href} data-blocked={item.blocked || undefined}>
              <span className="gm-stream-main">
                <span className="gm-proto-tag" data-tone={item.blocked ? 'pink' : item.protocol === 'UDP' ? 'violet' : 'cyan'}>
                  {item.protocol}
                </span>
                <span className="gm-stream-host">{item.host}</span>
                <span aria-hidden="true">→</span>
                <span className="gm-stream-target">{item.target}</span>
              </span>
              <span className="gm-stream-metric">{item.metric}</span>
            </Link>
          ))
        ) : (
          <div className="rp-label">{t('cockpit.noStreams')}</div>
        )}
      </div>
    </HoloPanel>
  );
}
