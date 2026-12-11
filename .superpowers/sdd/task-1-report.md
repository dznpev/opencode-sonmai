# Task 1 implementation report

## Files changed

- `src/gui/preset.ts`
  - Added `MotionTier`, `EffectSpeed`, and `BackgroundOpacity` unions.
  - Extended `PresetEffects` with `speed`, `motionTier`, `backgroundOpacity`, and `aura`.
  - Added compatible defaults: `normal`, `standard`, `low`, and `false`.
  - Added enum validation with warning-and-default fallback while retaining intensity clamping from 0 to 100.
- `src/gui/definition.ts`
  - Extended the persisted `Effects` schema with the four new fields.
- `src/gui/settings/effects-section.tsx`
  - Added localized controls for effect speed, motion style, background opacity, and ambient aura.
  - Localized the existing background mode option labels.
- `src/gui/settings/tabs.ts`
  - Added searchable entries for the four new effects rows, including bilingual keywords.
- `src/gui/i18n/en.ts`
  - Added English labels, option labels, and explanatory descriptions for the new effects controls.
- `src/gui/i18n/vi.ts`
  - Added Vietnamese labels, option labels, and explanatory descriptions for the new effects controls.
- `src/gui/preset.test.ts`
  - Added coverage for legacy defaults, invalid-value fallback/warnings, and preservation of valid new values.

## Tests and verification

- `npm test` — passed: 171/171.
- `npm run typecheck` — passed.
- `git diff --check` — passed.
- Focused red/green parser test cycle was run before and after implementation.

## Decisions

- Kept `CURRENT_VERSION` at `1`; the new effect fields are optional at import/parse time and are filled from `DEFAULT_PRESET`, preserving existing preset version compatibility.
- Used the existing `Reader.oneOf` and `Reader.bool` paths so invalid values generate the same warnings and fallback behavior as existing preset fields.
- Used the existing SolidJS `SettingsRow`/`Select`/`Switch` patterns and `useTranslate` function for all new UI copy.
- Added option labels as i18n keys instead of hard-coded English so both explicit English and Vietnamese preset languages render correctly.
- Did not modify runtime effect composition or CSS, as required for Task 1.

## Concerns

- The referenced dated plan/spec files were not present in this isolated worktree, so implementation followed the task brief and existing project patterns. The available `.superpowers/sdd/effects-state-ledger.md` confirms the baseline but does not contain the full UI copy specification.
- `npm install` reported 17 dependency audit vulnerabilities (13 moderate, 1 high, 3 critical) and a deprecated transitive `glob` warning; no dependency changes were made.
- The new fields are persisted by the schema and exposed in the UI, but runtime/CSS behavior for those fields remains intentionally deferred to later tasks.
