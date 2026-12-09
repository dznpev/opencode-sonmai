import { Plugin, SettingsPage, Style } from "@opencode/plugin/gui"
import { definition } from "./gui/definition.ts"
import { composeCss } from "./gui/compose.ts"
import { Page } from "./gui/settings/page.tsx"

export default Plugin.define({
  ...definition,
  setup(ctx) {
    ctx.add(Style, () => composeCss(ctx.stores.preset.value, { reduced: false }))

    ctx.add(SettingsPage, {
      id: "sonmai",
      icon: "appearance",
      get title() {
        return ctx.t("title")
      },
      get entries() {
        return []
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
