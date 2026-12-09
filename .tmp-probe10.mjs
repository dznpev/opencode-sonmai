import { createRoot, createComputed, createEffect, createSignal } from "solid-js"
import { createStore, produce } from "solid-js/store"
createRoot((dispose) => {
  const [s, set] = createStore({ value: { typography: { weight: 1 }, cursor: { light: true, trail: false } } })
  const runs = []
  createComputed(() => { runs.push(s.value.typography.weight) })
  console.log("initial:", JSON.stringify(runs))
  set("value","typography","weight", 2)
  console.log("after path set:", JSON.stringify(runs))
  set(produce((d) => { d.value.typography.weight = 3 }))
  console.log("after nested produce:", JSON.stringify(runs))
  set(produce((d) => { Object.assign(d.value, { ...d.value, typography: { ...d.value.typography, weight: 4 } }) }))
  console.log("after applyPreset-style Object.assign:", JSON.stringify(runs), "cursor:", JSON.stringify(s.value.cursor))
  const [sig, setSig] = createSignal(0)
  const only = []
  createComputed(() => only.push(sig()))
  setSig(1)
  console.log("signal computed:", JSON.stringify(only))
  dispose()
})
