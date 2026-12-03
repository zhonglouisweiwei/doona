import {memo, useRef, useState} from 'react';
import {BackendMenuPopover} from '../shell/Backend';
import {LanguageMenu} from '../shell/AppearanceControls';
import {useMode} from '../features/shared/useMode';
import {ReloadConfirm} from '../features/shared/ReloadConfirm';
import {useT, type Lang} from '../i18n';
import {Button, ConfirmDialog, Link} from '../ui/ui';
import {cx} from '../ui/cx';
import Checkmark from '../ui/icons/Checkmark';
import DataRefresh from '../ui/icons/DataRefresh';
import Refresh from '../ui/icons/Refresh';
import Search from '../ui/icons/Search';
import SettingsIcon from '../ui/icons/Settings';
import {preloadSearch} from '../shell/search/load';
import {href} from '../shell/route';
import type {BackendView, TopBarCommands} from '../shell/view';

export type TopTelemetryRibbonProps = Readonly<{
  lang: Lang;
  pickLang: (lang: Lang) => void;
  mac: boolean;
  openSearch: () => void;
  refresh: () => void;
  spinning: boolean;
  commands: TopBarCommands;
  apply: () => void;
  reload: () => void;
  honk: () => void;
  backend: BackendView;
  wordmark: string;
}>;

// Slim 48px Top Telemetry Ribbon with laser cyan/pink end-caps, clickable home logo, live mode switcher, and reload trigger.
export const TopTelemetryRibbon = memo(function TopTelemetryRibbon({
  lang,
  pickLang,
  openSearch,
  refresh,
  spinning,
  commands,
  apply,
  reload,
  honk,
  backend,
  wordmark
}: TopTelemetryRibbonProps) {
  const t = useT();
  const mode = useMode();
  const backendAnchor = useRef<HTMLSpanElement>(null);
  const [backendOpen, setBackendOpen] = useState(false);
  const [confirmReload, setConfirmReload] = useState(false);
  const [confirmMode, setConfirmMode] = useState<'global' | 'direct' | null>(null);

  const pickMode = (next: 'rule' | 'global' | 'direct') => {
    if (!mode.writable || mode.busy) return;
    mode.pick(next);
    if (next === 'rule') {
      // Staged rule change can apply directly or via the apply pill
      return;
    }
    setConfirmMode(next);
  };

  return (
    <header className="rp-top gm-top-ribbon">
      <span className="gm-top-cap gm-top-cap-left" aria-hidden="true" />
      <span className="gm-top-cap gm-top-cap-right" aria-hidden="true" />

      <div className="gm-top-left">
        <Link className="gm-wordmark" href={href('activity')}>
          <span className="gm-wordmark-text">{wordmark}</span>
        </Link>

        <span ref={backendAnchor}>
          <Button appearance="plain" className="gm-telemetry-pill" data-tone={backend.tone} label={backend.label} onPress={() => setBackendOpen(true)}>
            <span className="gm-live-dot" data-tone={backend.tone} aria-hidden="true" />
            <span>{`[ ${t('cockpit.ebpfTelemetry')} · ${backend.text} ]`}</span>
          </Button>
          <BackendMenuPopover backend={backend} honk={honk} anchor={backendAnchor} isOpen={backendOpen} onOpenChange={setBackendOpen} />
        </span>
      </div>

      <div className="gm-top-right">
        <div className="gm-mode-strip" role="group" aria-label={t('act.mode')}>
          <Button
            appearance="plain"
            className={cx('gm-mode-trigger', mode.mode === 'rule' && 'gm-mode-active')}
            isDisabled={!mode.writable || mode.busy}
            onPress={() => pickMode('rule')}
          >
            <span>{t('cockpit.modeRule')}</span>
          </Button>
          <Button
            appearance="plain"
            className={cx('gm-mode-trigger', mode.mode === 'global' && 'gm-mode-active')}
            isDisabled={!mode.writable || mode.busy}
            onPress={() => pickMode('global')}
          >
            <span>{t('cockpit.modeGlobal')}</span>
          </Button>
          <Button
            appearance="plain"
            className={cx('gm-mode-trigger', mode.mode === 'direct' && 'gm-mode-active')}
            isDisabled={!mode.writable || mode.busy}
            onPress={() => pickMode('direct')}
          >
            <span>{t('cockpit.modeDirect')}</span>
          </Button>
          {mode.dirty && mode.writable && (
            <Button accent small isPending={mode.busy} isDisabled={mode.incomplete} onPress={mode.apply}>
              {t('config.save')}
            </Button>
          )}
        </div>

        {commands.apply && (
          <Button
            quiet
            icon
            className="rp-held"
            label={commands.apply.label}
            isPending={commands.apply.busy}
            isDisabled={commands.apply.blocked}
            onPress={apply}
          >
            <Checkmark />
            <span className="rp-held-count">{commands.apply.count}</span>
          </Button>
        )}

        {commands.reload && (
          <Button
            appearance="plain"
            className="gm-reload-btn"
            label={commands.reload.label}
            isPending={commands.reload.busy}
            isDisabled={commands.reload.blocked}
            tip={commands.reload.blocked || commands.reload.busy ? t('ov.operationPending') : undefined}
            onPress={() => setConfirmReload(true)}
          >
            <Refresh className="rp-spin-on-press" />
            <span className="gm-reload-label">{commands.reload.label}</span>
          </Button>
        )}

        <span onPointerEnter={preloadSearch} onFocus={preloadSearch}>
          <Button quiet icon label={t('shell.search')} onPress={openSearch}>
            <Search />
          </Button>
        </span>

        <Button quiet icon label={t('ui.refresh')} isPending={spinning} onPress={refresh}>
          <DataRefresh />
        </Button>

        <LanguageMenu lang={lang} pickLang={pickLang} />

        <Link appearance="button" quiet icon label={t('nav.settings')} href={href('settings')}>
          <SettingsIcon />
        </Link>
      </div>

      <ReloadConfirm
        isOpen={confirmReload && !!commands.reload}
        onCancel={() => setConfirmReload(false)}
        isPending={commands.reload?.busy}
        isDisabled={commands.reload?.blocked}
        onConfirm={() => {
          setConfirmReload(false);
          reload();
        }}
      />

      <ConfirmDialog
        title={t('act.modeConfirm', {mode: mode.modes.find(([id]) => id === confirmMode)?.[1] ?? ''})}
        confirmLabel={t('config.save')}
        isOpen={confirmMode !== null}
        isDisabled={mode.busy || !mode.dirty || mode.incomplete || confirmMode !== mode.mode}
        onCancel={() => setConfirmMode(null)}
        onConfirm={() => {
          setConfirmMode(null);
          mode.apply();
        }}
      >
        <p className="rp-label">{t(confirmMode === 'direct' ? 'act.modeDirectHelp' : 'act.modeGlobalHelp')}</p>
      </ConfirmDialog>
    </header>
  );
});
