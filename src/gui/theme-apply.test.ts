import { test } from "node:test"
import assert from "node:assert/strict"
import { applyTheme, previewFor } from "./theme-apply.ts"
import { CURATED } from "./theme.ts"

function fake(overrides: { throwOnSet?: boolean; storage?: null } = {}) {
  const writes: [string, string][] = []
  const events: { type: string; init: StorageEventInit }[] = []
  return {
    writes,
    events,
    deps: {
      storage:
        overrides.storage === null
          ? null
          : {
              setItem(k: string, v: string) {
                if (overrides.throwOnSet) throw new Error("blocked")
                writes.push([k, v])
              },
            },
      dispatch: (e: Event) => events.push(e as unknown as { type: string; init: StorageEventInit }),
      makeEvent: (type: string, init: StorageEventInit) =>
        ({ type, init }) as unknown as Event,
    },
  }
}

test("applying a theme writes the app's key and announces it", () => {
  const f = fake()
  assert.equal(applyTheme("opencode-sonmai:ink", f.deps), true)
  assert.deepEqual(f.writes, [["opencode-theme-id", "opencode-sonmai:ink"]])
  assert.equal(f.events.length, 1)
  assert.equal(f.events[0]!.init.key, "opencode-theme-id")
  assert.equal(f.events[0]!.init.newValue, "opencode-sonmai:ink")
})

test("no storage means no write and a false result, so the UI can fall back", () => {
  const f = fake({ storage: null })
  assert.equal(applyTheme("opencode-sonmai:ink", f.deps), false)
  assert.deepEqual(f.writes, [])
  assert.equal(f.events.length, 0)
})

test("a blocked write reports false and never dispatches a lie", () => {
  const f = fake({ throwOnSet: true })
  assert.equal(applyTheme("opencode-sonmai:ink", f.deps), false)
  assert.equal(f.events.length, 0, "announcing a theme that did not persist would desync the app")
})

test("every curated theme yields a usable preview in both modes", () => {
  for (const theme of CURATED) {
    for (const mode of ["light", "dark"] as const) {
      const p = previewFor(theme, mode)
      for (const [k, v] of Object.entries(p)) {
        assert.match(v, /^#[0-9a-fA-F]{3,8}$/, `${theme.id}/${mode}/${k}`)
      }
      assert.notEqual(p.background, p.text, `${theme.id}/${mode} text must differ from its background`)
    }
  }
})

test("the preview distinguishes themes from each other", () => {
  const accents = CURATED.map((t) => previewFor(t, "dark").accent)
  assert.equal(new Set(accents).size > 1, true, "identical accents would make the cards useless")
})
