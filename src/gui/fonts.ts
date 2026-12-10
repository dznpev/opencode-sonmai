export type FontRole = "ui" | "code" | "terminal"

export interface FontEntry {
  id: string
  label: string
  stack: string
  role: FontRole
  vietnamese: boolean
  mono: boolean
  note: string
}

export interface FontFilter {
  vietnamese: boolean
  mono: boolean
  query: string
}

export const VI_SAMPLE = "Đặng Thuỳ Trâm — ắằẳẵặ ụỷỹỵ ơ ư ổ ộ"
export const CODE_SAMPLE = "const answer = 42 // tổng của 6 và 7"

/**
 * Ordered so that families shipping with the operating system come first. The list is
 * filtered at runtime against the fonts that are actually installed, so an entry the
 * user does not have is labelled rather than silently falling back.
 */
export const FONTS: readonly FontEntry[] = [
  {
    id: "system-ui",
    label: "System UI",
    stack: "system-ui, -apple-system, Segoe UI, sans-serif",
    role: "ui",
    vietnamese: true,
    mono: false,
    note: "Mặc định của hệ điều hành. Luôn có, luôn đúng dấu.",
  },
  {
    id: "segoe-ui",
    label: "Segoe UI",
    stack: '"Segoe UI", system-ui, sans-serif',
    role: "ui",
    vietnamese: true,
    mono: false,
    note: "Có sẵn trên Windows. Dấu tiếng Việt đầy đủ.",
  },
  {
    id: "tahoma",
    label: "Tahoma",
    stack: "Tahoma, system-ui, sans-serif",
    role: "ui",
    vietnamese: true,
    mono: false,
    note: "Có sẵn trên Windows, chữ hẹp, dấu rõ.",
  },
  {
    id: "verdana",
    label: "Verdana",
    stack: "Verdana, system-ui, sans-serif",
    role: "ui",
    vietnamese: true,
    mono: false,
    note: "Có sẵn trên Windows, rộng và dễ đọc ở cỡ nhỏ.",
  },
  {
    id: "inter",
    label: "Inter",
    stack: 'Inter, system-ui, sans-serif',
    role: "ui",
    vietnamese: true,
    mono: false,
    note: "Trung tính, giao diện mặc định của OpenCode dùng font này.",
  },
  {
    id: "be-vietnam-pro",
    label: "Be Vietnam Pro",
    stack: '"Be Vietnam Pro", system-ui, sans-serif',
    role: "ui",
    vietnamese: true,
    mono: false,
    note: "Thiết kế cho tiếng Việt: dấu thanh cân bằng, không lệch dòng.",
  },
  {
    id: "consolas",
    label: "Consolas",
    stack: "Consolas, ui-monospace, monospace",
    role: "code",
    vietnamese: true,
    mono: true,
    note: "Có sẵn trên Windows. Dấu tiếng Việt ổn.",
  },
  {
    id: "cascadia-code",
    label: "Cascadia Code",
    stack: '"Cascadia Code", ui-monospace, monospace',
    role: "code",
    vietnamese: false,
    mono: true,
    note: "Có sẵn trên Windows 11. Dấu tiếng Việt chưa được kiểm chứng đầy đủ.",
  },
  {
    id: "cascadia-mono",
    label: "Cascadia Mono",
    stack: '"Cascadia Mono", ui-monospace, monospace',
    role: "code",
    vietnamese: false,
    mono: true,
    note: "Như Cascadia Code nhưng không có ligature.",
  },
  {
    id: "jetbrains-mono",
    label: "JetBrains Mono",
    stack: '"JetBrains Mono", ui-monospace, monospace',
    role: "code",
    vietnamese: true,
    mono: true,
    note: "Cao chữ lớn, ligature đẹp. Hỗ trợ tiếng Việt tốt.",
  },
  {
    id: "fira-code",
    label: "Fira Code",
    stack: '"Fira Code", ui-monospace, monospace',
    role: "code",
    vietnamese: true,
    mono: true,
    note: "Ligature phổ biến nhất. Dấu tiếng Việt ổn.",
  },
  {
    id: "ibm-plex-mono",
    label: "IBM Plex Mono",
    stack: '"IBM Plex Mono", ui-monospace, monospace',
    role: "code",
    vietnamese: true,
    mono: true,
    note: "Cân bằng, dấu tiếng Việt rõ.",
  },
  {
    id: "openmono",
    label: "OpenMono",
    stack: 'OpenMono, ui-monospace, monospace',
    role: "terminal",
    vietnamese: true,
    mono: true,
    note: "Font terminal mặc định của OpenCode, có icon Nerd Font.",
  },
  {
    id: "terminal-mono",
    label: "Terminal mono",
    stack: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
    role: "terminal",
    vietnamese: true,
    mono: true,
    note: "Chuỗi font terminal an toàn trên mọi hệ điều hành.",
  },
]

export function filterFonts(fonts: readonly FontEntry[], filter: FontFilter): FontEntry[] {
  const q = filter.query.trim().toLowerCase()
  return fonts.filter((f) => {
    if (filter.vietnamese && !f.vietnamese) return false
    if (filter.mono && !f.mono) return false
    if (q.length > 0 && !`${f.label} ${f.stack}`.toLowerCase().includes(q)) return false
    return true
  })
}
