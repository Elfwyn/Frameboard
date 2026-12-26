// Both decoders supply one peak every 2 ms. Combine five bins and measure
// attacks against a short, trailing envelope so sustained notes don't vote.
/**
 * Estimate the pulse from waveform peaks.
 * @param peaks - Peak amplitudes at two-millisecond intervals.
 * @returns Attack strengths and estimated tempo.
 */
export function analyseBeats(peaks: Uint8Array) {
  const attacks = new Float32Array(Math.floor(peaks.length / 5))
  let envelope = 0
  let energy = 0
  let mean = 0
  for (let i = 0; i < attacks.length; i++) {
    let level = 0
    for (let j = 0; j < 5; j++) level += peaks[5 * i + j]
    level = Math.log1p(level / 100)
    const attack = Math.max(0, level - envelope)
    attacks[i] = attack
    energy += attack * attack
    mean += attack
    envelope += (level - envelope) * 0.43
  }
  const n = attacks.length
  if (energy < 0.1 || n < 180) return { bpm: 0, attacks }
  // Score several multiples of each candidate period. Fractional lags
  // distinguish e.g. 83.33 from 83 ticks over the course of a bar.
  const baseline = (mean * mean) / n
  const corr = new Float64Array(802)
  for (let lag = 29; lag <= Math.min(801, n - 1); lag++) {
    let sum = 0
    for (let j = lag; j < n; j++) sum += attacks[j] * attacks[j - lag]
    corr[lag] = (sum - baseline * (1 - lag / n)) / energy
  }
  let best = 0.025
  let bpm = 0
  for (let candidate = 60; candidate <= 200; candidate += 0.1) {
    const period = 6000 / candidate
    let score = 0
    let weights = 0
    for (let i = 1; i <= 8 && i * period < n * 0.8; i++) {
      const t = period * i,
        a = Math.floor(t)
      score += (corr[a] + (t - a) * (corr[a + 1] - corr[a])) / Math.sqrt(i)
      weights += 1 / Math.sqrt(i)
    }
    if (weights && score / weights > best) {
      best = score / weights
      bpm = Math.round(candidate * 10) / 10
    }
  }
  return { bpm, attacks }
}

// Fold nearby attacks into a phase histogram. Resolve each proposed pulse
// against the local transient, allowing for small variations in playing.
/**
 * Align a pulse grid to nearby audio attacks.
 * @param attacks - Attack strengths.
 * @param bpm - Beats per minute.
 * @param every - Number of pulses between marks.
 * @param anchor - Optional phase reference in seconds.
 * @returns Proposed times in seconds.
 */
export function suggestBeats(attacks: Float32Array, bpm: number, every: number, anchor?: number) {
  if (!Number.isFinite(bpm) || bpm < 30 || bpm > 300 || ![1, 2, 4, 8].includes(every)) return []
  const period = 6000 / bpm
  const step = period * every
  const size = Math.round(step)
  const votes = new Float64Array(size)
  for (let i = 0; i < attacks.length; i++) {
    const bin = Math.round((i * size) / step) % size
    for (let d = -3; d <= 3; d++) votes[(bin + d + size) % size] += (4 - Math.abs(d)) * attacks[i] ** 2
  }
  let phase = 0
  for (let i = 1; i < size; i++) if (votes[i] > votes[phase]) phase = i
  const first = anchor === undefined ? (phase * step) / size : (anchor * 100) % step
  const out: number[] = []
  const window = Math.min(8, Math.floor(period * 0.12))
  for (let t = first; t < attacks.length; t += step) {
    const center = Math.round(t)
    let pick = center
    if (center !== Math.round((anchor ?? -1) * 100)) {
      let best = 0
      for (
        let j = Math.max(0, center - window);
        j <= Math.min(attacks.length - 1, center + window);
        j++
      ) {
        const score = attacks[j] - 0.025 * Math.abs(j - center)
        if (score > best) {
          best = score
          pick = j
        }
      }
    }
    if (pick > 0 && pick < attacks.length) out.push(pick / 100)
  }
  return out
}
