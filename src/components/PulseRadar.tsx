import {useT} from '../i18n';
import {HoloPanel} from './HoloPanel';

export type PulseRadarAxis = Readonly<{
  name: string;
  share: number;
  metric: string;
  tone?: 'cyan' | 'pink' | 'violet';
}>;

export type PulseRadarProps = Readonly<{
  axes: readonly PulseRadarAxis[];
}>;

const CENTER = 100;
const MAX_R = 56;
const INNER_R = 34;

function polar(index: number, total: number, radius: number): [number, number] {
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / total;
  return [CENTER + Math.cos(angle) * radius, CENTER + Math.sin(angle) * radius];
}

function polygonPoints(coords: ReadonlyArray<[number, number]>): string {
  return coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

// Hexagonal 6-axis routing distribution radar rendered purely with design-system CSS tokens.
export function PulseRadar({axes}: PulseRadarProps) {
  const t = useT();
  const count = 6;
  const padded: PulseRadarAxis[] = Array.from({length: count}, (_, i) => {
    const item = axes[i];
    return item ?? {name: `0${i + 1}`, share: 0.12, metric: '—', tone: 'cyan'};
  });

  const outerRing = Array.from({length: count}, (_, i) => polar(i, count, MAX_R));
  const innerRing = Array.from({length: count}, (_, i) => polar(i, count, INNER_R));
  const dataPoints = padded.map((axis, i) => polar(i, count, Math.max(16, Math.min(1, axis.share) * MAX_R)));

  return (
    <HoloPanel title={t('cockpit.pulseRadar')} accent="cyan" meta={<span className="gm-sse-pill">{t('cockpit.sixAxis')}</span>}>
      <div className="gm-radar-layout">
        <div className="gm-radar-svg-wrap">
          <svg className="gm-radar-svg" viewBox="-16 -8 232 216" role="img" aria-label={t('cockpit.pulseRadar')}>
            <polygon className="gm-radar-grid-poly" points={polygonPoints(outerRing)} />
            <polygon className="gm-radar-grid-poly" points={polygonPoints(innerRing)} />
            {outerRing.map(([x, y], index) => (
              <line key={index} className="gm-radar-axis" x1={CENTER} y1={CENTER} x2={x} y2={y} />
            ))}
            <polygon className="gm-radar-data" points={polygonPoints(dataPoints)} />
            {dataPoints.map(([x, y], index) => (
              <circle key={index} className="gm-radar-dot" data-tone={padded[index]?.tone ?? 'cyan'} cx={x} cy={y} r={3.5} />
            ))}
            {padded.map((axis, index) => {
              const [lx, ly] = polar(index, count, MAX_R + 17);
              const anchor = Math.abs(lx - CENTER) < 8 ? 'middle' : lx > CENTER ? 'start' : 'end';
              const short = axis.name.length > 8 ? `${axis.name.slice(0, 7)}…` : axis.name;
              return (
                <text key={index} className="gm-radar-label" x={lx} y={ly + 3} textAnchor={anchor}>
                  {short}
                </text>
              );
            })}
          </svg>
        </div>
        <div className="gm-radar-legend">
          {axes.slice(0, 5).map(axis => (
            <div key={axis.name} className="gm-radar-row">
              <span className="gm-radar-name">{axis.name}</span>
              <span className="gm-radar-metric">{axis.metric}</span>
            </div>
          ))}
        </div>
      </div>
    </HoloPanel>
  );
}
