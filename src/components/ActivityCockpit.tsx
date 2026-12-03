import {useMemo} from 'react';
import {useT, useLang, LOCALE, formatNumber} from '../i18n';
import {formatBytes, formatLatency, formatRate} from '../i18n/format';
import {useCapabilities, useConnections, useDnsLog, useGroups, useNodes, useProviders} from '../store';
import {offered} from '../api/capabilities';
import {chainLabel, connectionRows, healthMillis, preferredHealth} from '../api/selectors';
import {dnsAnalysis} from '../features/dns/stats';
import {useActivity} from '../features/activity/useActivity';
import {useOutboundsCard} from '../features/activity/useOutboundsCard';
import {useActivityNode} from '../features/activity/useActivityNode';
import {GroupMenu} from '../features/activity/GroupMenu';
import {AreaChart} from '../ui/charts';
import {Link, Segmented} from '../ui/ui';
import {href} from '../shell/route';
import {HoloPanel} from './HoloPanel';
import {PulseRadar, type PulseRadarAxis} from './PulseRadar';
import {StreamInterceptor, type StreamItem} from './StreamInterceptor';
import {NodeMatrixBlade} from './NodeMatrixBlade';

export type ActivityCockpitProps = Readonly<{
  onOpenEditor?: () => void;
}>;

