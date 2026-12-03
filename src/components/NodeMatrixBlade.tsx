import {Button, Link} from '../ui/ui';
import {cx} from '../ui/cx';
import {NodeName} from '../ui/NodeName';

export type NodeMatrixBladeProps = Readonly<{
  name: string;
  protocol: string;
  subtitle: string;
  latencyText: string;
  latencyTone: 'ok' | 'warn' | 'err';
  selected?: boolean;
  href?: string;
  onSelect?: () => void;
}>;

// Chamfered proxy node blade displaying protocol pill, redacted source info, and Orbitron latency readout.
export function NodeMatrixBlade({name, protocol, subtitle, latencyText, latencyTone, selected, href, onSelect}: NodeMatrixBladeProps) {
  const inner = (
    <>
      <div className="gm-node-info">
        <div className="gm-node-title-row">
          <span className="gm-proto-tag" data-tone="violet">
            {protocol}
          </span>
          <span className="gm-node-name">
            <NodeName name={name} />
          </span>
        </div>
        <span className="gm-node-sub">{subtitle}</span>
      </div>
      <span className="gm-node-latency" data-tone={latencyTone}>
        {latencyText}
      </span>
    </>
  );

  if (onSelect) {
    return (
      <Button appearance="plain" className={cx('gm-node-blade', selected && 'gm-node-selected')} onPress={onSelect}>
        {inner}
      </Button>
    );
  }
  return (
    <Link className={cx('gm-node-blade', selected && 'gm-node-selected')} href={href ?? '#/nodes'}>
      {inner}
    </Link>
  );
}
