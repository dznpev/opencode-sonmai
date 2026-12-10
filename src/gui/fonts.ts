export type FontRole = "ui" | "code" | "terminal"
export type FontOrigin = "system" | "google" | "either"

export interface FontNote {
  en: string
  vi: string
}

export interface FontEntry {
  id: string
  label: string
  stack: string
  role: FontRole
  vietnamese: boolean
  mono: boolean
  origin: FontOrigin
  /** The exact Google Fonts family name, for a download. */
  googleFamily?: string
  /** The font's own page, for a system install. */
  pageUrl?: string
  /** Weights requested when downloading. */
  weights?: readonly number[]
  note: FontNote
}

export const VI_SAMPLE = "Đặng Thuỳ Trâm — ắằẳẵặ ụỷỹỵ ơ ư ổ ộ"
export const CODE_SAMPLE = "const answer = 42 // tổng của 6 và 7"

const GOOGLE_WEIGHTS = [400, 500, 700] as const

/**
 * System families come first, then the curated Google Fonts set. Each entry names its
 * origin: `system` cannot be downloaded, `either` prefers a system copy, `google` is
 * downloaded on demand. Vietnamese support was checked against Google Fonts metadata;
 * Fira Code is the only entry without a Vietnamese subset.
 */
export const FONTS: readonly FontEntry[] = [
  {
    id: "system-ui",
    label: "System UI",
    stack: "system-ui, -apple-system, Segoe UI, sans-serif",
    role: "ui",
    vietnamese: true,
    mono: false,
    origin: "system",
    note: {
      en: "The operating system's own UI font. Always present, always has the right glyphs.",
      vi: "Font giao diện của hệ điều hành. Luôn có, luôn đủ dấu.",
    },
  },
  {
    id: "segoe-ui",
    label: "Segoe UI",
    stack: '"Segoe UI", system-ui, sans-serif',
    role: "ui",
    vietnamese: true,
    mono: false,
    origin: "system",
    note: { en: "Ships with Windows. Full Vietnamese.", vi: "Có sẵn trên Windows. Đủ dấu tiếng Việt." },
  },
  {
    id: "tahoma",
    label: "Tahoma",
    stack: "Tahoma, system-ui, sans-serif",
    role: "ui",
    vietnamese: true,
    mono: false,
    origin: "system",
    note: { en: "Ships with Windows. Narrow, clear diacritics.", vi: "Có sẵn trên Windows. Chữ hẹp, dấu rõ." },
  },
  {
    id: "verdana",
    label: "Verdana",
    stack: "Verdana, system-ui, sans-serif",
    role: "ui",
    vietnamese: true,
    mono: false,
    origin: "system",
    note: {
      en: "Ships with Windows. Wide and readable at small sizes.",
      vi: "Có sẵn trên Windows. Rộng, dễ đọc ở cỡ nhỏ.",
    },
  },
  {
    id: "inter",
    label: "Inter",
    stack: "Inter, system-ui, sans-serif",
    role: "ui",
    vietnamese: true,
    mono: false,
    origin: "google",
    googleFamily: "Inter",
    pageUrl: "https://fonts.google.com/specimen/Inter",
    weights: GOOGLE_WEIGHTS,
    note: {
      en: "Neutral UI face and the app's default. Full Vietnamese.",
      vi: "Trung tính, mặc định của app. Đủ dấu tiếng Việt.",
    },
  },
  {
    id: "be-vietnam-pro",
    label: "Be Vietnam Pro",
    stack: '"Be Vietnam Pro", system-ui, sans-serif',
    role: "ui",
    vietnamese: true,
    mono: false,
    origin: "google",
    googleFamily: "Be Vietnam Pro",
    pageUrl: "https://fonts.google.com/specimen/Be+Vietnam+Pro",
    weights: GOOGLE_WEIGHTS,
    note: {
      en: "Designed for Vietnamese: balanced marks, even lines.",
      vi: "Thiết kế cho tiếng Việt: dấu cân bằng, không lệch dòng.",
    },
  },
  {
    id: "noto-sans",
    label: "Noto Sans",
    stack: '"Noto Sans", system-ui, sans-serif',
    role: "ui",
    vietnamese: true,
    mono: false,
    origin: "google",
    googleFamily: "Noto Sans",
    pageUrl: "https://fonts.google.com/specimen/Noto+Sans",
    weights: GOOGLE_WEIGHTS,
    note: { en: "Broad language coverage with a Vietnamese subset.", vi: "Phủ nhiều ngôn ngữ, có subset tiếng Việt." },
  },
  {
    id: "source-sans-3",
    label: "Source Sans 3",
    stack: '"Source Sans 3", system-ui, sans-serif',
    role: "ui",
    vietnamese: true,
    mono: false,
    origin: "google",
    googleFamily: "Source Sans 3",
    pageUrl: "https://fonts.google.com/specimen/Source+Sans+3",
    weights: GOOGLE_WEIGHTS,
    note: { en: "Clean UI face with full Vietnamese support.", vi: "Giao diện sạch, hỗ trợ đầy đủ tiếng Việt." },
  },
  {
    id: "open-sans",
    label: "Open Sans",
    stack: '"Open Sans", system-ui, sans-serif',
    role: "ui",
    vietnamese: true,
    mono: false,
    origin: "google",
    googleFamily: "Open Sans",
    pageUrl: "https://fonts.google.com/specimen/Open+Sans",
    weights: GOOGLE_WEIGHTS,
    note: { en: "Friendly and highly legible; Vietnamese included.", vi: "Thân thiện, dễ đọc; có tiếng Việt." },
  },
  {
    id: "roboto",
    label: "Roboto",
    stack: "Roboto, system-ui, sans-serif",
    role: "ui",
    vietnamese: true,
    mono: false,
    origin: "google",
    googleFamily: "Roboto",
    pageUrl: "https://fonts.google.com/specimen/Roboto",
    weights: GOOGLE_WEIGHTS,
    note: {
      en: "Google's neutral UI face; Vietnamese included.",
      vi: "Font giao diện trung tính của Google; có tiếng Việt.",
    },
  },
  {
    id: "nunito-sans",
    label: "Nunito Sans",
    stack: '"Nunito Sans", system-ui, sans-serif',
    role: "ui",
    vietnamese: true,
    mono: false,
    origin: "google",
    googleFamily: "Nunito Sans",
    pageUrl: "https://fonts.google.com/specimen/Nunito+Sans",
    weights: GOOGLE_WEIGHTS,
    note: { en: "Rounded and friendly; Vietnamese included.", vi: "Bo tròn, thân thiện; có tiếng Việt." },
  },

  {
    id: "consolas",
    label: "Consolas",
    stack: "Consolas, ui-monospace, monospace",
    role: "code",
    vietnamese: true,
    mono: true,
    origin: "system",
    note: {
      en: "Ships with Windows. Vietnamese diacritics hold up.",
      vi: "Có sẵn trên Windows. Dấu tiếng Việt ổn.",
    },
  },
  {
    id: "cascadia-code",
    label: "Cascadia Code",
    stack: '"Cascadia Code", ui-monospace, monospace',
    role: "code",
    vietnamese: true,
    mono: true,
    origin: "either",
    googleFamily: "Cascadia Code",
    pageUrl: "https://fonts.google.com/specimen/Cascadia+Code",
    weights: GOOGLE_WEIGHTS,
    note: {
      en: "Windows 11's coding font with ligatures. Downloadable if missing.",
      vi: "Font code của Windows 11, có ligature. Tải được nếu máy chưa có.",
    },
  },
  {
    id: "cascadia-mono",
    label: "Cascadia Mono",
    stack: '"Cascadia Mono", ui-monospace, monospace',
    role: "code",
    vietnamese: true,
    mono: true,
    origin: "either",
    googleFamily: "Cascadia Mono",
    pageUrl: "https://fonts.google.com/specimen/Cascadia+Mono",
    weights: GOOGLE_WEIGHTS,
    note: {
      en: "Cascadia without ligatures. Downloadable if missing.",
      vi: "Cascadia không ligature. Tải được nếu máy chưa có.",
    },
  },
  {
    id: "jetbrains-mono",
    label: "JetBrains Mono",
    stack: '"JetBrains Mono", ui-monospace, monospace',
    role: "code",
    vietnamese: true,
    mono: true,
    origin: "google",
    googleFamily: "JetBrains Mono",
    pageUrl: "https://fonts.google.com/specimen/JetBrains+Mono",
    weights: GOOGLE_WEIGHTS,
    note: {
      en: "Tall x-height, ligatures, full Vietnamese.",
      vi: "Cao chữ, ligature, đủ tiếng Việt.",
    },
  },
  {
    id: "ibm-plex-mono",
    label: "IBM Plex Mono",
    stack: '"IBM Plex Mono", ui-monospace, monospace',
    role: "code",
    vietnamese: true,
    mono: true,
    origin: "google",
    googleFamily: "IBM Plex Mono",
    pageUrl: "https://fonts.google.com/specimen/IBM+Plex+Mono",
    weights: GOOGLE_WEIGHTS,
    note: { en: "Balanced mono with clear Vietnamese marks.", vi: "Mono cân bằng, dấu tiếng Việt rõ." },
  },
  {
    id: "source-code-pro",
    label: "Source Code Pro",
    stack: '"Source Code Pro", ui-monospace, monospace',
    role: "code",
    vietnamese: true,
    mono: true,
    origin: "google",
    googleFamily: "Source Code Pro",
    pageUrl: "https://fonts.google.com/specimen/Source+Code+Pro",
    weights: GOOGLE_WEIGHTS,
    note: { en: "Adobe's coding face; Vietnamese included.", vi: "Font code của Adobe; có tiếng Việt." },
  },
  {
    id: "roboto-mono",
    label: "Roboto Mono",
    stack: '"Roboto Mono", ui-monospace, monospace',
    role: "code",
    vietnamese: true,
    mono: true,
    origin: "google",
    googleFamily: "Roboto Mono",
    pageUrl: "https://fonts.google.com/specimen/Roboto+Mono",
    weights: GOOGLE_WEIGHTS,
    note: { en: "Neutral, wide mono; Vietnamese included.", vi: "Mono trung tính, rộng; có tiếng Việt." },
  },
  {
    id: "inconsolata",
    label: "Inconsolata",
    stack: "Inconsolata, ui-monospace, monospace",
    role: "code",
    vietnamese: true,
    mono: true,
    origin: "google",
    googleFamily: "Inconsolata",
    pageUrl: "https://fonts.google.com/specimen/Inconsolata",
    weights: GOOGLE_WEIGHTS,
    note: { en: "Humanist mono with Vietnamese support.", vi: "Mono humanist, có tiếng Việt." },
  },
  {
    id: "fira-code",
    label: "Fira Code",
    stack: '"Fira Code", ui-monospace, monospace',
    role: "code",
    vietnamese: false,
    mono: true,
    origin: "google",
    googleFamily: "Fira Code",
    pageUrl: "https://fonts.google.com/specimen/Fira+Code",
    weights: GOOGLE_WEIGHTS,
    note: {
      en: "Popular ligatures, but no Vietnamese subset.",
      vi: "Ligature phổ biến, nhưng không có subset tiếng Việt.",
    },
  },

  {
    id: "openmono",
    label: "OpenMono",
    stack: "OpenMono, ui-monospace, monospace",
    role: "terminal",
    vietnamese: true,
    mono: true,
    origin: "system",
    note: {
      en: "OpenCode's terminal font, with Nerd Font icons.",
      vi: "Font terminal mặc định của OpenCode, có icon Nerd Font.",
    },
  },
  {
    id: "terminal-mono",
    label: "Terminal mono",
    stack: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
    role: "terminal",
    vietnamese: true,
    mono: true,
    origin: "system",
    note: {
      en: "A safe terminal stack on every OS.",
      vi: "Chuỗi font terminal an toàn trên mọi hệ điều hành.",
    },
  },
]