// Ghost Matrix 8.2 : 3.8 Asymmetric Holographic Activity Cockpit wired to live /api/v1 telemetry stores.
export function ActivityCockpit({onOpenEditor}: ActivityCockpitProps) {
  const t = useT();
  const lang = useLang();
  const locale = LOCALE[lang];
  const capabilities = useCapabilities().data;
  const resources = capabilities?.resources;

  const historyVm = useActivity('history');
  const memoryVm = useActivity('memory');
  const outboundsVm = useOutboundsCard();
  const connectionsRes = useConnections(undefined, offered(resources, 'connections', {whileLoading: false}));
  const nodesRes = useNodes(offered(resources, 'nodes', {whileLoading: false}));
  const providersRes = useProviders(offered(resources, 'providers', {whileLoading: false}));
  const groupsRes = useGroups(offered(resources, 'groups', {whileLoading: false}));
  const dnsRes = useDnsLog({}, offered(resources, 'dns_log', {whileLoading: false}));
  const nodeVm = useActivityNode(connectionsRes.data);

  const dnsMetrics = useMemo(() => {
    const records = dnsRes.data?.records ?? [];
    if (!records.length) return '—';
    const analysis = dnsAnalysis(records, locale);
    const pct = analysis.cacheRate != null ? `${Math.round(analysis.cacheRate * 100)}%` : '—';
    const p50 = analysis.typical != null ? formatLatency(analysis.typical, t) : '—';
    return `${pct} · ${p50}`;
  }, [dnsRes.data, locale, t]);

  const radarAxes = useMemo<PulseRadarAxis[]>(() => {
    const rows = outboundsVm.view.rows;
    const maxVal = Math.max(1, ...rows.map(row => row.value ?? 0));
    return rows.slice(0, 6).map((row, idx) => ({
      name: row.name,
      share: Math.max(0.18, (row.value ?? 0) / maxVal),
      metric: row.text,
      tone: idx === 0 ? 'cyan' : idx % 3 === 1 ? 'violet' : 'pink'
    }));
  }, [outboundsVm.view.rows]);

  const streamItems = useMemo<StreamItem[]>(() => {
    return connectionRows(connectionsRes.data)
      .slice(0, 6)
      .map(conn => {
        const host = conn.domain || conn.dst || conn.src || conn.id;
        const target = chainLabel(conn, t);
        const speed = conn.download_bytes ? formatBytes(conn.download_bytes, locale) : formatRate(null, locale);
        return {
          id: conn.id,
          protocol: (conn.network || 'TCP').toUpperCase(),
          host,
          target,
          metric: speed,
          href: href('connections', {id: conn.id}),
          blocked: conn.outbound === 'block'
        };
      });
  }, [connectionsRes.data, locale, t]);

  const providerNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of providersRes.data?.providers ?? []) {
      map.set(p.id, p.name);
    }
    return map;
  }, [providersRes.data]);

  const matrixNodes = useMemo(() => {
    const all = nodesRes.data ?? [];
    const activeGroup = groupsRes.data?.find(g => g.id === nodeVm.chosen);
    const chosenId = activeGroup?.selection?.tcp_member_id ?? activeGroup?.selection?.udp_member_id ?? nodeVm.id;
    const sorted = [...all].sort((a, b) => {
      if (a.id === chosenId) return -1;
      if (b.id === chosenId) return 1;
      const la = healthMillis(preferredHealth(a)) ?? Infinity;
      const lb = healthMillis(preferredHealth(b)) ?? Infinity;
      return la - lb;
    });
    return {
      total: all.length,
      chosenId,
      items: sorted.slice(0, 6).map(node => {
        const health = preferredHealth(node);
        const ms = healthMillis(health);
        const latencyTone: 'ok' | 'warn' | 'err' = health?.state === 'unavailable' ? 'err' : ms != null && ms < 80 ? 'ok' : ms != null ? 'warn' : 'err';
        const latencyText = health?.state === 'unavailable' ? t('cockpit.timeout') : ms != null ? formatLatency(ms, t) : '—';
        const sourceLabel = node.provider_id ? (providerNameById.get(node.provider_id) ?? node.protocol) : node.protocol;
        const protocol = (node.protocol || 'PROXY').toUpperCase().slice(0, 6);
        return {
          id: node.id,
          name: node.name,
          protocol,
          subtitle: sourceLabel,
          latencyText,
          latencyTone,
          selected: node.id === chosenId
        };
      })
    };
  }, [nodesRes.data, groupsRes.data, nodeVm.chosen, nodeVm.id, providerNameById, t]);

  return (
    <div className="gm-cockpit-grid">
      {/* Left Hero Stack (8.2 cols) */}
      <div className="gm-cockpit-left">
        <HoloPanel
          title={t('act.traffic')}
          accent="cyan"
          meta={<Segmented label={t('act.historyRange')} value={historyVm.range} onChange={historyVm.setRange} items={historyVm.ranges} />}
        >
          <div className="gm-spectrum-head">
            <div className="gm-rate-pair">
              <div className="gm-rate-block">
                <span className="gm-rate-kicker">{`// ${t('cockpit.rxDownlink')}`}</span>
                <span className="gm-rate-rx">{historyVm.download}</span>
              </div>
              <div className="gm-rate-block">
                <span className="gm-rate-kicker">{`// ${t('cockpit.txUplink')}`}</span>
                <span className="gm-rate-tx">{historyVm.upload}</span>
              </div>
            </div>

            <div className="gm-kpi-cluster">
              <div className="gm-kpi-cell">
                <span className="gm-kpi-label">{t('cockpit.activeSessions')}</span>
                <span className="gm-kpi-val">{historyVm.connections}</span>
              </div>
              <div className="gm-kpi-cell">
                <span className="gm-kpi-label">{t('cockpit.cpuLoad')}</span>
                <span className="gm-kpi-val" data-tone="cyan">
                  {historyVm.cpu}
                </span>
              </div>
              <div className="gm-kpi-cell">
                <span className="gm-kpi-label">{t('cockpit.dnsP50')}</span>
                <span className="gm-kpi-val">{dnsMetrics}</span>
              </div>
              <div className="gm-kpi-cell">
                <span className="gm-kpi-label">{t('cockpit.memoryFootprint')}</span>
                <span className="gm-kpi-val" data-tone="violet">
                  {memoryVm.memoryValue}
                </span>
              </div>
            </div>
          </div>

          <div className="gm-spectrum-well">
            {historyVm.history.state === 'ready' ? (
              <AreaChart
                label={t('act.traffic')}
                series={historyVm.traffic}
                timestamps={historyVm.trafficTimestamps}
                fmt={historyVm.chartRate}
                locale={locale}
                height={186}
                fill
                window={historyVm.trafficBounds}
              />
            ) : (
              <div className="rp-label">{t('act.sampling')}</div>
            )}
          </div>
        </HoloPanel>

        <div className="gm-cockpit-lower">
          <PulseRadar axes={radarAxes} />
          <StreamInterceptor items={streamItems} />
        </div>
      </div>

      {/* Right Outbound Node Matrix (3.8 cols) */}
      <HoloPanel
        title={t('cockpit.outboundMatrix')}
        accent="violet"
        meta={
          <>
            <GroupMenu label={t('policy.pickGroups')} model={nodeVm} />
            <span>{t('cockpit.nodeCount', {n: formatNumber(matrixNodes.total, locale)})}</span>
          </>
        }
      >
        <div className="gm-node-stack">
          {matrixNodes.items.length ? (
            matrixNodes.items.map(node => (
              <NodeMatrixBlade
                key={node.id}
                name={node.name}
                protocol={node.protocol}
                subtitle={node.subtitle ?? ''}
                latencyText={node.latencyText}
                latencyTone={node.latencyTone}
                selected={node.selected}
                href={href('nodes', {node: node.id})}
              />
            ))
          ) : (
            <div className="rp-label">{t('cockpit.noNodes')}</div>
          )}
        </div>

        <div className="gm-node-foot">
          <span>
            {`${t('cockpit.autoFailover')}: `}
            <strong>{t('cockpit.armed')}</strong>
          </span>
          <span className="rp-cluster">
            <Link appearance="link" href={href('overview')}>
              {t('cockpit.systemDetails')}
            </Link>
            <Link appearance="link" href={href('nodes')}>
              {t('cockpit.viewAllNodes')}
            </Link>
            {onOpenEditor && (
              <Link appearance="link" href={href('activity', {view: 'widgets'})}>
                {t('cockpit.customizeLayout')}
              </Link>
            )}
          </span>
        </div>
      </HoloPanel>
    </div>
  );
}
