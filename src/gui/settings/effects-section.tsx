import { createSignal, onCleanup, onMount } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import { useTranslate } from "./use-translate.ts"
import type { definition } from "../definition.ts"
import type { BackgroundOpacity, BackgroundMode, EffectSpeed, MotionTier, Preset } from "../preset.ts"
import { readMotion } from "../motion.ts"

const BACKGROUNDS: readonly { value: BackgroundMode; labelKey: string }[] = [
  { value: "off", labelKey: "effects.background.off" },
  { value: "aurora", labelKey: "effects.background.aurora" },
  { value: "grain", labelKey: "effects.background.grain" },
  { value: "drift", labelKey: "effects.background.drift" },
]

const SPEEDS: readonly { value: EffectSpeed; labelKey: string }[] = [
  { value: "slow", labelKey: "effects.speed.slow" },
  { value: "normal", labelKey: "effects.speed.normal" },
  { value: "fast", labelKey: "effects.speed.fast" },
]

const MOTION_TIERS: readonly { value: MotionTier; labelKey: string }[] = [
  { value: "off", labelKey: "effects.motionTier.off" },
  { value: "subtle", labelKey: "effects.motionTier.subtle" },
  { value: "standard", labelKey: "effects.motionTier.standard" },
  { value: "expressive", labelKey: "effects.motionTier.expressive" },
]

const BACKGROUND_OPACITIES: readonly { value: BackgroundOpacity; labelKey: string }[] = [
  { value: "low", labelKey: "effects.backgroundOpacity.low" },
  { value: "medium", labelKey: "effects.backgroundOpacity.medium" },
  { value: "high", labelKey: "effects.backgroundOpacity.high" },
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
  const t = useTranslate(() => props.preset)
  const reduced = useReducedMotion()

  const set = (e: Partial<Preset["effects"]>) => {
    props.onChange({ effects: { ...props.preset.effects, ...e } })
  }

  return (
    <ctx.ui.SettingsSection title={t("section.effects")}>
      <ctx.ui.SettingsRow id="effects-motion" title={t("effects.motionTitle")} description={t("effects.motionBody")}>
        <span style={{ "font-size": "12px", opacity: 0.7 }}>
          {reduced() ? t("effects.reducedActive") : t("effects.motionAllowed")}
        </span>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-enabled" title={t("effects.enabled")} description={t("effects.enabledNote")}>
        <ctx.ui.Switch
          label={t("effects.enabled")}
          hideLabel
          checked={props.preset.effects.enabled}
          onChange={(v) => set({ enabled: v })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-background" title={t("effects.background")} description={t("effects.backgroundNote")}>
        <ctx.ui.Select
          label={t("effects.background")}
          options={BACKGROUNDS.map((b) => ({ value: b.value, label: t(b.labelKey) }))}
          value={props.preset.effects.background}
          onChange={(v) => set({ background: v as BackgroundMode })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-speed" title={t("effects.speed")} description={t("effects.speedNote")}>
        <ctx.ui.Select
          label={t("effects.speed")}
          options={SPEEDS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
          value={props.preset.effects.speed}
          onChange={(v) => set({ speed: v as EffectSpeed })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-motion-tier" title={t("effects.motionTier")} description={t("effects.motionTierNote")}>
        <ctx.ui.Select
          label={t("effects.motionTier")}
          options={MOTION_TIERS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
          value={props.preset.effects.motionTier}
          onChange={(v) => set({ motionTier: v as MotionTier })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow
        id="effects-background-opacity"
        title={t("effects.backgroundOpacity")}
        description={t("effects.backgroundOpacityNote")}
      >
        <ctx.ui.Select
          label={t("effects.backgroundOpacity")}
          options={BACKGROUND_OPACITIES.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
          value={props.preset.effects.backgroundOpacity}
          onChange={(v) => set({ backgroundOpacity: v as BackgroundOpacity })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-aura" title={t("effects.aura")} description={t("effects.auraNote")}>
        <ctx.ui.Switch
          label={t("effects.aura")}
          hideLabel
          checked={props.preset.effects.aura}
          onChange={(v) => set({ aura: v })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-entrance" title={t("effects.entrance")} description={t("effects.entranceNote")}>
        <ctx.ui.Switch
          label={t("effects.entrance")}
          hideLabel
          checked={props.preset.effects.entrance}
          onChange={(v) => set({ entrance: v })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-hover" title={t("effects.hover")} description={t("effects.hoverNote")}>
        <ctx.ui.Switch
          label={t("effects.hover")}
          hideLabel
          checked={props.preset.effects.hover}
          onChange={(v) => set({ hover: v })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-panel" title={t("effects.panel")} description={t("effects.panelNote")}>
        <ctx.ui.Switch
          label={t("effects.panel")}
          hideLabel
          checked={props.preset.effects.panel}
          onChange={(v) => set({ panel: v })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="effects-intensity" title={t("effects.intensity")} description={t("effects.intensityNote")}>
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
