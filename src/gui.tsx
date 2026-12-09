import { Plugin, SettingsPage, Style, Theme } from "@opencode/plugin/gui"
import { definition } from "./gui/definition.ts"
import { composeCss } from "./gui/compose.ts"
import { readMotion } from "./gui/motion.ts"
import { CURATED } from "./gui/theme.ts"
import { Page } from "./gui/settings/page.tsx"

export default Plugin.define({
  ...definition,
  setup(ctx) {
    for (const theme of CURATED) ctx.add(Theme, theme)

    ctx.add(Style, () =>
      composeCss(ctx.stores.preset.value, {
        reduced: readMotion(document, (q) => window.matchMedia(q)),
      }),
    )

    ctx.add(SettingsPage, {
      id: "sonmai",
      icon: "appearance",
      get title() {
        return ctx.t("title")
      },
      get entries() {
        return [{ id: "theme", title: ctx.t("section.theme") }]
      },
      render: () => <Page />,
    })

    const root = document.documentElement
    root.setAttribute("data-sonmai", "")

    return () => {
      root.removeAttribute("data-sonmai")
    }
  },
})
