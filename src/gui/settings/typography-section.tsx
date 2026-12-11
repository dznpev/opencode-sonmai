import { createSignal, For, onMount, Show } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import type { definition } from "../definition.ts"
import type { Preset } from "../preset.ts"
import {
  FONTS,
  defaultSample,
  downloadable,
  filterFonts,
  fontsForRole,
  type FontEntry,
  type FontFilter,
  type FontRole,
} from "../fonts.ts"
import { detectInstalled } from "../font-detect.ts"
import { pickLanguage } from "../language.ts"
import { useTranslate } from "./use-translate.ts"
import { NumberRow } from "./number-row.tsx"
import { RoleBar } from "./role-bar.tsx"
import { LETTER_SPACING_SPEC, LINE_HEIGHT_SPEC, SCALE_SPEC, WEIGHT_SPEC } from "./number-field.ts"
import { openFontCache } from "./font-cache.ts"
import {
  ensureWebFont,
  injectFontStyle,
  readConsent,
  writeConsent,
  type FontStorage,
} from "./font-loader.ts"
import { wideRowCss } from "./wide-row.ts"
import { Sonmai } from "../../rpc.ts"

const BADGE = {
  "font-size": "10px",
  "line-height": "16px",
  padding: "0 5px",
  "border-radius": "4px",
  border: "1px solid rgba(128,128,128,0.35)",
  color: "var(--v2-text-text-muted)",
  "white-space": "nowrap",
} as const

const BADGE_ACCENT = { ...BADGE, color: "var(--v2-text-text-accent)", "border-color": "currentColor" } as const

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

