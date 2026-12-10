import { createSignal, Show } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import { useTranslate } from "./use-translate.ts"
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
  const t = useTranslate(() => props.preset)
  const [pending, setPending] = createSignal<PendingImport | null>(null)
  const [pasted, setPasted] = createSignal("")

  const exportPreset = async () => {
    const content = JSON.stringify(props.preset, null, 2)
    await ctx.system.save({ name: "sonmai-preset.json", content })
  }

  const accept = (text: string) => {
    const result = parsePresetJson(text)
    if (!result.ok) {
      ctx.toast.show({ title: t("preset.importFailed"), description: result.error, variant: "error" })
      return
    }
    setPending({ value: result.value, warnings: result.warnings })
  }

  const pick = async () => {
    if (!ctx.desktop) {
      ctx.toast.show({ title: t("preset.desktopOnly"), variant: "error" })
      return
    }
    const [path] = await ctx.desktop.pick({ extensions: ["json"], title: t("preset.pickTitle") })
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
        title: t("preset.importFailed"),
        description: detail || t("preset.importFailedDetail"),
        variant: "error",
      })
      return
    }

    try {
      const binary = atob(res.dataBase64)
      const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
      accept(new TextDecoder().decode(bytes))
    } catch {
      ctx.toast.show({ title: t("preset.importFailed"), description: t("preset.importFailedDetail"), variant: "error" })
    }
  }

  const apply = () => {
    const p = pending()
    if (!p) return
    props.onChange(p.value)
    setPending(null)
    ctx.toast.show({ title: t("preset.applied"), variant: "success" })
  }

  const selectedTheme = () => {
    try {
      return window.localStorage.getItem("opencode-theme-id")
    } catch {
      return null
    }
  }

  return (
    <ctx.ui.SettingsSection title={t("section.preset")}>
      <ctx.ui.SettingsRow id="preset-export" title={t("preset.exportTitle")} description={t("preset.exportBody")}>
        <ctx.ui.Button onClick={() => void exportPreset()}>{t("preset.export")}</ctx.ui.Button>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="preset-import" title={t("preset.importTitle")} description={t("preset.importBody")}>
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <Show when={ctx.desktop}>
            <ctx.ui.Button onClick={() => void pick()}>{t("preset.chooseFile")}</ctx.ui.Button>
          </Show>
          <Show when={!ctx.desktop}>
            <ctx.ui.TextInput
              label={t("preset.pasteLabel")}
              value={pasted()}
              onInput={setPasted}
              placeholder='{"version":1}'
            />
            <ctx.ui.Button onClick={() => accept(pasted())}>{t("preset.parse")}</ctx.ui.Button>
          </Show>
        </div>
      </ctx.ui.SettingsRow>

      <Show when={pending()}>
        {(p) => (
          <ctx.ui.SettingsRow id="preset-pending" title={t("preset.summaryTitle")} description={p().value.name}>
            <div style={{ display: "flex", "flex-direction": "column", gap: "6px", "align-items": "flex-end" }}>
              <Show when={p().warnings.length > 0}>
                <span style={{ "font-size": "12px", opacity: 0.7 }}>
                  {t("preset.warnings", { count: p().warnings.length })}
                </span>
              </Show>
              <Show when={p().value.recommends.theme}>
                {(rec) => (
                  <Show when={selectedTheme() !== rec()}>
                    <div style={{ display: "flex", gap: "6px", "align-items": "center" }}>
                      <span style={{ "font-size": "12px", opacity: 0.7 }}>
                        {t("preset.recommendsTheme", { name: rec() })}
                      </span>
                      <ctx.ui.Button size="small" variant="ghost" onClick={() => ctx.layout.settings("appearance")}>
                        {t("theme.openAppearance")}
                      </ctx.ui.Button>
                    </div>
                  </Show>
                )}
              </Show>
              <div style={{ display: "flex", gap: "6px" }}>
                <ctx.ui.Button size="small" variant="ghost" onClick={() => setPending(null)}>
                  {t("preset.cancel")}
                </ctx.ui.Button>
                <ctx.ui.Button size="small" variant="contrast" onClick={apply}>
                  {t("preset.apply")}
                </ctx.ui.Button>
              </div>
            </div>
          </ctx.ui.SettingsRow>
        )}
      </Show>
    </ctx.ui.SettingsSection>
  )
}
