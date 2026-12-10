import { For, Show } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import type { definition } from "../definition.ts"
import { TAB_IDS, TAB_LABEL_KEYS, type SettingsTab } from "./tabs.ts"

// `Ui.Button` has no `aria-pressed` prop, so the active tab says so in its accessible
// name instead: sighted users see the contrast variant, screen readers hear "current".
const VISUALLY_HIDDEN = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: "0",
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  "white-space": "nowrap",
  border: "0",
} as const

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
            <Show when={props.active === tab}>
              <span style={VISUALLY_HIDDEN}>
                {" "}
                {props.t("tab.current")}
              </span>
            </Show>
          </ctx.ui.Button>
        )}
      </For>
    </div>
  )
}