function safeStorage(): FontStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function TypographySection(props: { preset: Preset; onChange: (patch: Partial<Preset>) => void }) {
  const ctx = usePlugin<typeof definition>()
  const t = useTranslate(() => props.preset)
  const storage = safeStorage()
  const cache = openFontCache(typeof indexedDB === "undefined" ? undefined : indexedDB)

  const [role, setRole] = createSignal<FontRole>("ui")
  const [query, setQuery] = createSignal("")
  const [status, setStatus] = createSignal<FontFilter["status"]>("all")
  const [languageFilter, setLanguageFilter] = createSignal<FontFilter["language"]>("all")
  const [installed, setInstalled] = createSignal<Set<string> | null>(null)
  const [downloaded, setDownloaded] = createSignal<Set<string>>(new Set())
  const [busy, setBusy] = createSignal<string | null>(null)
  const [sample, setSample] = createSignal("")

  const language = () => pickLanguage(props.preset.language, ctx.locale.locale())
  const defaultText = () => defaultSample(language())
  const sampleText = () => (sample().length > 0 ? sample() : defaultText())

  const isAvailable = (entry: FontEntry) =>
    downloaded().has(entry.id) || (installed()?.has(entry.id) ?? true)

  const visible = () =>
    filterFonts(
      fontsForRole(role()),
      { status: status(), language: languageFilter(), query: query() },
      isAvailable,
    )

  onMount(() => {
    try {
      setInstalled(detectInstalled(FONTS, makeMeasure()))
    } catch {
      setInstalled(null)
    }

    void (async () => {
      const found = new Set<string>()
      await Promise.all(
        FONTS.filter(downloadable).map(async (entry) => {
          if (!downloadable(entry)) return
          const cached = await cache.get(entry.googleFamily, entry.weights)
          if (!cached) return
          injectFontStyle(document, entry.googleFamily, cached.css)
          found.add(entry.id)
        }),
      )
      if (found.size > 0) setDownloaded(found)
    })()
  })

  const patch = (next: Partial<Preset["typography"]>) => {
    props.onChange({ typography: { ...props.preset.typography, ...next } })
  }

  const release = (kind: "ui" | "code") => {
    const next = { ...props.preset.typography }
    if (kind === "ui") next.uiFont = null
    else next.codeFont = null
    props.onChange({ typography: next })
  }

  const use = (entry: FontEntry) => {
    if (entry.role === "ui") patch({ uiFont: entry.stack })
    else if (entry.role === "code") patch({ codeFont: entry.stack })
  }

  const applied = (entry: FontEntry) => {
    const stack = entry.role === "ui" ? props.preset.typography.uiFont : props.preset.typography.codeFont
    return stack === entry.stack
  }

  const stateBadge = (entry: FontEntry) => {
    if (applied(entry)) return t("typography.current")
    if (downloaded().has(entry.id)) return t("typography.downloaded")
    if (installed()?.has(entry.id)) return t("typography.installed")
    return isAvailable(entry) ? "" : t("typography.missing")
  }

  const labelForStack = (stack: string | null) => {
    if (!stack) return ""
    const entry = FONTS.find((candidate) => candidate.stack === stack)
    if (entry) return entry.label
    return stack.split(",")[0]?.trim().replace(/^["']|["']$/g, "") ?? stack
  }

  const currentDescription = () =>
    props.preset.typography.uiFont === null && props.preset.typography.codeFont === null
      ? t("typography.currentNone")
      : ""

  const copy = async (entry: FontEntry) => {
    await ctx.system.copy(entry.stack)
    ctx.toast.show({ title: t("typography.copied"), variant: "success" })
  }

  const openPage = (entry: FontEntry) => {
    if (!entry.pageUrl) return
    const opened = ctx.links.open({ href: entry.pageUrl })
    if (!opened) window.open(entry.pageUrl, "_blank", "noopener")
  }

  const download = async (entry: FontEntry) => {
    if (!downloadable(entry)) return

    if (!readConsent(storage)) {
      const ok = await ctx.dialogs.confirm({
        title: t("typography.downloadTitle"),
        description: t("typography.downloadBody", { name: entry.label }),
        confirm: t("typography.downloadConfirm"),
        cancel: t("preset.cancel"),
      })
      if (!ok) return
      writeConsent(storage)
    }

    setBusy(entry.id)
    try {
      await ensureWebFont(entry, {
        cache,
        document,
        request: async (family, weights) =>
          (await ctx.client.rpc(Sonmai).loadWebFont({ family, weights })) as { css: string; bytes: number },
      })
      setDownloaded((previous) => new Set(previous).add(entry.id))
      ctx.toast.show({ title: t("typography.downloaded"), description: entry.label, variant: "success" })
    } catch {
      ctx.toast.show({
        title: t("typography.downloadFailedTitle"),
        description: t("typography.downloadFailedBody"),
        variant: "error",
      })
    } finally {
      setBusy(null)
    }
  }

  const renderRow = (entry: FontEntry) => {
    const isApplied = applied(entry)
    const available = isAvailable(entry)
    const canDownload = downloadable(entry)
    const state = stateBadge(entry)

    return (
      <ctx.ui.SettingsRow
        id={`font-${entry.id}`}
        title={
          <span style={{ display: "inline-flex", "align-items": "center", gap: "6px", "flex-wrap": "wrap" }}>
            {entry.label}
            {entry.vietnamese ? <span style={BADGE_ACCENT}>VI</span> : null}
            {state.length > 0 ? <span style={isApplied ? BADGE_ACCENT : BADGE}>{state}</span> : null}
          </span>
        }
        description={
          <span
            style={{
              display: "block",
              "font-family": entry.stack,
              "font-size": "15px",
              "line-height": "1.5",
              "white-space": "nowrap",
              overflow: "hidden",
              "text-overflow": "ellipsis",
            }}
          >
            {sampleText()}
          </span>
        }
      >
        <div style={{ display: "flex", gap: "6px", "align-items": "center", "flex-wrap": "wrap" }}>
          <Show when={entry.role !== "terminal" && available}>
            <ctx.ui.Button
              size="small"
              variant={isApplied ? "ghost" : "neutral"}
              onClick={() => (isApplied ? release(entry.role === "ui" ? "ui" : "code") : use(entry))}
            >
              {isApplied
                ? t("typography.releaseRole")
                : entry.role === "ui"
                  ? t("typography.useUi")
                  : t("typography.useCode")}
            </ctx.ui.Button>
          </Show>
          <Show when={!available && canDownload}>
            <ctx.ui.Button size="small" disabled={busy() === entry.id} onClick={() => void download(entry)}>
              {busy() === entry.id ? t("typography.downloading") : t("typography.download")}
            </ctx.ui.Button>
          </Show>
          <Show when={canDownload}>
            <ctx.ui.Button size="small" variant="ghost" onClick={() => openPage(entry)}>
              {t("typography.fontPage")} ↗
            </ctx.ui.Button>
          </Show>
          <ctx.ui.Button size="small" variant="ghost" onClick={() => void copy(entry)}>
            {t("typography.copy")}
          </ctx.ui.Button>
        </div>
      </ctx.ui.SettingsRow>
    )
  }

  return (
    <>
      <ctx.ui.SettingsSection title={t("section.typography")}>
        <style>{wideRowCss("typography-sample") + "\n" + wideRowCss("typography-filters")}</style>

        <ctx.ui.SettingsRow id="typography-roles" title={t("typography.roles")}>
          <RoleBar value={role()} onChange={setRole} label={t("typography.roles")} t={t} />
        </ctx.ui.SettingsRow>

        <ctx.ui.SettingsRow id="typography-current" title={t("typography.current")} description={currentDescription()}>
          <div style={{ display: "flex", "flex-direction": "column", gap: "8px", "align-items": "flex-end" }}>
            <Show when={props.preset.typography.uiFont}>
              {(stack) => (
                <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
                  <span style={{ opacity: 0.7 }}>{t("typography.currentUi")}</span>
                  <span>{labelForStack(stack())}</span>
                  <ctx.ui.Button size="small" variant="ghost" onClick={() => release("ui")}>
                    {t("typography.release")}
                  </ctx.ui.Button>
                </div>
              )}
            </Show>
            <Show when={props.preset.typography.codeFont}>
              {(stack) => (
                <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
                  <span style={{ opacity: 0.7 }}>{t("typography.currentCode")}</span>
                  <span>{labelForStack(stack())}</span>
                  <ctx.ui.Button size="small" variant="ghost" onClick={() => release("code")}>
                    {t("typography.release")}
                  </ctx.ui.Button>
                </div>
              )}
            </Show>
          </div>
        </ctx.ui.SettingsRow>

        <ctx.ui.SettingsRow id="typography-sample" title={t("typography.sample")} description={t("typography.sampleNote")}>
          <div style={{ display: "flex", gap: "8px", "align-items": "center", width: "100%" }}>
            <div style={{ flex: "1", "min-width": "0" }}>
              <ctx.ui.TextInput
                label={t("typography.sample")}
                value={sampleText()}
                onInput={(value) => setSample(value)}
              />
            </div>
            <ctx.ui.Button size="small" variant="ghost" onClick={() => setSample("")}>
              {t("typography.sampleReset")}
            </ctx.ui.Button>
          </div>
        </ctx.ui.SettingsRow>

        <ctx.ui.SettingsRow id="typography-filters" title={t("typography.filters")} description={t("typography.filtersNote")}>
          <div style={{ display: "flex", gap: "8px", "align-items": "center", "flex-wrap": "wrap", width: "100%" }}>
            <div style={{ flex: "1 1 180px", "min-width": "0" }}>
              <ctx.ui.TextInput
                label={t("typography.search")}
                value={query()}
                onInput={(value) => setQuery(value)}
                placeholder={t("typography.searchPlaceholder")}
              />
            </div>
            <ctx.ui.Select
              label={t("typography.status")}
              value={status()}
              options={[
                { value: "all", label: t("typography.status.all") },
                { value: "available", label: t("typography.status.available") },
                { value: "missing", label: t("typography.status.missing") },
              ]}
              onChange={(value) => setStatus(value as FontFilter["status"])}
            />
            <ctx.ui.Select
              label={t("typography.languageFilter")}
              value={languageFilter()}
              options={[
                { value: "all", label: t("typography.languageFilter.all") },
                { value: "vi", label: t("typography.languageFilter.vi") },
                { value: "no-vi", label: t("typography.languageFilter.noVi") },
              ]}
              onChange={(value) => setLanguageFilter(value as FontFilter["language"])}
            />
          </div>
        </ctx.ui.SettingsRow>

        <For each={visible()}>{(entry) => renderRow(entry)}</For>
      </ctx.ui.SettingsSection>

      <ctx.ui.SettingsSection
        title={t("typography.numeric")}
        footer={
          <p style={{ margin: 0, color: "var(--v2-text-text-faint)", "font-size": "12px", "line-height": "1.5" }}>
            {t("typography.scopeNote")}
          </p>
        }
      >
        <style>
          {[
            wideRowCss("typography-weight"),
            wideRowCss("typography-lineheight"),
            wideRowCss("typography-spacing"),
            wideRowCss("typography-scale"),
          ].join("\n")}
        </style>
        <ctx.ui.SettingsRow id="typography-weight" title={t("typography.weight")} description={t("typography.weightRange")}>
          <NumberRow
            label={t("typography.weight")}
            value={props.preset.typography.weight}
            spec={WEIGHT_SPEC}
            onChange={(value) => patch({ weight: value })}
            systemLabel={t("typography.system")}
          />
        </ctx.ui.SettingsRow>
        <ctx.ui.SettingsRow id="typography-lineheight" title={t("typography.lineHeight")} description={t("typography.lineHeightRange")}>
          <NumberRow
            label={t("typography.lineHeight")}
            value={props.preset.typography.lineHeight}
            spec={LINE_HEIGHT_SPEC}
            onChange={(value) => patch({ lineHeight: value })}
            systemLabel={t("typography.system")}
          />
        </ctx.ui.SettingsRow>
        <ctx.ui.SettingsRow id="typography-spacing" title={t("typography.letterSpacing")} description={t("typography.letterSpacingRange")}>
          <NumberRow
            label={t("typography.letterSpacing")}
            value={props.preset.typography.letterSpacing}
            spec={LETTER_SPACING_SPEC}
            onChange={(value) => patch({ letterSpacing: value })}
            systemLabel={t("typography.system")}
            unit="em"
          />
        </ctx.ui.SettingsRow>
        <ctx.ui.SettingsRow id="typography-scale" title={t("typography.scale")} description={t("typography.scaleRange")}>
          <NumberRow
            label={t("typography.scale")}
            value={props.preset.typography.scale}
            spec={SCALE_SPEC}
            onChange={(value) => patch({ scale: value ?? 1 })}
            systemLabel={t("typography.system")}
            unit="%"
          />
        </ctx.ui.SettingsRow>
      </ctx.ui.SettingsSection>
    </>
  )
}
