import { translate } from "../language.ts"

export type SettingsTab = "theme" | "type" | "effects" | "cursor" | "general"
export type PageSection = "theme" | "typography" | "effects" | "cursor" | "language" | "preset"

export const TAB_IDS: readonly SettingsTab[] = ["theme", "type", "effects", "cursor", "general"]

/** Reuses the section headings where the wording already names the area. */
export const TAB_LABEL_KEYS: Record<SettingsTab, string> = {
  theme: "tab.theme",
  type: "section.typography",
  effects: "section.effects",
  cursor: "section.cursor",
  general: "tab.general",
}

/** The order inside a tab is the order in `Page`; each section appears in exactly one tab. */
export const TAB_SECTIONS: Record<SettingsTab, readonly PageSection[]> = {
  theme: ["theme"],
  type: ["typography"],
  effects: ["effects"],
  cursor: ["cursor"],
  general: ["language", "preset"],
}

export const TAB_STORAGE_KEY = "opencode-sonmai:tab"
export const PAGE_ENTRY_ID = "opencode-sonmai"

export interface EntrySpec {
  readonly id: string
  readonly tab: SettingsTab | null
  readonly titleKey: string
  readonly keywords?: string
}

/**
 * The app indexes these without mounting the page, so every id must be the `data-action`
 * of a real row (`SettingsRow` renders `id` as `data-action`), or search reveals nothing.
 * Keywords carry both languages so a query matches whichever interface language is shown.
 */
export const ENTRY_SPECS: readonly EntrySpec[] = [
  { id: PAGE_ENTRY_ID, tab: null, titleKey: "title" },
  { id: "theme-picker", tab: "theme", titleKey: "theme.choose", keywords: "theme màu color giao diện appearance" },
  { id: "theme-manual", tab: "theme", titleKey: "theme.manualTitle", keywords: "theme appearance giao diện chọn tay" },
  { id: "typography-filters", tab: "type", titleKey: "typography.filters", keywords: "font chữ lọc filter type" },
  { id: "typography-sample", tab: "type", titleKey: "typography.sample", keywords: "font chữ xem trước preview sample" },
  { id: "typography-current", tab: "type", titleKey: "typography.current", keywords: "font chữ đang dùng current" },
  { id: "typography-weight", tab: "type", titleKey: "typography.weight", keywords: "font chữ độ đậm weight" },
  { id: "typography-lineheight", tab: "type", titleKey: "typography.lineHeight", keywords: "font chữ giãn dòng line height" },
  { id: "typography-spacing", tab: "type", titleKey: "typography.letterSpacing", keywords: "chữ giãn letter spacing" },
  { id: "typography-scale", tab: "type", titleKey: "typography.scale", keywords: "cỡ chữ size scale" },
  { id: "effects-enabled", tab: "effects", titleKey: "effects.enabled", keywords: "hiệu ứng bật tắt effects enable" },
  { id: "effects-background", tab: "effects", titleKey: "effects.background", keywords: "nền chuyển động background motion" },
  { id: "effects-speed", tab: "effects", titleKey: "effects.speed", keywords: "tốc độ speed slow normal fast" },
  { id: "effects-motion-tier", tab: "effects", titleKey: "effects.motionTier", keywords: "kiểu chuyển động motion tier subtle standard expressive" },
  {
    id: "effects-background-opacity",
    tab: "effects",
    titleKey: "effects.backgroundOpacity",
    keywords: "độ mờ nền background opacity low medium high",
  },
  { id: "effects-aura", tab: "effects", titleKey: "effects.aura", keywords: "quầng sáng aura glow ambient" },
  { id: "effects-entrance", tab: "effects", titleKey: "effects.entrance", keywords: "tin nhắn xuất hiện entrance message" },
  { id: "effects-hover", tab: "effects", titleKey: "effects.hover", keywords: "rê chuột hover" },
  { id: "effects-panel", tab: "effects", titleKey: "effects.panel", keywords: "bảng chuyển panel transition" },
  { id: "effects-intensity", tab: "effects", titleKey: "effects.intensity", keywords: "cường độ intensity" },
  { id: "cursor-light", tab: "cursor", titleKey: "cursor.light", keywords: "con trỏ đèn sáng pointer light" },
  { id: "cursor-light-size", tab: "cursor", titleKey: "cursor.lightSize", keywords: "con trỏ đèn kích thước pointer light size" },
  { id: "cursor-custom", tab: "cursor", titleKey: "cursor.custom", keywords: "con trỏ tùy chỉnh cursor custom" },
  { id: "cursor-shape", tab: "cursor", titleKey: "cursor.shape", keywords: "con trỏ hình dạng cursor shape" },
  { id: "cursor-trail", tab: "cursor", titleKey: "cursor.trail", keywords: "con trỏ vệt cursor trail" },
  { id: "cursor-trail-count", tab: "cursor", titleKey: "cursor.trailCount", keywords: "con trỏ vệt độ dài trail length" },
  { id: "preset-export", tab: "general", titleKey: "preset.exportTitle", keywords: "preset xuất export chia sẻ share" },
  { id: "preset-import", tab: "general", titleKey: "preset.importTitle", keywords: "preset nhập import" },
  { id: "language", tab: "general", titleKey: "language.title", keywords: "ngôn ngữ language tiếng việt english" },
]

export function tabForEntry(id: string): SettingsTab | null {
  return ENTRY_SPECS.find((spec) => spec.id === id)?.tab ?? null
}

export function searchEntries(language: "en" | "vi"): readonly { id: string; title: string; keywords?: string }[] {
  return ENTRY_SPECS.map((spec) => {
    const entry: { id: string; title: string; keywords?: string } = {
      id: spec.id,
      title: translate(language, spec.titleKey),
    }
    if (spec.keywords) entry.keywords = spec.keywords
    return entry
  })
}

export interface TabStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export function isTab(value: unknown): value is SettingsTab {
  return typeof value === "string" && (TAB_IDS as readonly string[]).includes(value)
}

/** A search target wins: it names the row the user is being taken to, so its tab must show. */
export function initialTab(target: string | undefined, storage: TabStorage | null): SettingsTab {
  const fromTarget = target ? tabForEntry(target) : null
  if (fromTarget) return fromTarget
  try {
    const stored = storage?.getItem(TAB_STORAGE_KEY)
    if (isTab(stored)) return stored
  } catch {
    // Blocked or opaque storage: the page still works, it just forgets the tab.
  }
  return "theme"
}

export function storeTab(storage: TabStorage | null, tab: SettingsTab): void {
  try {
    storage?.setItem(TAB_STORAGE_KEY, tab)
  } catch {
    // Same as above: remembering the tab is a convenience, never a requirement.
  }
}
