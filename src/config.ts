/**
 * Typed wrapper around electron-conf and the single place persistent state is
 * read or written; nothing else touches the store directly. Each key gets a
 * getter/setter pair, and the schema carries no defaults: a default lives in
 * the getter that needs one, so keys such as storefront can still report
 * "never set" and drive the fallback chain in src/storefront.ts.
 */
import { Conf } from 'electron-conf/main';
import log from 'electron-log/main';
import type { ThemeName } from './theme';
import { VISUALIZER_DELAY_DEFAULT_MS, clampVisualizerDelay, isVisualizerStyle, type VisualizerStyle } from './visualizerStyle';
import {
  DEFAULT_SERVICE_ID,
  isMusicServiceId,
  type AnyStartPageId,
  type ClassicalStartPageId,
  type MusicServiceId,
  type MusicStartPageId,
} from './musicService';

const configLog = log.scope('config');

interface StoreSchema {
  storefront: string;
  language: string | null;
  'notifications.enabled': boolean;
  'discord.enabled': boolean;
  'closeToTray.enabled': boolean;
  'visualizer.strip': boolean;
  'visualizer.style': VisualizerStyle;
  'visualizer.delayMs': number;
  theme: ThemeName;
  startPage: MusicStartPageId | 'last';
  lastPageUrl: string;
  'classical.startPage': ClassicalStartPageId | 'last';
  'classical.lastPageUrl': string;
  zoomFactor: number;
  musicService: MusicServiceId;
}

const store = new Conf<StoreSchema>();

/** Reads a key, or the caller's default when the user has never set it. */
function getConfigValue<K extends keyof StoreSchema>(key: K, defaultValue: StoreSchema[K]): StoreSchema[K] {
  if (!store.has(key)) return defaultValue;
  return store.get(key);
}

/**
 * Reads a key and returns undefined when it has never been set, for the keys
 * where absence means something: an unset storefront defers to the system
 * locale, while a stored null is the user's own choice.
 */
function getConfigValueOptional<K extends keyof StoreSchema>(key: K): StoreSchema[K] | undefined {
  if (!store.has(key)) return undefined;
  return store.get(key);
}

/**
 * Writes a key and logs it. The message is derived from the typed key, so a
 * rename cannot leave a stale key name in the log text.
 */
function setConfigValue<K extends keyof StoreSchema>(key: K, value: StoreSchema[K]): void {
  store.set(key, value);
  configLog.info(`${key} set:`, value);
}

export function getStorefront(): string | undefined {
  return getConfigValueOptional('storefront');
}

export function setStorefront(code: string): void {
  setConfigValue('storefront', code);
}

export function getLanguage(): string | null | undefined {
  return getConfigValueOptional('language');
}

export function setLanguage(lang: string | null): void {
  setConfigValue('language', lang);
}

export function getNotificationsEnabled(): boolean {
  return getConfigValue('notifications.enabled', true);
}

export function setNotificationsEnabled(enabled: boolean): void {
  setConfigValue('notifications.enabled', enabled);
}

export function getCloseToTrayEnabled(): boolean {
  return getConfigValue('closeToTray.enabled', false);
}

export function setCloseToTrayEnabled(enabled: boolean): void {
  setConfigValue('closeToTray.enabled', enabled);
}

export function getVisualizerStripEnabled(): boolean {
  return getConfigValue('visualizer.strip', true);
}

export function setVisualizerStripEnabled(enabled: boolean): void {
  setConfigValue('visualizer.strip', enabled);
}

// An unknown stored value (a style removed in a later version, or a hand edit)
// reads as the default rather than reaching the page.
export function getVisualizerStyle(): VisualizerStyle {
  const stored: unknown = getConfigValue('visualizer.style', 'spectrum');
  return isVisualizerStyle(stored) ? stored : 'spectrum';
}

export function setVisualizerStyle(style: VisualizerStyle): void {
  setConfigValue('visualizer.style', style);
}

