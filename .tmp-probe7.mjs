import { createRoot, createSignal, createComputed, createEffect, batch } from "./node_modules/solid-js/dist/solid.js"
import { createStore, produce } from "./node_modules/solid-js/store/dist/store.js"
createRoot(() => {
  const [s, set] = createStore({ value: { typography: { weight: 1 }, cursor: { light: false } } })
  const runs = []
  createComputed(() => { runs.push(s.value.typography.weight); })
  console.log("initial:", JSON.stringify(runs))
  set("value","typography","weight", 2)
  console.log("after path set:", JSON.stringify(runs))
  set(produce((d) => { d.value.typography.weight = 3 }))
  console.log("after nested produce:", JSON.stringify(runs))
  set(produce((d) => { Object.assign(d.value, { typography: { weight: 4 } }) }))
  console.log("after Object.assign(d.value, {typography:{weight:4}}):", JSON.stringify(runs), "cursor still there?", !!s.value.cursor)
  set(produce((d) => { Object.assign(d, { value: { ...d.value, typography: { weight: 5 } } }) }))
  console.log("after Object.assign(d, ...):", JSON.stringify(runs))
  const before = runs.length
  set(produce((d) => { Object.assign(d, { value: { ...d.value, typography: { ...d.value.typography } } }) }))
  console.log("extra runs on structurally identical patch:", runs.length - before)
})
