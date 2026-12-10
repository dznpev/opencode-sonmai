export interface CachedFont {
  family: string
  weights: readonly number[]
  css: string
  bytes: number
  savedAt: number
}

export interface FontCache {
  get(family: string, weights: readonly number[]): Promise<CachedFont | null>
  put(entry: CachedFont): Promise<void>
}

/** One key per family and weight set, stable across orderings. */
export function cacheKey(family: string, weights: readonly number[]): string {
  const sorted = [...new Set(weights)].sort((a, b) => a - b)
  return `${family}@${sorted.join(";")}`
}

const DB_NAME = "opencode-sonmai"
const STORE = "fonts"

function memoryCache(store: Map<string, CachedFont>): FontCache {
  return {
    async get(family, weights) {
      return store.get(cacheKey(family, weights)) ?? null
    },
    async put(entry) {
      store.set(cacheKey(entry.family, entry.weights), entry)
    },
  }
}

/**
 * IndexedDB-backed cache with an in-memory fallback. Blocked storage (private mode,
 * opaque origin) makes the cache per-session instead of breaking the tab.
 */
export function openFontCache(factory: IDBFactory | undefined): FontCache {
  const memory = new Map<string, CachedFont>()
  if (!factory) return memoryCache(memory)

  let opening: Promise<IDBDatabase> | null = null
  const open = () => {
    opening ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open(DB_NAME, 1)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "key" })
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    return opening
  }

  return {
    async get(family, weights) {
      const key = cacheKey(family, weights)
      try {
        const db = await open()
        const found = await new Promise<CachedFont | null>((resolve) => {
          const request = db.transaction(STORE, "readonly").objectStore(STORE).get(key)
          request.onsuccess = () => resolve((request.result as CachedFont | undefined) ?? null)
          request.onerror = () => resolve(null)
        })
        if (found) return found
      } catch {
        // Fall through to memory.
      }
      return memory.get(key) ?? null
    },
    async put(entry) {
      const key = cacheKey(entry.family, entry.weights)
      memory.set(key, entry)
      try {
        const db = await open()
        await new Promise<void>((resolve) => {
          const tx = db.transaction(STORE, "readwrite")
          tx.objectStore(STORE).put({ ...entry, key })
          tx.oncomplete = () => resolve()
          tx.onerror = () => resolve()
        })
      } catch {
        // The memory copy above is enough for this session.
      }
    },
  }
}
