import { test } from "node:test"
import assert from "node:assert/strict"
import {
  LETTER_SPACING_SPEC,
  LINE_HEIGHT_SPEC,
  SCALE_SPEC,
  WEIGHT_SPEC,
  formatDisplay,
  parseClamped,
  parseInRange,
  stepDisplay,
} from "./number-field.ts"

test("a partial or out-of-range value is not applied while typing", () => {
  assert.equal(parseInRange("5", WEIGHT_SPEC), null)
  assert.equal(parseInRange("", WEIGHT_SPEC), null)
  assert.equal(parseInRange("-", WEIGHT_SPEC), null)
  assert.equal(parseInRange("530", WEIGHT_SPEC), 530)
  assert.equal(parseInRange("950", WEIGHT_SPEC), null)
})

test("committing clamps instead of rejecting", () => {
  assert.equal(parseClamped("950", WEIGHT_SPEC), 900)
  assert.equal(parseClamped("5", WEIGHT_SPEC), 100)
  assert.equal(parseClamped("nope", WEIGHT_SPEC), null)
  assert.equal(parseClamped("-0.5", LETTER_SPACING_SPEC), -0.1)
})

test("steps clamp and round", () => {
  assert.equal(stepDisplay(440, WEIGHT_SPEC, 1), 490)
  assert.equal(stepDisplay(900, WEIGHT_SPEC, 1), 900)
  assert.equal(stepDisplay(1.0, LINE_HEIGHT_SPEC, -1), 1.0)
})

test("scale shows percent and stores a fraction", () => {
  assert.equal(SCALE_SPEC.toStored(105), 1.05)
  assert.equal(SCALE_SPEC.toDisplay(1.05), 105)
  assert.equal(formatDisplay(1.5, LINE_HEIGHT_SPEC), "1.50")
  assert.equal(formatDisplay(0.01, LETTER_SPACING_SPEC), "0.010")
})
