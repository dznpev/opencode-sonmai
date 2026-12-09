import { createSignal, Show } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import { Sonmai } from "../../rpc.ts"
import type { definition } from "../definition.ts"
import { PRESET_MAX_BYTES, parsePresetJson, type Preset } from "../preset.ts"

interface PendingImport {
  value: Preset
  warnings: string[]
}

/** The app's RPC rejects with a tagged error; pull out the readable part. */
function describeError(err: unknown): string {
  if (typeof err === "string") return err
  if (err && typeof err === "object") {
    const anyErr = err as { message?: unknown; _tag?: unknown; data?: unknown }
    if (typeof anyErr.message === "string" && anyErr.message.length > 0) return anyErr.message
    if (typeof anyErr._tag === "string") return anyErr._tag
  }
  try {
    const s = JSON.stringify(err)
    return s && s !== "{}" ? s : ""
  } catch {
    return ""
  }
}

export function PresetSection(props: { preset: Preset; onChange: (patch: Partial<Preset>) => void }) {
  const ctx = usePlugin<typeof definition>()
  const [pending, setPending] = createSignal<PendingImport | null>(null)
  const [pasted, setPasted] = createSignal("")

  const exportPreset = async () => {
    const content = JSON.stringify(props.preset, null, 2)
    await ctx.system.save({ name: "sonmai-preset.json", content })
  }

  const accept = (text: string) => {
    const result = parsePresetJson(text)
    if (!result.ok) {
      ctx.toast.show({ title: ctx.t("preset.importFailed"), description: result.error, variant: "error" })
      return
    }
    setPending({ value: result.value, warnings: result.warnings })
  }

  const pick = async () => {
    if (!ctx.desktop) {
      ctx.toast.show({ title: ctx.t("preset.desktopOnly"), variant: "error" })
      return
    }
    const [path] = await ctx.desktop.pick({ extensions: ["json"], title: ctx.t("preset.pickTitle") })
    if (!path) return

    let res: { dataBase64: string; bytes: number }
    try {
      res = (await ctx.client.rpc(Sonmai).readFile({ path, maxBytes: PRESET_MAX_BYTES })) as {
        dataBase64: string
        bytes: number
      }
    } catch (err) {
      const detail = describeError(err)
      ctx.toast.show({
        title: ctx.t("preset.importFailed"),
        description: detail || ctx.t("preset.importFailedDetail"),
        variant: "error",
      })
      return
    }

    try {
      const binary = atob(res.dataBase64)
      const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
      accept(new TextDecoder().decode(bytes))
    } catch {
      ctx.toast.show({ title: ctx.t("preset.importFailed"), description: ctx.t("preset.importFailedDetail"), variant: "error" })
    }
  }

  const apply = () => {
    const p = pending()
    if (!p) return
    props.onChange(p.value)
    setPending(null)
    ctx.toast.show({ title: ctx.t("preset.applied"), variant: "success" })
  }

  const selectedTheme = () => {
    try {
      return window.localStorage.getItem("opencode-theme-id")
    } catch {
      return null
    }
  }

  return (
    <ctx.ui.SettingsSection title={ctx.t("section.preset")}>
      <ctx.ui.SettingsRow id="preset-export" title={ctx.t("preset.exportTitle")} description={ctx.t("preset.exportBody")}>
        <ctx.ui.Button onClick={() => void exportPreset()}>{ctx.t("preset.export")}</ctx.ui.Button>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="preset-import" title={ctx.t("preset.importTitle")} description={ctx.t("preset.importBody")}>
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <Show when={ctx.desktop}>
            <ctx.ui.Button onClick={() => void pick()}>{ctx.t("preset.chooseFile")}</ctx.ui.Button>
          </Show>
          <Show when={!ctx.desktop}>
            <ctx.ui.TextInput
              label={ctx.t("preset.pasteLabel")}
              value={pasted()}
              onInput={setPasted}
              placeholder='{"version":1}'
            />
            <ctx.ui.Button onClick={() => accept(pasted())}>{ctx.t("preset.parse")}</ctx.ui.Button>
          </Show>
        </div>
      </ctx.ui.SettingsRow>

      <Show when={pending()}>
        {(p) => (
          <ctx.ui.SettingsRow id="preset-pending" title={ctx.t("preset.summaryTitle")} description={p().value.name}>
            <div style={{ display: "flex", "flex-direction": "column", gap: "6px", "align-items": "flex-end" }}>
              <Show when={p().warnings.length > 0}>
                <span style={{ "font-size": "12px", opacity: 0.7 }}>
                  {ctx.t("preset.warnings", { count: p().warnings.length })}
                </span>
              </Show>
              <Show when={p().value.recommends.theme}>
                {(rec) => (
                  <Show when={selectedTheme() !== rec()}>
                    <div style={{ display: "flex", gap: "6px", "align-items": "center" }}>
                      <span style={{ "font-size": "12px", opacity: 0.7 }}>
                        {ctx.t("preset.recommendsTheme", { name: rec() })}
                      </span>
                      <ctx.ui.Button size="small" variant="ghost" onClick={() => ctx.layout.settings("appearance")}>
                        {ctx.t("theme.openAppearance")}
                      </ctx.ui.Button>
                    </div>
                  </Show>
                )}
              </Show>
              <div style={{ display: "flex", gap: "6px" }}>
                <ctx.ui.Button size="small" variant="ghost" onClick={() => setPending(null)}>
                  {ctx.t("preset.cancel")}
                </ctx.ui.Button>
                <ctx.ui.Button size="small" variant="contrast" onClick={apply}>
                  {ctx.t("preset.apply")}
                </ctx.ui.Button>
              </div>
            </div>
          </ctx.ui.SettingsRow>
        )}
      </Show>
    </ctx.ui.SettingsSection>
  )
}
