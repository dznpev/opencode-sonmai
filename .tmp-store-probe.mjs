import { createRoot, createEffect, createSignal } from "solid-js"
import { createStore, produce } from "solid-js/store"

createRoot(() => {
  const [state, setState] = createStore({ value: { typography: { weight: 440 }, cursor: { light: false } } })
  let runs = 0
  createEffect(() => {
    const v = state.value
    runs++
    console.log("effect run", runs, "weight=", v.typography.weight)
  })
  console.log("--- nested produce update ---")
  setState(produce((s) => { s.value.typography.weight = 530 }))
  console.log("runs after nested produce:", runs)
  console.log("--- set value key with produce ---")
  setState("value", produce((v) => { v.typography.weight = 600 }))
  console.log("runs after value-key produce:", runs)
  console.log("--- Object.assign style ---")
  setState(produce((s) => { Object.assign(s.value, { ...s.value, typography: { ...s.value.typography, weight: 700 } }) }))
  console.log("runs after object.assign:", runs, "weight:", state.value.typography.weight)
  console.log("--- mutate via draft proxy value writes ---")
  setState(produce((s) => { Object.assign(s.value, { typography: { weight: 800, extra: 1 } }) }))
  console.log("runs after replace nested:", runs, "weight:", state.value.typography.weight, "extra:", state.value.typography.extra)
})
