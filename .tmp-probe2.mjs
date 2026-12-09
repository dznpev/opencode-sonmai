import { createRoot, createEffect, createSignal, createComputed } from "solid-js"
import { createStore, produce } from "solid-js/store"
import { applyPreset } from "./src/gui/compose.ts"
import { DEFAULT_PRESET } from "./src/gui/preset.ts"

createRoot(() => {
  const [state, setState] = createStore({ value: structuredClone(DEFAULT_PRESET) })
  let runs = 0
  createComputed(() => {
    const v = state.value
    runs++
    console.log("computed run", runs, "weight=", v.typography.weight, "cursorLight=", v.cursor.light)
  })
  const onChange = (patch) => setState(produce((draft) => { Object.assign(draft, applyPreset(draft, patch)) }))
  console.log("--- set weight 530 ---")
  onChange({ typography: { ...state.value.typography, weight: 530 } })
  console.log("runs:", runs, "identity typography changed?", )
  console.log("--- set cursor light ---")
  onChange({ cursor: { ...state.value.cursor, light: true } })
  console.log("runs:", runs)
  console.log("--- single-key patch (unsafe) ---")
  onChange({ cursor: { light: true } })
  console.log("runs:", runs, "cursor now:", JSON.stringify(state.value.cursor))
  console.log("--- unchanged patch ---")
  const before = runs
  onChange({ typography: { ...state.value.typography } })
  console.log("extra runs on no-op:", runs - before)
})
