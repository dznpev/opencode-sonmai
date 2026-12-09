import { PRESET_MAX_BYTES } from "../gui/preset.ts"

export interface ReadFileInput {
  path: string
  maxBytes: number
}

export interface ReadFileOutput {
  dataBase64: string
  bytes: number
}

export interface FileStat {
  size: number
  isFile: boolean
}

export type ReadFileCheck =
  | { ok: true; path: string; maxBytes: number }
  | { ok: false; reason: "bad_input" | "not_file" | "too_large" }

/** The largest file this RPC will ever read. Keeps it from becoming a general reader. */
export const READ_FILE_CAP = PRESET_MAX_BYTES

export function checkReadFile(input: unknown, stat: FileStat): ReadFileCheck {
  if (typeof input !== "object" || input === null) return { ok: false, reason: "bad_input" }
  const { path, maxBytes } = input as Partial<ReadFileInput>

  if (typeof path !== "string" || path.length === 0) return { ok: false, reason: "bad_input" }
  if (typeof maxBytes !== "number" || !Number.isFinite(maxBytes) || maxBytes <= 0) {
    return { ok: false, reason: "bad_input" }
  }
  if (maxBytes > READ_FILE_CAP) return { ok: false, reason: "bad_input" }

  if (!stat.isFile) return { ok: false, reason: "not_file" }
  if (stat.size > maxBytes) return { ok: false, reason: "too_large" }

  return { ok: true, path, maxBytes }
}
