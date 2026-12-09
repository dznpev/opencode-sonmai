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
    id: "inter",
    label: "Inter",
    stack: "Inter, system-ui, sans-serif",
    role: "ui",
    vietnamese: true,
    mono: false,
    note: "Trung tính, dễ đọc ở cỡ nhỏ. Bản mới hỗ trợ tiếng Việt đầy đủ.",
  },
  {
    id: "be-vietnam-pro",
    label: "Be Vietnam Pro",
    stack: '"Be Vietnam Pro", system-ui, sans-serif',
    role: "ui",
    vietnamese: true,
    mono: false,
    note: "Thiết kế cho tiếng Việt: dấu thanh cân bằng, không bị lệch dòng.",
  },
  {
    id: "ibm-plex-sans",
    label: "IBM Plex Sans",
    stack: '"IBM Plex Sans", system-ui, sans-serif',
    role: "ui",
    vietnamese: true,
    mono: false,
    note: "Hơi kỹ thuật, dấu tiếng Việt rõ ràng.",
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
    id: "cascadia-code",
    label: "Cascadia Code",
    stack: '"Cascadia Code", ui-monospace, monospace',
    role: "code",
    vietnamese: false,
    mono: true,
    note: "Có sẵn trên Windows 11. Dấu tiếng Việt chưa được kiểm chứng đầy đủ.",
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
    id: "source-code-pro",
    label: "Source Code Pro",
    stack: '"Source Code Pro", ui-monospace, monospace',
    role: "code",
    vietnamese: false,
    mono: true,
    note: "Rất dễ đọc nhưng thiếu một số dấu tiếng Việt ở bản cũ.",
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
