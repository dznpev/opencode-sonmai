import { createRoot, createEffect } from "./node_modules/solid-js/dist/solid.js"
import { createStore, produce } from "./node_modules/solid-js/store/dist/store.js"
createRoot((dispose) => {
  const [s, set] = createStore({ value: { typography: { weight: 1 }, cursor: { light: false } } })
  const runs = []
  createEffect(() => { runs.push(s.value.typography.weight) })
  queueMicrotask(() => {
    console.log("m1 initial:", JSON.stringify(runs), "value:", s.value.typography.weight)
    set("value","typography","weight", 2)
    console.log("m1 after path set:", JSON.stringify(runs), "value:", s.value.typography.weight)
    queueMicrotask(() => {
      console.log("m2 after path set:", JSON.stringify(runs), "value:", s.value.typography.weight)
      set(produce((d) => { d.value.typography.weight = 3 }))
      queueMicrotask(() => {
        console.log("m3 after produce:", JSON.stringify(runs), "value:", s.value.typography.weight)
        set(produce((d) => { Object.assign(d, { value: { ...d.value, typography: { ...d.value.typography, weight: 4 } } }) }))
        queueMicrotask(() => {
          console.log("m4 after Object.assign(d,...):", JSON.stringify(runs), "value:", s.value.typography.weight)
          dispose()
        })
      })
    })
  })
})
