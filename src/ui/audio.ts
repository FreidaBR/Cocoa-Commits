// Quiet original music-box phrase, synthesized only after the visitor opts in.
export function bells() {
  const ctx = new AudioContext()
  const tune = [
    72, 76, 79, 84, 83, 79, 76, 0, 74, 77, 81, 79, 76, 74, 72, 0, 69, 72, 76, 79, 81, 76, 74, 0, 67, 71,
    74, 77, 76, 74, 72, 0,
  ]
  let i = 0
  function strike(n: number, volume: number) {
    if (!n) return
    const tone = ctx.createOscillator(),
      gain = ctx.createGain()
    tone.frequency.value = 440 * 2 ** ((n - 69) / 12)
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.6)
    tone.connect(gain).connect(ctx.destination)
    tone.start()
    tone.stop(ctx.currentTime + 1.7)
  }
  function next() {
    if (i % 4 === 0) strike([48, 55, 50, 48, 45, 53, 43, 48][i / 4], 0.038)
    strike(tune[i], 0.045)
    i = (i + 1) % tune.length
  }
  next()
  const timer = setInterval(next, 385)
  return () => {
    clearInterval(timer)
    void ctx.close()
  }
}
