import {useCallback, useLayoutEffect, useMemo, useState} from 'react';
import {updateFlagOverride, writeSetting, type DateFormat, type Settings, type TimeFormat, type ToastPlacement, type Wordmark} from './preferences';
import type {RoutePath} from './routes';
import {setDateFormat, setTimeFormat} from '../i18n/format';

export function applyAppearance(wordmark: Wordmark) {
  const d = document.documentElement.dataset;
  d.scheme = 'dark';
  d.family = 'ghost-matrix';
  d.flavour = 'neon';
  d.wordmark = wordmark;
}

export function useAppearance(stored: Settings) {
  const [wordmark, setWordmark] = useState<Wordmark>(stored.wordmark);
  const [mirrored, setMirrored] = useState(stored.mirrored);
  const [flagOverrides, setFlagOverrides] = useState(stored.flagOverrides);
  const [countryFlags, setCountryFlags] = useState(stored.countryFlags);
  const [sparklines, setSparklines] = useState(stored.sparklines);
  const [limitNotice, setLimitNotice] = useState(stored.limitNotice);
  const [toastPlacement, setToastPlacement] = useState<ToastPlacement>(stored.toastPlacement);
  const [startPage, setStartPage] = useState<RoutePath>(stored.startPage);
  const [dateFormat, setDateFormatState] = useState<DateFormat>(stored.dateFormat);
  const [timeFormat, setTimeFormatState] = useState<TimeFormat>(stored.timeFormat);

  useLayoutEffect(() => applyAppearance(wordmark), [wordmark]);

  const pickWordmark = useCallback((next: Wordmark) => {
    setWordmark(next);
    writeSetting('wordmark', next);
  }, []);
  const pickMirrored = useCallback((next: boolean) => {
    setMirrored(next);
    writeSetting('mirror', next ? 'on' : 'off');
  }, []);
  const pickCountryFlags = useCallback((next: boolean) => {
    setCountryFlags(next);
    writeSetting('countryFlags', next ? 'on' : 'off');
  }, []);
  const pickSparklines = useCallback((next: boolean) => {
    setSparklines(next);
    writeSetting('sparklines', next ? 'on' : 'off');
  }, []);
  const pickFlag = useCallback(
    (name: string, value: string) => {
      const next = updateFlagOverride(flagOverrides, name, value);
      setFlagOverrides(next);
      writeSetting('flagOverrides', JSON.stringify(next));
    },
    [flagOverrides]
  );
  const pickLimitNotice = useCallback((next: boolean) => {
    setLimitNotice(next);
    writeSetting('limitNotice', next ? 'on' : 'off');
  }, []);
  const pickToastPlacement = useCallback((next: ToastPlacement) => {
    setToastPlacement(next);
    writeSetting('toastPlacement', next);
  }, []);
  const pickStartPage = useCallback((next: RoutePath) => {
    setStartPage(next);
    writeSetting('startPage', next);
  }, []);
  const pickDateFormat = useCallback((next: DateFormat) => {
    setDateFormat(next);
    setDateFormatState(next);
    writeSetting('dateFormat', next);
  }, []);
  const pickTimeFormat = useCallback((next: TimeFormat) => {
    setTimeFormat(next);
    setTimeFormatState(next);
    writeSetting('timeFormat', next);
  }, []);

  return useMemo(
    () => ({
      wordmark,
      pickWordmark,
      mirrored,
      pickMirrored,
      flagOverrides,
      pickFlag,
      countryFlags,
      pickCountryFlags,
      sparklines,
      pickSparklines,
      limitNotice,
      pickLimitNotice,
      toastPlacement,
      pickToastPlacement,
      startPage,
      pickStartPage,
      dateFormat,
      pickDateFormat,
      timeFormat,
      pickTimeFormat
    }),
    [
      wordmark,
      pickWordmark,
      mirrored,
      pickMirrored,
      flagOverrides,
      pickFlag,
      countryFlags,
      pickCountryFlags,
      sparklines,
      pickSparklines,
      limitNotice,
      pickLimitNotice,
      toastPlacement,
      pickToastPlacement,
      startPage,
      pickStartPage,
      dateFormat,
      pickDateFormat,
      timeFormat,
      pickTimeFormat
    ]
  );
}