// A hand-edited value outside the range is clamped, and a non-number reads as
// the default, so the page always receives a delay it can apply.
export function getVisualizerDelayMs(): number {
  const stored: unknown = getConfigValue('visualizer.delayMs', VISUALIZER_DELAY_DEFAULT_MS);
  return clampVisualizerDelay(stored) ?? VISUALIZER_DELAY_DEFAULT_MS;
}

export function setVisualizerDelayMs(ms: number): void {
  setConfigValue('visualizer.delayMs', ms);
}

export function getDiscordEnabled(): boolean {
  return getConfigValue('discord.enabled', false);
}

export function setDiscordEnabled(enabled: boolean): void {
  setConfigValue('discord.enabled', enabled);
}

export function getTheme(): ThemeName {
  return getConfigValue('theme', 'apple-music');
}

export function setTheme(name: ThemeName): void {
  setConfigValue('theme', name);
}

export function getLastPageUrl(): string | undefined {
  return getConfigValueOptional('lastPageUrl');
}

export function setLastPageUrl(url: string): void {
  setConfigValue('lastPageUrl', url);
}

export function getStartPage(): MusicStartPageId | 'last' {
  return getConfigValue('startPage', 'new');
}

export function setStartPage(page: MusicStartPageId | 'last'): void {
  setConfigValue('startPage', page);
}

export function getZoomFactor(): number {
  return getConfigValue('zoomFactor', 1.0);
}

export function setZoomFactor(factor: number): void {
  setConfigValue('zoomFactor', factor);
}

export function getMusicService(): MusicServiceId {
  const id = getConfigValue('musicService', DEFAULT_SERVICE_ID);
  if (!isMusicServiceId(id)) {
    configLog.warn('musicService not registered:', id, '- falling back to:', DEFAULT_SERVICE_ID);
    return DEFAULT_SERVICE_ID;
  }
  return id;
}

export function setMusicService(id: MusicServiceId): void {
  setConfigValue('musicService', id);
}

export function getClassicalStartPage(): ClassicalStartPageId | 'last' {
  return getConfigValue('classical.startPage', 'home');
}

export function setClassicalStartPage(page: ClassicalStartPageId | 'last'): void {
  setConfigValue('classical.startPage', page);
}

export function getClassicalLastPageUrl(): string | undefined {
  return getConfigValueOptional('classical.lastPageUrl');
}

export function setClassicalLastPageUrl(url: string): void {
  setConfigValue('classical.lastPageUrl', url);
}

/**
 * Service-keyed views of the pairs above, so a caller holding a MusicServiceId
 * reads and writes without branching on it. This table is the only place a
 * service id maps to its stored keys, and the Record annotation makes a new
 * service a compile error here rather than a missed branch at a call site.
 */
const SERVICE_PAGE_ACCESSORS: Record<MusicServiceId, {
  getStartPage: () => AnyStartPageId | 'last';
  getLastPageUrl: () => string | undefined;
  setLastPageUrl: (url: string) => void;
}> = {
  music: {
    getStartPage,
    getLastPageUrl,
    setLastPageUrl,
  },
  classical: {
    getStartPage: getClassicalStartPage,
    getLastPageUrl: getClassicalLastPageUrl,
    setLastPageUrl: setClassicalLastPageUrl,
  },
};

/**
 * Stored start page for a service. The union covers both services, because the
 * caller's id is a variable: a caller that knows which service it means takes
 * the narrower pair above. Reading wide is safe - the id is matched against the
 * service's own startPages, and one from the wrong service matches nothing and
 * falls back to that service's default.
 */
export function getStartPageFor(id: MusicServiceId): AnyStartPageId | 'last' {
  return SERVICE_PAGE_ACCESSORS[id].getStartPage();
}

export function getLastPageUrlFor(id: MusicServiceId): string | undefined {
  return SERVICE_PAGE_ACCESSORS[id].getLastPageUrl();
}

export function setLastPageUrlFor(id: MusicServiceId, url: string): void {
  SERVICE_PAGE_ACCESSORS[id].setLastPageUrl(url);
}

