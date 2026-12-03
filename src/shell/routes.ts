// Route ids and the page contract. A leaf module, so pages and the shell import it without an import cycle.
import type {Key} from '../i18n';

export const routePaths = [
  'activity',
  'overview',
  'connections',
  'flows',
  'dns',
  'policies',
  'rules',
  'nodes',
  'config',
  'events',
  'logs',
  'settings'
] as const;
export type RoutePath = (typeof routePaths)[number];
// Where an empty or unknown address lands.
export const defaultRoute: RoutePath = 'activity';

export function hasRoute(hash: string): boolean {
  return hash.replace(/^#\/?/, '').split('?')[0] !== '';
}

// Every page belongs to one Floating Cyber-Dock module. Multi-page modules render a sub-route switcher bar in PageHead
// so all 12 routes remain directly accessible while keeping the bottom dock focused on the 7 core blades.
export const hubs = [
  {id: 'activity', titleKey: 'dock.activity', glyph: '◈', pages: ['activity', 'overview']},
  {id: 'connections', titleKey: 'dock.connections', glyph: '⇄', pages: ['connections']},
  {id: 'flows', titleKey: 'dock.flows', glyph: '❖', pages: ['flows']},
  {id: 'routing', titleKey: 'dock.routing', glyph: '⚡', pages: ['policies', 'nodes']},
  {id: 'ice', titleKey: 'dock.ice', glyph: '⛨', pages: ['rules', 'dns']},
  {id: 'config', titleKey: 'dock.config', glyph: '⌘', pages: ['config']},
  {id: 'terminal', titleKey: 'dock.terminal', glyph: '⚙', pages: ['logs', 'events', 'settings']}
] as const satisfies ReadonlyArray<{id: string; titleKey: Key; glyph: string; pages: readonly RoutePath[]}>;

export function isRoutePath(path: string): path is RoutePath {
  return (routePaths as readonly string[]).includes(path);
}

// `replace` rewrites the current history entry, for changes such as a row selection that should not pile up under Back.
export type Go = (page: RoutePath, query?: string, options?: {replace?: boolean}) => void;
export type PageProps = {go: Go; query: string};

// A feature search offers beyond pages and tabs, kept beside the registry it belongs to. `params` open its page, tab or
// dialog; `open` opens a shell editor instead of a page. Search never runs the action itself. `aliases` are other
// words people use for it: every language's label matches already. `aliasKeys` are labels of related terms, matched in
// every language.
export type SearchTarget = {
  id: string;
  titleKey: Key;
  parentKey?: Key;
  route: RoutePath | null;
  params?: Record<string, string>;
  open?: () => void;
  aliases?: readonly string[];
  aliasKeys?: readonly Key[];
};
