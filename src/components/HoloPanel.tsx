import type {ReactNode} from 'react';
import {cx} from '../ui/cx';

export type HoloPanelProps = Readonly<{
  title: string;
  accent?: 'cyan' | 'pink' | 'violet';
  meta?: ReactNode;
  className?: string;
  children: ReactNode;
}>;

// 45° CNC-chamfered Obsidian Holo-Glass deck with monospace // SECTION header.
export function HoloPanel({title, accent = 'cyan', meta, className, children}: HoloPanelProps) {
  return (
    <section className={cx('gm-holo-panel', className)} data-accent={accent}>
      <div className="gm-holo-head">
        <h2 className="gm-holo-title">{`// ${title}`}</h2>
        {meta && <div className="gm-holo-meta">{meta}</div>}
      </div>
      {children}
    </section>
  );
}
