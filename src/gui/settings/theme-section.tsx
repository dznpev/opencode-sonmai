import { createSignal, onCleanup, onMount } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import type { definition } from "../definition.ts"
import { CURATED, readSelectedTheme, themeKey } from "../theme.ts"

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
 * theme switch. Falls back to reading once when the observer is unavailable.
 */
function useSelectedTheme(): () => string | null {
  const [selected, setSelected] = createSignal<string | null>(null)

  const read = () => setSelected(readSelectedTheme(document, safeStorage()))

  onMount(() => {
    read()
    if (typeof MutationObserver === "undefined") return
    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-color-scheme"] })
    onCleanup(() => observer.disconnect())
  })

  return selected
}

export function ThemeSection() {
  const ctx = usePlugin<typeof definition>()
  const selected = useSelectedTheme()

  return (
    <ctx.ui.SettingsSection title={ctx.t("section.theme")}>
      {CURATED.map((theme) => {
        const key = themeKey(theme.id)
        return (
          <ctx.ui.SettingsRow id={`theme-${theme.id}`} title={theme.name} description={key}>
            <span style={{ display: "inline-flex", gap: "4px", "align-items": "center" }}>
              <span
                style={{
                  width: "14px",
                  height: "14px",
                  "border-radius": "3px",
                  background: theme.light.palette?.neutral ?? "#888",
                  border: "1px solid rgba(128,128,128,0.4)",
                }}
              />
              <span
                style={{
                  width: "14px",
                  height: "14px",
                  "border-radius": "3px",
                  background: theme.dark.palette?.neutral ?? "#333",
                  border: "1px solid rgba(128,128,128,0.4)",
                }}
              />
              {selected() === key ? <ctx.ui.Icon name="check" size="small" /> : null}
            </span>
          </ctx.ui.SettingsRow>
        )
      })}

      <ctx.ui.SettingsRow id="theme-manual" title={ctx.t("theme.manualTitle")} description={ctx.t("theme.manualBody")}>
        <ctx.ui.Button onClick={() => ctx.layout.settings("appearance")}>{ctx.t("theme.openAppearance")}</ctx.ui.Button>
      </ctx.ui.SettingsRow>
    </ctx.ui.SettingsSection>
  )
}
