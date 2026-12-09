import { createRoot, createSignal, createComputed, createEffect } from "solid-js"
createRoot(() => {
  const [sig, setSig] = createSignal(0)
  const seen = []
  createComputed(() => { seen.push(sig()) })
  console.log("computed seen:", JSON.stringify(seen))
  setSig(1)
  console.log("after setSig(1):", JSON.stringify(seen))
  const seen2 = []
  createEffect(() => { seen2.push(sig()) })
  console.log("effect seen:", JSON.stringify(seen2))
  setSig(2)
  console.log("after setSig(2):", JSON.stringify(seen2))
})
