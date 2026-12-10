import { createEffect, createSignal, on, Show } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import type { definition } from "../definition.ts"
import {
  formatDisplay,
  parseClamped,
  parseInRange,
  stepDisplay,
  type NumberSpec,
} from "./number-field.ts"

export function NumberRow(props: {
  label: string
  value: number | null
  spec: NumberSpec
  onChange: (value: number | null) => void
  systemLabel: string
  unit?: string
}) {
  const ctx = usePlugin<typeof definition>()
  const [draft, setDraft] = createSignal(
    props.value === null ? "" : formatDisplay(props.spec.toDisplay(props.value), props.spec),
  )

  // Reformat only when the stored value changed from something other than what the user
  // just typed, so "0.01" is not rewritten to "0.010" mid-keystroke.
  createEffect(
    on(
      () => props.value,
      (value) => {
        if (value === null) {
          setDraft("")
          return
        }
        const display = props.spec.toDisplay(value)
        if (parseInRange(draft(), props.spec) !== display) setDraft(formatDisplay(display, props.spec))
      },
    ),
  )

  const commit = (display: number) => {
    props.onChange(props.spec.toStored(display))
    setDraft(formatDisplay(display, props.spec))
  }

  const input = (raw: string) => {
    setDraft(raw)
    const parsed = parseInRange(raw, props.spec)
    if (parsed !== null) props.onChange(props.spec.toStored(parsed))
  }

  const submit = (raw: string) => {
    const parsed = parseClamped(raw, props.spec)
    if (parsed === null) {
      const value = props.value
      setDraft(value === null ? "" : formatDisplay(props.spec.toDisplay(value), props.spec))
      return
    }
    commit(parsed)
  }

  const step = (direction: 1 | -1) => {
    const base = props.value === null ? props.spec.fallback : props.spec.toDisplay(props.value)
    commit(stepDisplay(base, props.spec, direction))
  }

  const reset = () => {
    props.onChange(null)
    setDraft("")
  }

  return (
    <div style={{ display: "flex", gap: "6px", "align-items": "center", "flex-wrap": "wrap", width: "100%" }}>
      <ctx.ui.Button size="small" onClick={() => step(-1)}>
        −
      </ctx.ui.Button>
      <div style={{ flex: "1 1 140px", "min-width": "0" }}>
        <ctx.ui.TextInput
          label={props.label}
          value={draft()}
          onInput={input}
          onSubmit={submit}
          placeholder={formatDisplay(props.spec.fallback, props.spec)}
        />
      </div>
      <Show when={props.unit}>{(unit) => <span style={{ "font-size": "12px", opacity: 0.7 }}>{unit()}</span>}</Show>
      <ctx.ui.Button size="small" onClick={() => step(1)}>
        +
      </ctx.ui.Button>
      <ctx.ui.Button size="small" variant="ghost" onClick={reset}>
        {props.systemLabel}
      </ctx.ui.Button>
    </div>
  )
}
