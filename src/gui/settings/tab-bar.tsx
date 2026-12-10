import { For } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import type { definition } from "../definition.ts"
import { TAB_IDS, TAB_LABEL_KEYS, type SettingsTab } from "./tabs.ts"

export function TabBar(props: {
  active: SettingsTab
  onSelect: (tab: SettingsTab) => void
  label: string
  t: (key: string) => string
}) {
  const ctx = usePlugin<typeof definition>()
  return (
    <div role="group" aria-label={props.label} style={{ display: "flex", "flex-wrap": "wrap", gap: "8px" }}>
      <For each={TAB_IDS}>
        {(tab) => (
          <ctx.ui.Button
            size="small"
            variant={props.active === tab ? "contrast" : "ghost"}
            onClick={() => props.onSelect(tab)}
          >
            {props.t(TAB_LABEL_KEYS[tab])}
          </ctx.ui.Button>
        )}
      </For>
    </div>
  )
}
