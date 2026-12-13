// Browser localStorage + in-memory fallback implementation of MMKVLoader for development web previews.
const memoryBacking = new Map<string, string>();

interface WebStorageApi {
  length: number;
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  key: (index: number) => string | null;
}

const getLocalStorage = (): WebStorageApi | null => {
  try {
    const win = (globalThis as {window?: {localStorage?: WebStorageApi}}).window;
    return win?.localStorage ?? null;
  } catch {
    return null;
  }
};

function readRaw(storageKey: string): string | undefined {
  const ls = getLocalStorage();
  if (ls) {
    try {
      const value = ls.getItem(storageKey);
      return value === null ? undefined : value;
    } catch {
      // Fall through to in-memory map if storage is blocked/full.
    }
  }
  return memoryBacking.get(storageKey);
}

function writeRaw(storageKey: string, value: string): void {
  memoryBacking.set(storageKey, value);
  const ls = getLocalStorage();
  if (ls) {
    try {
      ls.setItem(storageKey, value);
    } catch {
      // Ignore quota or private mode errors cleanly in dev preview.
    }
  }
}

function deleteRaw(storageKey: string): void {
  memoryBacking.delete(storageKey);
  const ls = getLocalStorage();
  if (ls) {
    try {
      ls.removeItem(storageKey);
    } catch {
      // Ignore storage access errors.
    }
  }
}

function listRawKeys(prefix: string): string[] {
  const keys = new Set<string>();
  for (const key of memoryBacking.keys()) {
    if (key.startsWith(prefix)) {
      keys.add(key.slice(prefix.length));
    }
  }
  const ls = getLocalStorage();
  if (ls) {
    try {
      for (let i = 0; i < ls.length; i++) {
        const key = ls.key(i);
        if (key && key.startsWith(prefix)) {
          keys.add(key.slice(prefix.length));
        }
      }
    } catch {
      // Ignore storage enumeration errors.
    }
  }
  return Array.from(keys);
}

class WebMMKVInstance {
  private readonly prefix: string;

  constructor(instanceId: string) {
    this.prefix = `cinewave:mmkv:${instanceId}:`;
  }

  private fullKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  getString(key: string): string | undefined {
    const raw = readRaw(this.fullKey(key));
    if (raw === undefined) return undefined;
    if (raw.startsWith('__b:') || raw.startsWith('__n:')) {
      return raw.slice(4);
    }
    return raw;
  }

  setString(key: string, value: string): void {
    writeRaw(this.fullKey(key), String(value));
  }

  getBool(key: string): boolean | undefined {
    const raw = readRaw(this.fullKey(key));
    if (raw === undefined) return undefined;
    if (raw === '__b:true' || raw === 'true') return true;
    if (raw === '__b:false' || raw === 'false') return false;
    return undefined;
  }

  setBool(key: string, value: boolean): void {
    writeRaw(this.fullKey(key), value ? '__b:true' : '__b:false');
  }

  getInt(key: string): number | undefined {
    const raw = readRaw(this.fullKey(key));
    if (raw === undefined) return undefined;
    const text = raw.startsWith('__n:') ? raw.slice(4) : raw;
    const num = Number(text);
    return Number.isFinite(num) ? num : undefined;
  }

  setInt(key: string, value: number): void {
    writeRaw(this.fullKey(key), `__n:${String(value)}`);
  }

  getArray<T = unknown>(key: string): T[] | undefined {
    const raw = this.getString(key);
    if (!raw) return undefined;
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : undefined;
    } catch {
      return undefined;
    }
  }

  setArray<T = unknown>(key: string, value: T[]): void {
    this.setString(key, JSON.stringify(value));
  }

  getMap<T = Record<string, unknown>>(key: string): T | undefined {
    const raw = this.getString(key);
    if (!raw) return undefined;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as T) : undefined;
    } catch {
      return undefined;
    }
  }

  setMap(key: string, value: Record<string, unknown>): void {
    this.setString(key, JSON.stringify(value));
  }

  getItem(key: string): string | null {
    return this.getString(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.setString(key, value);
  }

  removeItem(key: string): void {
    deleteRaw(this.fullKey(key));
  }

  clearStore(): void {
    for (const key of listRawKeys(this.prefix)) {
      deleteRaw(this.fullKey(key));
    }
  }

  indexer = {
    hasKey: (key: string): boolean => readRaw(this.fullKey(key)) !== undefined,
    getKeys: async (): Promise<string[]> => listRawKeys(this.prefix),
    strings: {
      getKeys: async (): Promise<string[]> => listRawKeys(this.prefix),
    },
  };
}

export class MMKVLoader {
  private instanceId = 'default';

  withInstanceID(id: string): this {
    if (id) {
      this.instanceId = id;
    }
    return this;
  }

  withEncryption(): this {
    return this;
  }

  initialize(): WebMMKVInstance {
    return new WebMMKVInstance(this.instanceId);
  }
}

export default {MMKVLoader};
