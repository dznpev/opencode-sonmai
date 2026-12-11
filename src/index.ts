import { readFile, stat } from "node:fs/promises"
import { Plugin } from "@opencode/plugin"
import { Sonmai } from "./rpc.ts"
import { checkReadFile, type ReadFileInput } from "./server/read-file.ts"
import { FontLoadError, loadWebFontCss } from "./server/font-css.ts"

export default Plugin.define({
  id: "opencode-sonmai",
  async setup(ctx) {
    await ctx.rpc.register(Sonmai, {
      readFile: async (input, context) => {
        const raw = input as Partial<ReadFileInput>

        let info: { size: number; isFile: boolean }
        try {
          const s = await stat(String(raw.path))
          info = { size: s.size, isFile: s.isFile() }
        } catch {
          return context.error("not_file", "Could not read that path", { path: String(raw.path) })
        }

        const check = checkReadFile(raw, info)
        if (!check.ok) {
          if (check.reason === "too_large") {
            return context.error("too_large", "That file is larger than Sơn Mài will read", {
              path: String(raw.path),
              size: info.size,
              maxBytes: Number(raw.maxBytes),
            })
          }
          if (check.reason === "not_file") {
            return context.error("not_file", "That path is not a file", { path: String(raw.path) })
          }
          return context.error("bad_input", "Invalid read request", { reason: "bad_input" })
        }

        const buf = await readFile(check.path)
        return { dataBase64: buf.toString("base64"), bytes: buf.byteLength }
      },
      loadWebFont: async (input, context) => {
        const { family, weights } = input as { family: string; weights: number[] }
        try {
          return await loadWebFontCss({ family, weights }, fetch)
        } catch (error) {
          if (error instanceof FontLoadError) {
            if (error.code === "not_allowed") {
              return context.error("not_allowed", error.message, { family })
            }
            if (error.code === "too_large") {
              return context.error("too_large", error.message, { bytes: error.bytes ?? 0 })
            }
            return context.error("network", error.message, { message: error.message })
          }
          const message = error instanceof Error ? error.message : String(error)
          return context.error("network", "Could not download that font", { message })
        }
      },
    })
  },
})
