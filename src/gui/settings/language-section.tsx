import { usePlugin } from "@opencode/plugin/gui"
import { useTranslate } from "./use-translate.ts"
import type { definition } from "../definition.ts"
import type { LanguagePreference, Preset } from "../preset.ts"

const OPTIONS: readonly { value: LanguagePreference; key: string }[] = [
  { value: "auto", key: "language.auto" },
  { value: "en", key: "language.en" },
  { value: "vi", key: "language.vi" },
]

export function LanguageSection(props: { preset: Preset; onChange: (patch: Partial<Preset>) => void }) {
  const ctx = usePlugin<typeof definition>()
  const t = useTranslate(() => props.preset)

  return (
    <ctx.ui.SettingsSection title={t("section.language")}>
      <ctx.ui.SettingsRow id="language" title={t("language.title")} description={t("language.note")}>
        <ctx.ui.Select
          label={t("language.title")}
          options={OPTIONS.map((o) => ({ value: o.value, label: t(o.key) }))}
          value={props.preset.language}
          onChange={(value) => props.onChange({ language: value })}
        />
      </ctx.ui.SettingsRow>
    </ctx.ui.SettingsSection>
  )
}
