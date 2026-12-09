import { Plugin, SettingsPage, Style, Theme } from "@opencode/plugin/gui"
import { createEffect } from "solid-js"
import { definition } from "./gui/definition.ts"
import { composeCss } from "./gui/compose.ts"
import { createPointerLayer } from "./gui/pointer.ts"
import { CURATED } from "./gui/theme.ts"
import { Page } from "./gui/settings/page.tsx"

function createPointerElement(): HTMLElement {
  const el = document.createElement("div")
  el.setAttribute("data-sonmai-pointer", "")
  return el
}

export default Plugin.define({
  ...definition,
  setup(ctx) {
    for (const theme of CURATED) ctx.add(Theme, theme)

    ctx.add(Style, () => composeCss(ctx.stores.preset.value))

    ctx.add(SettingsPage, {
      id: "opencode-sonmai",
      icon: "appearance",
      get title() {
        return ctx.t("title")
      },
      get entries() {
        return [
          { id: "theme", title: ctx.t("section.theme") },
          { id: "typography", title: ctx.t("section.typography") },
          { id: "effects", title: ctx.t("section.effects") },
          { id: "cursor", title: ctx.t("section.cursor") },
          { id: "preset", title: ctx.t("section.preset") },
        ]
      },
      render: () => <Page />,
    })

    const root = document.documentElement
    root.setAttribute("data-sonmai", "")

    const pointer = createPointerLayer({
      root,
      raf: (cb) => requestAnimationFrame(cb),
      cancel: (id) => cancelAnimationFrame(id),
      create: createPointerElement,
    })

    createEffect(() => {
      const c = ctx.stores.preset.value.cursor
      if (c.light || c.trail) pointer.start()
      else pointer.stop()
    })

    return () => {
      pointer.dispose()
      root.removeAttribute("data-sonmai")
    }
  },
})
