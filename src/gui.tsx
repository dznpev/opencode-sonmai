import { Plugin, SettingsPage, Style, Theme } from "@opencode/plugin/gui"
import { createEffect } from "solid-js"
import { definition } from "./gui/definition.ts"
import { composeCss } from "./gui/compose.ts"
import { createPointerLayer } from "./gui/pointer.ts"
import { createEffectsRuntime } from "./gui/effects-runtime.ts"
import { CURATED } from "./gui/theme.ts"
import { Page } from "./gui/settings/page.tsx"
import { searchEntries } from "./gui/settings/tabs.ts"
import { pickLanguage } from "./gui/language.ts"
import { downloadable, webFontForStack } from "./gui/fonts.ts"
import { isFontAvailable } from "./gui/font-detect.ts"
import { openFontCache } from "./gui/settings/font-cache.ts"
import {
  ensureWebFont,
  injectFontStyle,
  readConsent,
  type FontStorage,
} from "./gui/settings/font-loader.ts"
import { Sonmai } from "./rpc.ts"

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
        return searchEntries(pickLanguage(ctx.stores.preset.value.language, ctx.locale.locale()))
      },
      render: (input) => <Page target={input.target} />,
    })

    const root = document.documentElement
    root.setAttribute("data-sonmai", "")

    const runtime = createEffectsRuntime({ document, window })

    createEffect(() => {
      const preset = ctx.stores.preset.value
      runtime.sync(preset)
    })

    const pointer = createPointerLayer({
      root,
      raf: (cb) => requestAnimationFrame(cb),
      cancel: (id) => cancelAnimationFrame(id),
      createLight: () => {
        const el = document.createElement("div")
        el.setAttribute("data-sonmai-pointer", "")
        return el
      },
      createTrailNode: (index) => {
        const el = document.createElement("div")
        el.setAttribute("data-sonmai-trail", String(index))
        return el
      },
      trail: 0,
    })

    createEffect(() => {
      const c = ctx.stores.preset.value.cursor
      const trail = c.trail ? Math.min(12, Math.max(0, Math.floor(c.trailCount))) : 0
      pointer.setTrail(trail)
      if (c.light || trail > 0) pointer.start()
      else pointer.stop()
    })

    // A downloaded web font lives in IndexedDB, not in the OS. Restore the ones the preset
    // uses before the next paint; a cache hit never touches the network.
    const fontCache = openFontCache(typeof indexedDB === "undefined" ? undefined : indexedDB)
    let fontStorage: FontStorage | null = null
    try {
      fontStorage = window.localStorage
    } catch {
      fontStorage = null
    }

    const canvas = document.createElement("canvas")
    const context = canvas.getContext("2d")
    const measure = context
      ? (css: string) => {
          context.font = css
          return context.measureText("mmmmmmmmmmlliWWQ@").width
        }
      : () => 0

    const restoring = new Set<string>()
    const restoreStack = (stack: string | null) => {
      const entry = webFontForStack(stack)
      if (!entry || !downloadable(entry)) return
      const family = entry.googleFamily
      if (restoring.has(family)) return
      if (isFontAvailable(family, measure)) return
      restoring.add(family)

      void (async () => {
        const cached = await fontCache.get(family, entry.weights)
        if (cached) {
          injectFontStyle(document, family, cached.css)
          return
        }
        if (!readConsent(fontStorage)) return
        try {
          await ensureWebFont(entry, {
            cache: fontCache,
            document,
            request: async (name, weights) =>
              (await ctx.client.rpc(Sonmai).loadWebFont({ family: name, weights })) as {
                css: string
                bytes: number
              },
          })
        } catch {
          // A missing font falls back to the next family in the stack.
        }
      })()
    }

    createEffect(() => {
      const typography = ctx.stores.preset.value.typography
      restoreStack(typography.uiFont)
      restoreStack(typography.codeFont)
    })

    return () => {
      runtime.dispose()
      pointer.dispose()
      root.removeAttribute("data-sonmai")
    }
  },
})