export function fontsForRole(role: FontRole): FontEntry[] {
  return FONTS.filter((entry) => entry.role === role)
}

/** A downloadable entry always has the three fields a download needs. */
export function downloadable(
  entry: FontEntry,
): entry is FontEntry & { googleFamily: string; pageUrl: string; weights: readonly number[] } {
  return (
    entry.googleFamily !== undefined &&
    entry.pageUrl !== undefined &&
    entry.weights !== undefined &&
    entry.weights.length > 0
  )
}

/** The first family in a CSS stack, without quotes. */
function firstFamily(stack: string | null): string | null {
  if (!stack) return null
  const first = stack.split(",")[0]?.trim().replace(/^["']|["']$/g, "")
  return first && first.length > 0 ? first : null
}

/** The web font a stored stack refers to, so it can be restored at startup. */
export function webFontForStack(stack: string | null): FontEntry | null {
  const family = firstFamily(stack)
  if (!family) return null
  const wanted = family.toLowerCase()
  return FONTS.find((entry) => entry.googleFamily?.toLowerCase() === wanted) ?? null
}

export interface FontFilter {
  status: "all" | "available" | "missing"
  language: "all" | "vi" | "no-vi"
  query: string
}

export function filterFonts(
  fonts: readonly FontEntry[],
  filter: FontFilter,
  isAvailable: (entry: FontEntry) => boolean,
): FontEntry[] {
  const q = filter.query.trim().toLowerCase()
  return fonts.filter((entry) => {
    if (filter.status === "available" && !isAvailable(entry)) return false
    if (filter.status === "missing" && isAvailable(entry)) return false
    if (filter.language === "vi" && !entry.vietnamese) return false
    if (filter.language === "no-vi" && entry.vietnamese) return false
    if (q.length > 0 && !`${entry.label} ${entry.stack}`.toLowerCase().includes(q)) return false
    return true
  })
}

/** The scratch sample shown in every preview until the user types their own. */
export function defaultSample(language: "en" | "vi"): string {
  return language === "vi"
    ? "Đặng Thuỳ Trâm — The quick brown fox 0123"
    : "The quick brown fox — 0123 AaBbCc"
}
