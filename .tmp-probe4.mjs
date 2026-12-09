import { createRoot, createEffect, createComputed, createSignal, getOwner } from "solid-js"
import { createStore, produce } from "solid-js/store"

console.log("owner?", !!getOwner())
createRoot((dispose) => {
  const [sig, setSig] = createSignal(0)
  let r1 = 0
  createComputed(() => { void sig(); r1++ })
  console.log("computed initial", r1)
  setSig(1)
  console.log("computed after signal", r1)

  const [s, set] = createStore({ value: { typography: { weight: 1 } } })
  let r2 = 0
  createComputed(() => { void s.value.typography.weight; r2++ })
  console.log("store computed initial", r2)
  set("value","typography","weight", 2)
  console.log("store computed after set", r2, s.value.typography.weight)

  let r3 = 0
  createEffect(() => { void s.value.typography.weight; r3++ })
  console.log("effect initial", r3)
  set("value","typography","weight", 3)
  console.log("effect after set", r3)
  dispose()
})
