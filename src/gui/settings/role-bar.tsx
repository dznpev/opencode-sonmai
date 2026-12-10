import { For, Show } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import type { definition } from "../definition.ts"
import type { FontRole } from "../fonts.ts"

const ROLES: readonly { value: FontRole; key: string }[] = [
  { value: "ui", key: "typography.role.ui" },
  { value: "code", key: "typography.role.code" },
  { value: "terminal", key: "typography.role.terminal" },
]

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

export function RoleBar(props: {
  value: FontRole
  onChange: (role: FontRole) => void
  label: string
  t: (key: string) => string
}) {
  const ctx = usePlugin<typeof definition>()
  return (
    <div role="group" aria-label={props.label} style={{ display: "flex", "flex-wrap": "wrap", gap: "8px" }}>
      <For each={ROLES}>
        {(role) => (
          <ctx.ui.Button
            size="small"
            variant={props.value === role.value ? "contrast" : "ghost"}
            onClick={() => props.onChange(role.value)}
          >
            {props.t(role.key)}
            <Show when={props.value === role.value}>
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
