import { LENGTH } from './track'

// The clouds the desk floats in: banks low along both long sides of the
// table, well clear of the map and of the things lying beside it, and one
// bank across the far end. Like the furniture they were never under the
// roll: Props.jsx places them as they are and lets them drift. Three-free:
// imported eagerly.

// Where the banks start across the table (their middles: they reach about 2.5
// either side, clear of the furniture at 6 to 7.5), and how far they straggle outward
const INNER = 9.4
const STRAGGLE = 2.6
// One bank every so far along the sides, from behind the first stop to past the end
const STEP = 4.2
const FROM = -12
const TO = LENGTH + 10
// Cloud shapes to vary between (the builder's seeds)
const SHAPES = 4
// A bank is long across x: on the sides it is turned to lie along the table
const ALONG = Math.PI / 2

// Deterministic (mulberry32, as builders.js, which this file cannot import): the same sky on every visit
const random = (() => {
  let a = 7
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
})()

const bank = (x, s, extra = {}) => ({
  type: 'cloudBank',
  seed: 1 + Math.floor(random() * SHAPES),
  x,
  s,
  y: 0.2 + random() * 0.9,
  yaw: (random() - 0.5) * 0.6,
  scale: 1.5 + random() * 1.1,
  always: true,
  lite: true,
  ...extra,
})

const sides = []
for (let s = FROM, i = 0; s <= TO; s += STEP, i++) {
  for (const side of [-1, 1]) {
    const jitter = (random() - 0.5) * STEP * 0.6
    sides.push(bank(side * (INNER + random() * STRAGGLE), s + jitter, { lite: i % 2 === 0, yaw: ALONG + (random() - 0.5) * 0.6 }))
    // A second, further rank every other step, to thicken the wall
    if (i % 2 === (side > 0 ? 1 : 0)) {
      sides.push(bank(side * (INNER + STRAGGLE + 1.5 + random() * 2), s + jitter + STEP / 2, { lite: false, y: 0.6 + random() * 1.2, yaw: ALONG + (random() - 0.5) * 0.6 }))
    }
  }
}

// Across the far end, beyond the tail of the map
const end = []
for (let x = -11; x <= 11; x += 3.1) end.push(bank(x, LENGTH + 5 + random() * 3, { lite: Math.round(x) % 2 === 0 }))

export const CLOUDS = [...sides, ...end]
