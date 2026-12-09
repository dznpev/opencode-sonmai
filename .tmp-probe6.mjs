import { createRoot, createSignal, createComputed, createEffect } from "solid-js"
import { createStore } from "solid-js/store"
createRoot(() => {
  const [sig, setSig] = createSignal(0)
  const seen = []
  createComputed(() => { seen.push(sig()) })
  setSig(1)
  console.log("sync:", JSON.stringify(seen))
  queueMicrotask(() => {
    console.log("microtask:", JSON.stringify(seen))
    setSig(2)
    console.log("sync2:", JSON.stringify(seen))
    queueMicrotask(() => {
      console.log("microtask2:", JSON.stringify(seen))
      const [s, set] = createStore({ a: { b: 1 } })
      const seen2 = []
      createEffect(() => { seen2.push(s.a.b) })
      queueMicrotask(() => {
        console.log("effect initial:", JSON.stringify(seen2))
        set("a","b",2)
        console.log("effect sync after set:", JSON.stringify(seen2))
        queueMicrotask(() => {
          console.log("effect microtask after set:", JSON.stringify(seen2))
        })
      })
    })
  })
})
