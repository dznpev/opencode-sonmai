import { createSignal, onCleanup, onMount } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import type { definition } from "../definition.ts"
import type { BackgroundMode, Preset } from "../preset.ts"
import { readMotion } from "../motion.ts"

const BACKGROUNDS: readonly { value: BackgroundMode; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "aurora", label: "Aurora" },
  { value: "grain", label: "Grain" },
  { value: "drift", label: "Drift" },
]

/**
 * The CSS gates motion on `:root[data-motion]` by itself, so this is display-only: it
 * tells the user why their effects are standing still and disables the controls that
 * would appear to do something when they cannot.
 */
function useReducedMotion(): () => boolean {
  const [reduced, setReduced] = createSignal(false)

  onMount(() => {
    const read = () => setReduced(readMotion(document, (q) => window.matchMedia(q)))
    read()

    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    media.addEventListener("change", read)

    let observer: MutationObserver | undefined
    if (typeof MutationObserver !== "undefined") {
      observer = new MutationObserver(read)
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] })
    }

    onCleanup(() => {
      media.removeEventListener("change", read)
      observer?.disconnect()
    })
  })

  return reduced
}

export function EffectsSection(props: { preset: Preset; onChange: (patch: Partial<Preset>) => void }) {
  const ctx = usePlugin<typeof definition>()
  const reduced = useReducedMotion()

  const set = (e: Partial<Preset["effects"]>) => {
    props.onChange({ effects: { ...props.preset.effects, ...e } })
  }

  return (
    <ctx.ui.SettingsSection title={ctx.t("section.effects")}>
      <ctx.ui.SettingsRow id="effects-motion" title={ctx.t("effects.motionTitle")} description={ctx.t("effects.motionBody")}>
        <span style={{ "font-size": "12px", opacity: 0.7 }}>
          {reduced() ? ctx.t("effects.reducedActive") : ctx.t("effects.motionAllowed")}
        </span>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-enabled" title={ctx.t("effects.enabled")} description={ctx.t("effects.enabledNote")}>
        <ctx.ui.Switch
          label={ctx.t("effects.enabled")}
          hideLabel
          checked={props.preset.effects.enabled}
          onChange={(v) => set({ enabled: v })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-background" title={ctx.t("effects.background")} description={ctx.t("effects.backgroundNote")}>
        <ctx.ui.Select
          label={ctx.t("effects.background")}
          options={BACKGROUNDS.map((b) => ({ value: b.value, label: b.label }))}
          value={props.preset.effects.background}
          onChange={(v) => set({ background: v })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-entrance" title={ctx.t("effects.entrance")} description={ctx.t("effects.entranceNote")}>
        <ctx.ui.Switch
          label={ctx.t("effects.entrance")}
          hideLabel
          checked={props.preset.effects.entrance}
          onChange={(v) => set({ entrance: v })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-hover" title={ctx.t("effects.hover")} description={ctx.t("effects.hoverNote")}>
        <ctx.ui.Switch
          label={ctx.t("effects.hover")}
          hideLabel
          checked={props.preset.effects.hover}
          onChange={(v) => set({ hover: v })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-panel" title={ctx.t("effects.panel")} description={ctx.t("effects.panelNote")}>
        <ctx.ui.Switch
          label={ctx.t("effects.panel")}
          hideLabel
          checked={props.preset.effects.panel}
          onChange={(v) => set({ panel: v })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-intensity" title={ctx.t("effects.intensity")} description={ctx.t("effects.intensityNote")}>
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <span>{props.preset.effects.intensity}%</span>
          <ctx.ui.Button size="small" onClick={() => set({ intensity: Math.max(0, props.preset.effects.intensity - 10) })}>
            -
          </ctx.ui.Button>
          <ctx.ui.Button size="small" onClick={() => set({ intensity: Math.min(100, props.preset.effects.intensity + 10) })}>
            +
          </ctx.ui.Button>
        </div>
      </ctx.ui.SettingsRow>
    </ctx.ui.SettingsSection>
  )
}
