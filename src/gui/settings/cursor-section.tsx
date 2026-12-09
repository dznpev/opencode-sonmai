import { Show } from "solid-js"
import { usePlugin } from "@opencode/plugin/gui"
import type { definition } from "../definition.ts"
import type { CursorShape, Preset } from "../preset.ts"
import { CURSOR_MAX_BYTES, isValidCursorImage } from "../preset.ts"
import { TRAIL_MAX, generateCursorSvg } from "../css/cursor.ts"
import { resizeCursor } from "./cursor-upload.ts"
import { Sonmai } from "../../rpc.ts"

const SHAPES: readonly { value: CursorShape; label: string }[] = [
  { value: "dot", label: "Dot" },
  { value: "ring", label: "Ring" },
  { value: "cross", label: "Cross" },
]

function drawInto(canvas: HTMLCanvasElement, image: HTMLImageElement, size: number): void {
  canvas.width = size
  canvas.height = size
  const c = canvas.getContext("2d")
  if (!c) return
  c.clearRect(0, 0, size, size)
  c.drawImage(image, 0, 0, size, size)
}

export function CursorSection(props: { preset: Preset; onChange: (patch: Partial<Preset>) => void }) {
  const ctx = usePlugin<typeof definition>()

  const set = (c: Partial<Preset["cursor"]>) => {
    props.onChange({ cursor: { ...props.preset.cursor, ...c } })
  }

  const upload = async () => {
    if (!ctx.desktop) {
      ctx.toast.show({ title: ctx.t("preset.desktopOnly"), variant: "error" })
      return
    }
    const [path] = await ctx.desktop.pick({
      extensions: ["png", "svg", "webp", "jpg"],
      title: ctx.t("cursor.upload"),
    })
    if (!path) return

    try {
      const res = (await ctx.client.rpc(Sonmai).readFile({ path, maxBytes: CURSOR_MAX_BYTES })) as {
        dataBase64: string
        bytes: number
      }
      const bytes = Uint8Array.from(atob(res.dataBase64), (ch) => ch.charCodeAt(0))
      const blob = new Blob([bytes])
      const url = URL.createObjectURL(blob)

      const image = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = () => resolve(null)
        img.src = url
      })
      URL.revokeObjectURL(url)

      if (!image) {
        ctx.toast.show({ title: ctx.t("cursor.uploadFailed"), variant: "error" })
        return
      }

      const canvas = document.createElement("canvas")
      const dataUri = await resizeCursor(
        {
          naturalWidth: image.naturalWidth,
          naturalHeight: image.naturalHeight,
          drawTo: (_c, size) => drawInto(canvas, image, size),
        },
        (size) => canvas.toDataURL("image/png"),
      )

      if (!dataUri || !isValidCursorImage(dataUri)) {
        ctx.toast.show({ title: ctx.t("cursor.tooLarge"), variant: "error" })
        return
      }

      set({ image: dataUri })
    } catch (err) {
      ctx.toast.show({ title: ctx.t("cursor.uploadFailed"), description: String(err), variant: "error" })
    }
  }

  const generate = () => {
    set({ image: generateCursorSvg(props.preset.cursor.shape, "#888888") })
  }

  return (
    <ctx.ui.SettingsSection title={ctx.t("section.cursor")}>
      <ctx.ui.SettingsRow id="cursor-light" title={ctx.t("cursor.light")} description={ctx.t("cursor.lightNote")}>
        <ctx.ui.Switch label={ctx.t("cursor.light")} hideLabel checked={props.preset.cursor.light} onChange={(v) => set({ light: v })} />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="cursor-light-size" title={ctx.t("cursor.lightSize")} description="">
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <span>{props.preset.cursor.lightSize}px</span>
          <ctx.ui.Button size="small" onClick={() => set({ lightSize: Math.max(80, props.preset.cursor.lightSize - 20) })}>
            -
          </ctx.ui.Button>
          <ctx.ui.Button size="small" onClick={() => set({ lightSize: Math.min(400, props.preset.cursor.lightSize + 20) })}>
            +
          </ctx.ui.Button>
        </div>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="cursor-custom" title={ctx.t("cursor.custom")} description={ctx.t("cursor.customNote")}>
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <Show when={props.preset.cursor.image}>
            <img
              alt=""
              src={props.preset.cursor.image!}
              style={{ width: "32px", height: "32px", "image-rendering": "pixelated" }}
            />
          </Show>
          <ctx.ui.Button size="small" onClick={() => void upload()}>
            {ctx.t("cursor.upload")}
          </ctx.ui.Button>
          <ctx.ui.Button size="small" variant="ghost" onClick={generate}>
            {ctx.t("cursor.generate")}
          </ctx.ui.Button>
          <Show when={props.preset.cursor.image}>
            <ctx.ui.Button size="small" variant="ghost" onClick={() => set({ image: null })}>
              {ctx.t("cursor.clear")}
            </ctx.ui.Button>
          </Show>
        </div>
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="cursor-shape" title={ctx.t("cursor.shape")} description="">
        <ctx.ui.Select
          label={ctx.t("cursor.shape")}
          options={SHAPES.map((s) => ({ value: s.value, label: s.label }))}
          value={props.preset.cursor.shape}
          onChange={(v) => set({ shape: v })}
        />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="cursor-trail" title={ctx.t("cursor.trail")} description={ctx.t("cursor.trailNote")}>
        <ctx.ui.Switch label={ctx.t("cursor.trail")} hideLabel checked={props.preset.cursor.trail} onChange={(v) => set({ trail: v })} />
      </ctx.ui.SettingsRow>

      <ctx.ui.SettingsRow id="cursor-trail-count" title={ctx.t("cursor.trailCount")} description="">
        <div style={{ display: "flex", gap: "8px", "align-items": "center" }}>
          <span>
            {props.preset.cursor.trailCount} / {TRAIL_MAX}
          </span>
          <ctx.ui.Button size="small" onClick={() => set({ trailCount: Math.max(1, props.preset.cursor.trailCount - 1) })}>
            -
          </ctx.ui.Button>
          <ctx.ui.Button size="small" onClick={() => set({ trailCount: Math.min(TRAIL_MAX, props.preset.cursor.trailCount + 1) })}>
            +
          </ctx.ui.Button>
        </div>
      </ctx.ui.SettingsRow>
    </ctx.ui.SettingsSection>
  )
}
