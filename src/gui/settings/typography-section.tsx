import { createMemo, createSignal, For, onMount, Show } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import { useTranslate } from "./use-translate.ts"
import type { definition } from "../definition.ts"
import type { FontRole, Preset } from "../preset.ts"
import { CODE_SAMPLE, FONTS, VI_SAMPLE, filterFonts, type FontEntry, type FontFilter } from "../fonts.ts"
import { detectInstalled } from "../font-detect.ts"

const NONE: FontFilter = { vietnamese: false, mono: false, query: "" }

/** Measures a sample with the canvas, which is how a family's presence is detected. */
function makeMeasure(): (css: string) => number {
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d")
  if (!context) return () => 0
  return (css: string) => {
    context.font = css
    return context.measureText("mmmmmmmmmmlliWWQ@").width
  }
}

export function TypographySection(props: { preset: Preset; onChange: (patch: Partial<Preset>) => void }) {
  const ctx = usePlugin<typeof definition>()
  const t = useTranslate(() => props.preset)
  const [filter, setFilter] = createSignal<FontFilter>(NONE)
  const [installed, setInstalled] = createSignal<Set<string> | null>(null)

  onMount(() => {
    try {
      setInstalled(detectInstalled(FONTS, makeMeasure()))
    } catch {
      setInstalled(null)
    }
  })

  const visible = (role: FontRole) => filterFonts(FONTS.filter((f) => f.role === role), filter())

  // An unknown set (detection failed) counts as available, so nothing is hidden wrongly.
  const isInstalled = (entry: FontEntry) => installed()?.has(entry.id) ?? true

  const uiOn = () => props.preset.typography.uiFont !== null
  const codeOn = () => props.preset.typography.codeFont !== null

  const isApplied = (role: FontRole, stack: string) => {
    if (role === "ui") return props.preset.typography.uiFont === stack
    if (role === "code") return props.preset.typography.codeFont === stack
    return false
  }

  const copy = async (entry: FontEntry) => {
    await ctx.system.copy(entry.stack)
    ctx.toast.show({ title: t("typography.copied"), variant: "success" })
  }

  const use = (role: "ui" | "code", entry: FontEntry) => {
    if (!isInstalled(entry)) {
      ctx.toast.show({ title: t("typography.notInstalledTitle"), description: t("typography.notInstalledBody"), variant: "error" })
      return
    }
    const next = { ...props.preset.typography }
    if (role === "ui") next.uiFont = entry.stack
    else next.codeFont = entry.stack
    props.onChange({ typography: next })
  }

  const release = (role: "ui" | "code") => {
    const next = { ...props.preset.typography }
    if (role === "ui") next.uiFont = null
    else next.codeFont = null
    props.onChange({ typography: next })
  }

  const num = (field: "weight" | "lineHeight" | "letterSpacing", value: number | null) => {
    props.onChange({ typography: { ...props.preset.typography, [field]: value } })
  }

  const Row = (p: { entry: FontEntry; role: FontRole }) => (
    <ctx.ui.SettingsRow id={`font-${p.entry.id}`} title={p.entry.label} description={p.entry.note}>
      <div style={{ display: "flex", "flex-direction": "column", gap: "6px", "align-items": "flex-end" }}>
        <div style={{ "font-family": p.entry.stack, "font-size": "13px", "white-space": "nowrap" }}>{VI_SAMPLE}</div>
        <div style={{ "font-family": p.entry.stack, "font-size": "12px", opacity: 0.8, "white-space": "nowrap" }}>
          {CODE_SAMPLE}
        </div>
        <div style={{ display: "flex", gap: "6px", "align-items": "center" }}>
          <span style={{ "font-size": "11px", opacity: isInstalled(p.entry) ? 0.6 : 0.9 }}>
            {p.entry.vietnamese ? "VI" : "—"}
            {isInstalled(p.entry) ? "" : ` · ${t("typography.notInstalled")}`}
          </span>
          <ctx.ui.Button size="small" onClick={() => void copy(p.entry)}>
            {t("typography.copy")}
          </ctx.ui.Button>
          <Show when={p.role !== "terminal"}>
            <ctx.ui.Button
              size="small"
              disabled={!isInstalled(p.entry)}
              variant={isApplied(p.role, p.entry.stack) ? "contrast" : "neutral"}
              onClick={() => use(p.role === "ui" ? "ui" : "code", p.entry)}
            >
              {t("typography.use")}
            </ctx.ui.Button>
          </Show>
        </div>
      </div>
    </ctx.ui.SettingsRow>
  )

  return (
    <ctx.ui.SettingsSection title={t("section.typography")}>
      <ctx.ui.SettingsRow id="typography-filters" title={t("typography.filters")} description={t("typography.filtersNote")}>
        {/* Stacked, not inline: the search box is 220px and overflowed a single row. */}
        <div style={{ display: "flex", "flex-direction": "column", gap: "8px", "align-items": "flex-end" }}>
          <label style={{ display: "flex", gap: "8px", "align-items": "center", "font-size": "12px" }}>
            <ctx.ui.Switch
              label={t("typography.vietnamese")}
              checked={filter().vietnamese}
              onChange={(v) => setFilter({ ...filter(), vietnamese: v })}
            />
            {t("typography.vietnamese")}
          </label>
          <label style={{ display: "flex", gap: "8px", "align-items": "center", "font-size": "12px" }}>
            <ctx.ui.Switch
              label={t("typography.mono")}
              checked={filter().mono}
              onChange={(v) => setFilter({ ...filter(), mono: v })}
            />
            {t("typography.mono")}
          </label>
          <ctx.ui.TextInput
            label={t("typography.search")}
            value={filter().query}
            onInput={(value) => setFilter({ ...filter(), query: value })}
            placeholder={t("typography.searchPlaceholder")}
          />
        </div>
      </ctx.ui.SettingsRow>

      <For each={visible("ui")}>{(entry) => <Row entry={entry} role="ui" />}</For>
      <For each={visible("code")}>{(entry) => <Row entry={entry} role="code" />}</For>
      <For each={visible("terminal")}>{(entry) => <Row entry={entry} role="terminal" />}</For>

      <ctx.ui.SettingsRow id="typography-manage" title={t("typography.manage")} description={t("typography.managingNote")}>
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <Show when={uiOn()}>
            <ctx.ui.Button size="small" variant="ghost" onClick={() => release("ui")}>
              {t("typography.releaseUi")}
            </ctx.ui.Button>
          </Show>
          <Show when={codeOn()}>
            <ctx.ui.Button size="small" variant="ghost" onClick={() => release("code")}>
              {t("typography.releaseCode")}
            </ctx.ui.Button>
          </Show>
          <Show when={!uiOn() && !codeOn()}>
            <span style={{ "font-size": "12px", opacity: 0.6 }}>{t("typography.noneManaged")}</span>
          </Show>
        </div>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="typography-weight" title={t("typography.weight")} description={t("typography.weightNote")}>
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <ctx.ui.Button size="small" variant="ghost" onClick={() => num("weight", null)}>
            {t("typography.system")}
          </ctx.ui.Button>
          <span>{props.preset.typography.weight ?? "—"}</span>
          <ctx.ui.Button size="small" onClick={() => num("weight", Math.max(100, (props.preset.typography.weight ?? 440) - 10))}>−</ctx.ui.Button>
          <ctx.ui.Button size="small" onClick={() => num("weight", Math.min(900, (props.preset.typography.weight ?? 440) + 10))}>+</ctx.ui.Button>
        </div>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="typography-lineheight" title={t("typography.lineHeight")} description="">
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <ctx.ui.Button size="small" variant="ghost" onClick={() => num("lineHeight", null)}>
            {t("typography.system")}
          </ctx.ui.Button>
          <span>{props.preset.typography.lineHeight ?? "—"}</span>
          <ctx.ui.Button size="small" onClick={() => num("lineHeight", Math.max(1, Math.round(((props.preset.typography.lineHeight ?? 1.5) - 0.05) * 100) / 100))}>−</ctx.ui.Button>
          <ctx.ui.Button size="small" onClick={() => num("lineHeight", Math.min(3, Math.round(((props.preset.typography.lineHeight ?? 1.5) + 0.05) * 100) / 100))}>+</ctx.ui.Button>
        </div>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="typography-spacing" title={t("typography.letterSpacing")} description="">
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <ctx.ui.Button size="small" variant="ghost" onClick={() => num("letterSpacing", null)}>
            {t("typography.system")}
          </ctx.ui.Button>
          <span>{props.preset.typography.letterSpacing ?? "—"}</span>
          <ctx.ui.Button size="small" onClick={() => num("letterSpacing", Math.max(-0.1, Math.round(((props.preset.typography.letterSpacing ?? 0) - 0.005) * 1000) / 1000))}>−</ctx.ui.Button>
          <ctx.ui.Button size="small" onClick={() => num("letterSpacing", Math.min(0.1, Math.round(((props.preset.typography.letterSpacing ?? 0) + 0.005) * 1000) / 1000))}>+</ctx.ui.Button>
        </div>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="typography-scale" title={t("typography.scale")} description={t("typography.scaleNote")}>
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <span>{props.preset.typography.scale.toFixed(2)}</span>
          <ctx.ui.Button
            size="small"
            onClick={() =>
              props.onChange({
                typography: {
                  ...props.preset.typography,
                  scale: Math.max(0.85, Math.round((props.preset.typography.scale - 0.05) * 100) / 100),
                },
              })
            }
          >
            −
          </ctx.ui.Button>
          <ctx.ui.Button
            size="small"
            onClick={() =>
              props.onChange({
                typography: {
                  ...props.preset.typography,
                  scale: Math.min(1.3, Math.round((props.preset.typography.scale + 0.05) * 100) / 100),
                },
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
