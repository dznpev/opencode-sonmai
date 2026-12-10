import type { ThemeFile } from "./theme.ts"
export interface ThemeApplyDeps {
  storage: Pick<Storage, "setItem"> | null
  dispatch: (event: Event) => void
  makeEvent: (type: string, init: StorageEventInit) => Event
}

/**
 * Applies one of our themes by writing the app's own persisted key and then dispatching
 * the `storage` event the app listens for.
 *
 * Why this works: the app subscribes to `window "storage"` for `opencode-theme-id` and
 * applies whatever id it finds. A `storage` event does not fire in the document that
 * wrote it, so the write alone would do nothing until the next restart; dispatching the
 * event makes it apply now. `setItem` makes it stick.
 *
 * Returns false when the storage is unavailable, so the UI can fall back to the
 * Open Appearance button.
 */
export function applyTheme(id: string, deps: ThemeApplyDeps): boolean {
  if (!deps.storage) return false
  try {
    deps.storage.setItem("opencode-theme-id", id)
  } catch {
    return false
  }
  deps.dispatch(deps.makeEvent("storage", { key: "opencode-theme-id", newValue: id }))
  return true
}

/** The colour tokens a preview card needs, from whichever variant form the theme uses. */
export interface ThemePreview {
  background: string
  surface: string
  text: string
  muted: string
  accent: string
  border: string
  add: string
  remove: string
}

function pick(value: string | undefined, fallback: string): string {
  return value && /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : fallback
}

export function previewFor(theme: ThemeFile, mode: "light" | "dark"): ThemePreview {
  const variant = theme[mode]
  const palette = "palette" in variant ? variant.palette : undefined
  const light = mode === "light"
  const background = pick(palette?.neutral, light ? "#f7f7f7" : "#1a1a1a")
  const text = pick(palette?.ink, light ? "#1a1a1a" : "#ededed")
  return {
    background,
    surface: light ? "#ffffff" : "#252525",
    text,
    // A readable mid-tone between background and text, without inventing a token.
    muted: text,
    accent: pick(palette?.primary, light ? "#7a5c00" : "#e0b552"),
    border: light ? "#dcdcdc" : "#333333",
    add: pick(palette?.diffAdd, light ? "#2e7d4f" : "#6fbf8f"),
    remove: pick(palette?.diffDelete, light ? "#a33a3a" : "#e07a7a"),
  }
}
