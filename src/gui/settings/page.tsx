import { createEffect, createSignal, For } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import type { Preset } from "../preset.ts"
import type { definition } from "../definition.ts"
import { writePreset } from "../compose.ts"
import { useTranslate } from "./use-translate.ts"
import { TabBar } from "./tab-bar.tsx"
import {
  TAB_SECTIONS,
  initialTab,
  storeTab,
  tabForEntry,
  type PageSection,
  type SettingsTab,
  type TabStorage,
} from "./tabs.ts"
import { ThemeSection } from "./theme-section.tsx"
import { TypographySection } from "./typography-section.tsx"
import { EffectsSection } from "./effects-section.tsx"
import { CursorSection } from "./cursor-section.tsx"
import { PresetSection } from "./preset-section.tsx"
import { LanguageSection } from "./language-section.tsx"

function safeStorage(): TabStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function Page(props: { target?: string }) {
  const ctx = usePlugin<typeof definition>()
  const preset = () => ctx.stores.preset.value as Preset
  const t = useTranslate(preset)

  const [tab, setTab] = createSignal<SettingsTab>(initialTab(props.target, safeStorage()))

  // A search target names the row the host is about to reveal, so its tab must show.
  // It deliberately does not overwrite the remembered tab: searching is not choosing.
  createEffect(() => {
    const next = props.target ? tabForEntry(props.target) : null
    if (next) setTab(next)
  })

  const select = (next: SettingsTab) => {
    setTab(next)
    storeTab(safeStorage(), next)
  }

  const onChange = (patch: Partial<Preset>) => {
    ctx.stores.preset.update((draft) => {
      writePreset(draft as Preset, patch)
    })
  }

  const section = (id: PageSection) => {
    switch (id) {
      case "theme":
        return <ThemeSection preset={preset()} onChange={onChange} />
      case "typography":
        return <TypographySection preset={preset()} onChange={onChange} />
      case "effects":
        return <EffectsSection preset={preset()} onChange={onChange} />
      case "cursor":
        return <CursorSection preset={preset()} onChange={onChange} />
      case "language":
        return <LanguageSection preset={preset()} onChange={onChange} />
      case "preset":
        return <PresetSection preset={preset()} onChange={onChange} />
    }
  }

  return (
    <ctx.ui.SettingsLayout title="Sơn Mài">
      <TabBar active={tab()} onSelect={select} label={t("tab.groupLabel")} t={t} />
      <For each={TAB_SECTIONS[tab()]}>{(id) => section(id)}</For>
    </ctx.ui.SettingsLayout>
  )
}
