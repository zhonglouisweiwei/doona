import type {Capabilities, RuntimeSettingField} from '../../api/model';
import type {Key} from '../../i18n';
import {pickTab} from '../../shell/route';
import {settingsTabs, type SettingsTab} from './tabs';

export type SettingsCardId = 'backend' | 'runtime' | 'geodata' | 'appearance' | 'probes' | 'about';
export const settingsCards: ReadonlyArray<{id: SettingsCardId; titleKey: Key; aliases?: readonly string[]}> = [
  {id: 'backend', titleKey: 'settings.backend'},
  {id: 'runtime', titleKey: 'settings.runtime'},
  {id: 'geodata', titleKey: 'settings.geodata', aliases: ['geodata', 'geoip', 'geosite']},
  {id: 'appearance', titleKey: 'settings.appearance'},
  {id: 'probes', titleKey: 'settings.probes'},
  {id: 'about', titleKey: 'settings.about'}
];

export const settingsCardList = (resources: Capabilities['resources'] | undefined) =>
  settingsCards.filter(card => card.id !== 'geodata' || resources?.geodata.available);

export const cardTab = (id: SettingsCardId): SettingsTab => (id === 'appearance' ? 'appearance' : 'general');
export function settingsTab(query: string): SettingsTab {
  const card = settingsCards.find(card => card.id === new URLSearchParams(query).get('card'));
  return card ? cardTab(card.id) : pickTab(query, settingsTabs, 'general');
}

export const cardHeadingId = (id: string) => `settings-${id}`;
export function settingsCard(id: SettingsCardId) {
  return {headingId: cardHeadingId(id), titleKey: settingsCards.find(card => card.id === id)!.titleKey};
}

type SettingsFieldId =
  | 'profile'
  | 'addProfile'
  | 'renameProfile'
  | 'deleteProfile'
  | 'signOut'
  | 'api'
  | 'token'
  | 'test'
  | 'lang'
  | 'dateFormat'
  | 'timeFormat'
  | 'wordmark'
  | 'toastPlacement'
  | 'startPage'
  | 'countryFlags'
  | 'sparklines'
  | 'limitNotice'
  | 'mirrored'
  | 'probeMethod'
  | 'probeFamily'
  | 'probeWarmth'
  | 'probeMembers'
  | 'geodataSource'
  | 'geodataCustomUrls'
  | 'geodataRoute'
  | 'geodataChecksum'
  | 'geodataAutoUpdate'
  | 'geodataUpdate'
  | 'geodataReset';
type SettingsField = {id: SettingsFieldId; card: SettingsCardId; labelKey: Key; aliases?: readonly string[]; sources?: true};
export const settingsFields: ReadonlyArray<SettingsField> = [
  {id: 'profile', card: 'backend', labelKey: 'settings.profile'},
  {id: 'addProfile', card: 'backend', labelKey: 'settings.addProfile'},
  {id: 'renameProfile', card: 'backend', labelKey: 'settings.renameProfile'},
  {id: 'deleteProfile', card: 'backend', labelKey: 'settings.deleteProfile'},
  {id: 'signOut', card: 'backend', labelKey: 'settings.signOut', aliases: ['logout', 'log out']},
  {id: 'api', card: 'backend', labelKey: 'ui.backendUrl', aliases: ['url', 'api']},
  {id: 'token', card: 'backend', labelKey: 'login.token', aliases: ['password']},
  {id: 'test', card: 'backend', labelKey: 'settings.test'},
  {id: 'lang', card: 'appearance', labelKey: 'ui.lang', aliases: ['language', 'locale']},
  {id: 'dateFormat', card: 'appearance', labelKey: 'settings.dateFormat', aliases: ['date']},
  {id: 'timeFormat', card: 'appearance', labelKey: 'settings.timeFormat', aliases: ['clock', '12-hour', '24-hour', 'am pm']},
  {id: 'wordmark', card: 'appearance', labelKey: 'ui.wordmark'},
  {id: 'toastPlacement', card: 'appearance', labelKey: 'settings.toastPlacement', aliases: ['toast']},
  {id: 'startPage', card: 'appearance', labelKey: 'settings.startPage', aliases: ['start page', 'home page']},
  {id: 'countryFlags', card: 'appearance', labelKey: 'settings.countryFlags', aliases: ['flags']},
  {id: 'sparklines', card: 'appearance', labelKey: 'settings.sparklines', aliases: ['sparklines']},
  {id: 'limitNotice', card: 'appearance', labelKey: 'settings.limitNotice', aliases: ['status card']},
  {id: 'mirrored', card: 'appearance', labelKey: 'settings.mirror', aliases: ['rtl']},
  {id: 'probeMethod', card: 'probes', labelKey: 'settings.probeMethod'},
  {id: 'probeFamily', card: 'probes', labelKey: 'settings.probeFamily', aliases: ['ipv4', 'ipv6']},
  {id: 'probeWarmth', card: 'probes', labelKey: 'settings.probeWarmth'},
  {id: 'probeMembers', card: 'probes', labelKey: 'settings.probeMembers'},
  {id: 'geodataSource', card: 'geodata', labelKey: 'settings.geodataSource', sources: true},
  {id: 'geodataCustomUrls', card: 'geodata', labelKey: 'settings.geodataCustomUrls', sources: true},
  {id: 'geodataRoute', card: 'geodata', labelKey: 'settings.geodataRoute', sources: true},
  {id: 'geodataChecksum', card: 'geodata', labelKey: 'settings.geodataVerifyChecksum', sources: true},
  {id: 'geodataAutoUpdate', card: 'geodata', labelKey: 'settings.geodataAutoUpdate', sources: true},
  {id: 'geodataUpdate', card: 'geodata', labelKey: 'settings.geodataUpdateNow'},
  {id: 'geodataReset', card: 'geodata', labelKey: 'settings.geodataReset'}
];

export const runtimeFieldLabels = {
  'log.level': 'settings.logLevel',
  'log.buffered_records': 'settings.logBuffer',
  'dns_log.max_records': 'settings.dnsLogSize',
  'flows.max_flows': 'settings.flowsMax',
  'flows.retention_seconds': 'settings.flowsRetention',
  record_flows: 'settings.recordFlows',
  record_logs: 'settings.recordLogs',
  record_dns_log: 'settings.recordDnsLog'
} as const satisfies Record<Exclude<RuntimeSettingField, 'geodata'>, Key>;

export function geodataConfigurable(resources: Capabilities['resources'] | undefined): boolean {
  return (
    resources?.geodata.available === true &&
    resources.geodata.configurable_sources === true &&
    resources.runtime_settings.available &&
    (resources.runtime_settings.fields ?? []).includes('geodata')
  );
}
