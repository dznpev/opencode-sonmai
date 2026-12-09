import { usePlugin } from "@opencode/plugin/gui"
import type { Preset } from "../preset.ts"
import type { definition } from "../definition.ts"
import { applyPreset } from "../compose.ts"
import { ThemeSection } from "./theme-section.tsx"
import { TypographySection } from "./typography-section.tsx"
import { EffectsSection } from "./effects-section.tsx"
import { CursorSection } from "./cursor-section.tsx"
import { PresetSection } from "./preset-section.tsx"
import { writePreset } from "../compose.ts"

export function Page() {
  const ctx = usePlugin<typeof definition>()
  const preset = () => ctx.stores.preset.value as Preset

  const onChange = (patch: Partial<Preset>) => {
    ctx.stores.preset.update((draft) => {
      writePreset(draft as Preset, patch)
    })
  }

  return (
    <ctx.ui.SettingsLayout title={ctx.t("title")}>
      <ThemeSection />
      <TypographySection preset={preset()} onChange={onChange} />
      <EffectsSection preset={preset()} onChange={onChange} />
      <CursorSection preset={preset()} onChange={onChange} />
      <PresetSection preset={preset()} onChange={onChange} />
    </ctx.ui.SettingsLayout>
  )
}
