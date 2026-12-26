/** Small per-viewer preferences. Storage may be unavailable, so every access is guarded. */
export function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(`playbook.${key}`); return v === null ? fallback : (JSON.parse(v) as T) } catch { return fallback }
}
export function save(key: string, value: unknown) {
  try { localStorage.setItem(`playbook.${key}`, JSON.stringify(value)) } catch { /* private mode */ }
}
