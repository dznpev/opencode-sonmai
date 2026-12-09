import { createRoot, createEffect, createComputed } from "solid-js"
import { createStore, produce } from "solid-js/store"

createRoot(() => {
  const [s, set] = createStore({ value: { typography: { weight: 1 }, cursor: { light: false } } })
  let runs = 0
  createComputed(() => { void s.value.typography.weight; runs++; })
  console.log("A initial", runs)
  set("value","typography","weight", 2)
  console.log("B after path set:", runs, s.value.typography.weight)
  set(produce((d) => { d.value.typography.weight = 3 }))
  console.log("C after nested produce:", runs, s.value.typography.weight)
  set(produce((d) => { Object.assign(d.value, { typography: { weight: 4 }, cursor: d.value.cursor }) }))
  console.log("D after Object.assign nested:", runs, s.value.typography.weight)
  set(produce((d) => { Object.assign(d, { value: { ...d.value, typography: { weight: 5 } } }) }))
  console.log("E after Object.assign root:", runs, s.value.typography.weight)
})
