import { createSignal, For, onCleanup, onMount } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import { useTranslate } from "./use-translate.ts"
import type { definition } from "../definition.ts"
import type { Preset } from "../preset.ts"
import { CURATED, readSelectedTheme, themeKey, type ThemeFile } from "../theme.ts"
import { applyTheme, previewFor, type ThemePreview } from "../theme-apply.ts"
import { wideRowCss } from "./wide-row.ts"

const PICKER_ROW_ID = "theme-picker"

function safeStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/**
 * The app exposes no reactive signal for the chosen theme, so the selected id is
 * re-read whenever the root's `data-theme` changes — which the app sets on every
 * theme switch.
 */
function useSelectedTheme(): () => string | null {
  const [selected, setSelected] = createSignal<string | null>(null)
  const read = () => setSelected(readSelectedTheme(document, safeStorage()))

  onMount(() => {
    read()
    if (typeof MutationObserver === "undefined") return
    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-color-scheme"],
    })
    onCleanup(() => observer.disconnect())
  })

  return selected
}

function Card(props: {
  theme: ThemeFile
  preview: ThemePreview
  selected: boolean
  onApply: () => void
}) {
  return (
    <button
      type="button"
      aria-label={props.theme.name}
      onClick={props.onApply}
      style={{
        display: "flex",
        "flex-direction": "column",
        gap: "8px",
        padding: "10px",
        "border-radius": "10px",
        border: props.selected ? `2px solid ${props.preview.accent}` : "1px solid rgba(128,128,128,0.35)",
        background: props.preview.background,
        cursor: "pointer",
        "text-align": "left",
        "min-width": 0,
      }}
    >
      <div
        style={{
          "border-radius": "7px",
          border: `1px solid ${props.preview.border}`,
          background: props.preview.surface,
          padding: "8px",
          display: "flex",
          "flex-direction": "column",
          gap: "5px",
        }}
      >
        <div style={{ height: "5px", width: "70%", "border-radius": "3px", background: props.preview.accent }} />
        <div style={{ height: "4px", width: "92%", "border-radius": "3px", background: props.preview.text, opacity: 0.85 }} />
        <div style={{ height: "4px", width: "62%", "border-radius": "3px", background: props.preview.text, opacity: 0.4 }} />
        <div style={{ display: "flex", gap: "4px", "margin-top": "2px" }}>
          <span style={{ height: "4px", flex: "1", background: props.preview.add, opacity: 0.8, "border-radius": "2px" }} />
          <span style={{ height: "4px", flex: "1", background: props.preview.remove, opacity: 0.8, "border-radius": "2px" }} />
        </div>
      </div>
      <div style={{ display: "flex", "align-items": "center", gap: "6px", "justify-content": "space-between" }}>
        <span style={{ color: props.preview.text, "font-size": "12px", "font-weight": 600 }}>
          {props.theme.name.replace("Sơn Mài · ", "")}
        </span>
        {props.selected ? <span style={{ color: props.preview.accent, "font-size": "12px" }}>●</span> : null}
      </div>
    </button>
  )
}

export function ThemeSection(props: { preset: Preset; onChange: (patch: Partial<Preset>) => void }) {
  const ctx = usePlugin<typeof definition>()
  const t = useTranslate(() => props.preset)
  const selected = useSelectedTheme()
  const [fallback, setFallback] = createSignal(false)

  const apply = (theme: ThemeFile) => {
    const ok = applyTheme(themeKey(theme.id), {
      storage: safeStorage(),
      dispatch: (event) => window.dispatchEvent(event),
      makeEvent: (type, init) => new StorageEvent(type, init),
    })
    if (ok) {
      ctx.toast.show({ title: t("theme.applied"), description: theme.name, variant: "success" })
    } else {
      setFallback(true)
    }
  }

  return (
    <ctx.ui.SettingsSection title={t("section.theme")}>
      <style>{wideRowCss(PICKER_ROW_ID)}</style>
      <ctx.ui.SettingsRow id={PICKER_ROW_ID} title={t("theme.choose")} description={t("theme.chooseNote")}>
        {/* Full width under the description, so the cards wrap instead of overflowing the list. */}
        <div
          style={{
            display: "grid",
            "grid-template-columns": "repeat(auto-fill, minmax(160px, 1fr))",
            gap: "10px",
            width: "100%",
          }}
        >
          <For each={CURATED}>
            {(theme) => (
              <Card
                theme={theme}
                preview={previewFor(theme, ctx.appearance.mode())}
                selected={selected() === themeKey(theme.id)}
                onApply={() => apply(theme)}
              />
            )}
          </For>
        </div>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="theme-manual" title={t("theme.manualTitle")} description={t("theme.manualBody")}>
        <ctx.ui.Button onClick={() => ctx.layout.settings("appearance")}>{t("theme.openAppearance")}</ctx.ui.Button>
      </ctx.ui.SettingsRow>

      {fallback() ? (
        <ctx.ui.SettingsRow id="theme-fallback" title={t("theme.fallbackTitle")} description={t("theme.fallbackBody")}>
          <ctx.ui.Button onClick={() => ctx.layout.settings("appearance")}>{t("theme.openAppearance")}</ctx.ui.Button>
        </ctx.ui.SettingsRow>
      ) : null}
    </ctx.ui.SettingsSection>
  )
}
