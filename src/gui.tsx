import { Plugin, Slot } from "@opencode/plugin/gui"

export default Plugin.define({
  i18n: { en: { loaded: "Sơn Mài loaded" } },
  setup(ctx) {
    ctx.add(Slot, { at: "window.bottom", render: () => <span>{ctx.t("loaded")}</span> })
  },
})
