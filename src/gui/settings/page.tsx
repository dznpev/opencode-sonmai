import { usePlugin } from "@opencode/plugin/gui"
import type { Preset } from "../preset.ts"
import type { definition } from "../definition.ts"
import { applyPreset } from "../compose.ts"
import { ThemeSection } from "./theme-section.tsx"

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
      <ThemeSection />
    </ctx.ui.SettingsLayout>
  )
}
