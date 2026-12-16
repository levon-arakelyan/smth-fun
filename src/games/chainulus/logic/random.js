// Random helpers. `random` is a function like Math.random.

/** A whole number from `min` to `max`, both included. */
export const randomInt = (random, { min, max }) => min + Math.floor(random() * (max - min + 1))

export const pick = (random, list) => list[Math.floor(random() * list.length)]

/** A shuffled copy of `list`. */
export function shuffle(random, list) {
  const result = [...list]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
