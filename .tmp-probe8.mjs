import { createRoot, createSignal, createComputed, createEffect, batch } from "./node_modules/solid-js/dist/solid.js"
createRoot(() => {
  const [a, setA] = createSignal(0)
  const log = []
  createComputed(() => log.push(a()))
  console.log("initial", JSON.stringify(log))
  setA(1)
  console.log("after setA(1)", JSON.stringify(log))
  setA(2)
  console.log("after setA(2)", JSON.stringify(log))
})
