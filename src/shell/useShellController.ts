import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ContextType} from 'react';
// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- react-aria is pinned; the effect that calls it says why
import {runAfterTransition} from 'react-aria/private/utils/runAfterTransition';
import {consumeProfileReadError} from '../api/profiles';
import {storageKeys} from '../api/storage';
import {readSettings, writeSetting} from './preferences';
import type {SettingsContext} from './preferences';
import {FONT, LANGS, LOCALE, loadLanguage, pageDirection, translate, useT, type Lang} from '../i18n';
import {toast} from '../ui/Toast';
import {isMac} from '../ui/hooks';
import {features} from './registry';
import {searchDialog} from './search/load';
import {parseHash, useRoute} from './route';
import {useAppearance} from './useAppearance';

// `initial` is the language startup actually loaded, which may be the fallback rather than the saved one.
export function useShellController(initial: Lang) {
  const [settings] = useState(readSettings);
  const [lang, setLang] = useState<Lang>(initial);
  const shown = useRef(initial);
  const wanted = useRef(initial);
  const ap = useAppearance(settings);
  const {mirrored} = ap;
  useLayoutEffect(() => {
    const d = document.documentElement;
    d.lang = LOCALE[lang];
    d.style.setProperty('--rp-font-family', FONT[lang]);
    d.dir = pageDirection(LOCALE[lang], mirrored);
    d.toggleAttribute('data-mirror', mirrored);
  }, [lang, mirrored]);
  useEffect(() => {
    const mark = () => document.documentElement.toggleAttribute('data-scrolled', scrollY > 0);
    mark();
    addEventListener('scroll', mark, {passive: true});
    return () => removeEventListener('scroll', mark);
  }, []);
  const {route, query, go, setDirty, ask, revision, confirming, discard, cancel} = useRoute(settings.api, settings.startPage);
  const shownRoute = useRef(route);
  useLayoutEffect(() => {
    if (shownRoute.current === route) return;
    shownRoute.current = route;
    scrollTo(0, 0);
  }, [route]);
  const [searchOpen, setSearchOpen] = useState(false);
  const pickLang = useCallback((next: Lang) => {
    wanted.current = next;
    loadLanguage(next).then(
      () => {
        if (wanted.current !== next) return;
        shown.current = next;
        setLang(next);
        writeSetting('lang', next);
      },
      () => {
        if (wanted.current !== next) return;
        wanted.current = shown.current;
        const name = LANGS.find(([id]) => id === next)![1];
        toast('negative', translate(shown.current, 'shell.langUnavailable', {name}));
      }
    );
  }, []);
  const searchRequest = useRef(0);
  const openSearch = useCallback(() => {
    const request = ++searchRequest.current;
    searchDialog.preload().then(
      () => {
        if (searchRequest.current === request) setSearchOpen(true);
      },
      () => {
        if (searchRequest.current === request) toast('negative', translate(shown.current, 'shell.searchUnavailable'));
      }
    );
  }, []);
  const closeSearch = useCallback(() => {
    searchRequest.current++;
    setSearchOpen(false);
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') searchRequest.current++;
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  const navigate = useCallback(
    (href: string) => {
      const next = parseHash(href);
      go(next.route, next.query);
    },
    [go]
  );
  const draft = useMemo(() => ({setDirty, revision, ask}), [setDirty, revision, ask]);
  useEffect(() => {
    runAfterTransition(() => {});
  }, [route]);
  return {settings, lang, ap, route, query, go, confirming, discard, cancel, searchOpen, pickLang, openSearch, closeSearch, navigate, draft, mac: isMac};
}

export function useShellFrame(lang: Lang, pickLang: (lang: Lang) => void, ap: NonNullable<ContextType<typeof SettingsContext>>['ap']) {
  const t = useT();
  const startPageItems = useMemo<NonNullable<ContextType<typeof SettingsContext>>['startPageItems']>(
    () => features.flatMap(feature => (feature.nav ? [{id: feature.path, label: t(feature.nav.titleKey)}] : [])),
    [t]
  );
  const settingsValue = useMemo(() => ({lang, pickLang, ap, startPageItems}), [lang, pickLang, ap, startPageItems]);
  return {settingsValue};
}

export function useStartupToasts() {
  const t = useT();
  useEffect(() => {
    if (consumeProfileReadError()) toast('negative', t('settings.profilesCorrupt'));
    try {
      if (sessionStorage.getItem(storageKeys.saved)) {
        sessionStorage.removeItem(storageKeys.saved);
        toast('positive', t('ui.saved'));
      }
    } catch {
      /* Storage can be unavailable. */
    }
  }, [t]);
}
