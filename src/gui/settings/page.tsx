import { usePlugin } from "@opencode/plugin/gui"
import type { Preset } from "../preset.ts"
import type { definition } from "../definition.ts"
import { applyPreset } from "../compose.ts"

export function Page() {
  const ctx = usePlugin<typeof definition>()
  const preset = () => ctx.stores.preset.value as Preset

  const onChange = (patch: Partial<Preset>) => {
    ctx.stores.preset.update((draft) => {
      Object.assign(draft, applyPreset(draft as Preset, patch))
    })
  }

  void preset
  void onChange

  return (
    <ctx.ui.SettingsLayout title={ctx.t("title")}>
      <ctx.ui.SettingsSection title={ctx.t("title")}>{null}</ctx.ui.SettingsSection>
    </ctx.ui.SettingsLayout>
  )
}
