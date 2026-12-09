import { createSignal, For, Show } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import type { definition } from "../definition.ts"
import type { Preset } from "../preset.ts"
import { CODE_SAMPLE, FONTS, VI_SAMPLE, filterFonts, type FontEntry, type FontFilter, type FontRole } from "../fonts.ts"

const NONE: FontFilter = { vietnamese: false, mono: false, query: "" }

export function TypographySection(props: { preset: Preset; onChange: (patch: Partial<Preset>) => void }) {
  const ctx = usePlugin<typeof definition>()
  const [filter, setFilter] = createSignal<FontFilter>(NONE)

  const visible = (role: FontRole) => filterFonts(FONTS.filter((f) => f.role === role), filter())

  const copy = async (entry: FontEntry) => {
    await ctx.system.copy(entry.stack)
    ctx.toast.show({ title: ctx.t("typography.copied"), variant: "success" })
  }

  const uiOn = () => props.preset.typography.uiFont !== null
  const codeOn = () => props.preset.typography.codeFont !== null

  const isApplied = (role: FontRole, stack: string) => {
    if (role === "ui") return props.preset.typography.uiFont === stack
    if (role === "code") return props.preset.typography.codeFont === stack
    return false
  }

  const setFont = (role: "ui" | "code", stack: string | null) => {
    const next = { ...props.preset.typography }
    if (role === "ui") next.uiFont = stack
    else next.codeFont = stack
    props.onChange({ typography: next })
  }

  const num = (field: "weight" | "lineHeight" | "letterSpacing", value: number | null) => {
    props.onChange({ typography: { ...props.preset.typography, [field]: value } })
  }

  const Row = (p: { entry: FontEntry; role: FontRole }) => (
    <ctx.ui.SettingsRow
      id={`font-${p.entry.id}`}
      title={p.entry.label}
      description={p.entry.note}
    >
      <div style={{ display: "flex", "flex-direction": "column", gap: "6px", "align-items": "flex-end" }}>
        <div style={{ "font-family": p.entry.stack, "font-size": "13px" }}>{VI_SAMPLE}</div>
        <div style={{ "font-family": p.entry.stack, "font-size": "12px", opacity: 0.8 }}>{CODE_SAMPLE}</div>
        <div style={{ display: "flex", gap: "6px", "align-items": "center" }}>
          <Show when={p.entry.vietnamese} fallback={<span style={{ "font-size": "11px", opacity: 0.6 }}>?</span>}>
            <span style={{ "font-size": "11px", opacity: 0.7 }}>VI</span>
          </Show>
          <ctx.ui.Button size="small" onClick={() => void copy(p.entry)}>
            {ctx.t("typography.copy")}
          </ctx.ui.Button>
          <Show when={p.role !== "terminal"}>
            <ctx.ui.Button
              size="small"
              variant={isApplied(p.role, p.entry.stack) ? "contrast" : "neutral"}
              onClick={() => setFont(p.role === "ui" ? "ui" : "code", p.entry.stack)}
            >
              {ctx.t("typography.use")}
            </ctx.ui.Button>
          </Show>
        </div>
      </div>
    </ctx.ui.SettingsRow>
  )

  return (
    <ctx.ui.SettingsSection title={ctx.t("section.typography")}>
      <ctx.ui.SettingsRow id="typography-filters" title={ctx.t("typography.filters")} description={ctx.t("typography.filtersNote")}>
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <ctx.ui.Switch
            label={ctx.t("typography.vietnamese")}
            hideLabel
            checked={filter().vietnamese}
            onChange={(v) => setFilter({ ...filter(), vietnamese: v })}
          />
          <ctx.ui.Switch
            label={ctx.t("typography.mono")}
            hideLabel
            checked={filter().mono}
            onChange={(v) => setFilter({ ...filter(), mono: v })}
          />
          <ctx.ui.TextInput
            label={ctx.t("typography.search")}
            value={filter().query}
            onInput={(value) => setFilter({ ...filter(), query: value })}
            placeholder="JetBrains"
          />
        </div>
      </ctx.ui.SettingsRow>

      <For each={visible("ui")}>{(entry) => <Row entry={entry} role="ui" />}</For>
      <For each={visible("code")}>{(entry) => <Row entry={entry} role="code" />}</For>
      <For each={visible("terminal")}>{(entry) => <Row entry={entry} role="terminal" />}</For>

      <ctx.ui.SettingsRow id="typography-manage" title={ctx.t("typography.manage")} description={ctx.t("typography.managingNote")}>
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <Show when={uiOn()}>
            <ctx.ui.Button size="small" variant="ghost" onClick={() => setFont("ui", null)}>
              {ctx.t("typography.release")}
            </ctx.ui.Button>
          </Show>
          <Show when={codeOn()}>
            <ctx.ui.Button size="small" variant="ghost" onClick={() => setFont("code", null)}>
              {ctx.t("typography.release")}
            </ctx.ui.Button>
          </Show>
        </div>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="typography-weight" title={ctx.t("typography.weight")} description={ctx.t("typography.weightNote")}>
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <ctx.ui.Button size="small" variant="ghost" onClick={() => num("weight", null)}>
            {ctx.t("typography.system")}
          </ctx.ui.Button>
          <span>{props.preset.typography.weight ?? "system"}</span>
          <ctx.ui.Button size="small" onClick={() => num("weight", Math.max(100, (props.preset.typography.weight ?? 440) - 10))}>-</ctx.ui.Button>
          <ctx.ui.Button size="small" onClick={() => num("weight", Math.min(900, (props.preset.typography.weight ?? 440) + 10))}>+</ctx.ui.Button>
        </div>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="typography-lineheight" title={ctx.t("typography.lineHeight")} description="">
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <ctx.ui.Button size="small" variant="ghost" onClick={() => num("lineHeight", null)}>
            {ctx.t("typography.system")}
          </ctx.ui.Button>
          <span>{props.preset.typography.lineHeight ?? "system"}</span>
          <ctx.ui.Button size="small" onClick={() => num("lineHeight", Math.max(1, Math.round(((props.preset.typography.lineHeight ?? 1.5) - 0.05) * 100) / 100))}>-</ctx.ui.Button>
          <ctx.ui.Button size="small" onClick={() => num("lineHeight", Math.min(3, Math.round(((props.preset.typography.lineHeight ?? 1.5) + 0.05) * 100) / 100))}>+</ctx.ui.Button>
        </div>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="typography-spacing" title={ctx.t("typography.letterSpacing")} description="">
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <ctx.ui.Button size="small" variant="ghost" onClick={() => num("letterSpacing", null)}>
            {ctx.t("typography.system")}
          </ctx.ui.Button>
          <span>{props.preset.typography.letterSpacing ?? "system"}</span>
          <ctx.ui.Button size="small" onClick={() => num("letterSpacing", Math.max(-0.1, Math.round(((props.preset.typography.letterSpacing ?? 0) - 0.005) * 1000) / 1000))}>-</ctx.ui.Button>
          <ctx.ui.Button size="small" onClick={() => num("letterSpacing", Math.min(0.1, Math.round(((props.preset.typography.letterSpacing ?? 0) + 0.005) * 1000) / 1000))}>+</ctx.ui.Button>
        </div>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="typography-scale" title={ctx.t("typography.scale")} description={ctx.t("typography.scaleNote")}>
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <span>{props.preset.typography.scale.toFixed(2)}</span>
          <ctx.ui.Button
            size="small"
            onClick={() =>
              props.onChange({
                typography: { ...props.preset.typography, scale: Math.max(0.85, Math.round((props.preset.typography.scale - 0.05) * 100) / 100) },
              })
            }
          >
            -
          </ctx.ui.Button>
          <ctx.ui.Button
            size="small"
            onClick={() =>
              props.onChange({
                typography: { ...props.preset.typography, scale: Math.min(1.3, Math.round((props.preset.typography.scale + 0.05) * 100) / 100) },
              })
            }
          >
            +
          </ctx.ui.Button>
          <ctx.ui.Button size="small" variant="ghost" onClick={() => props.onChange({ typography: { ...props.preset.typography, scale: 1 } })}>
            1.00
          </ctx.ui.Button>
        </div>
      </ctx.ui.SettingsRow>
    </ctx.ui.SettingsSection>
  )
}
