// Casino sound, all synthesised with Web Audio: lounge chords, a murmuring crowd, distant chip clinks,
// and the card / chip / win effects of the blackjack table. Starts on the first user gesture (browser autoplay rules).
export function casinoAudio() {
  let ctx: AudioContext | undefined
  let master: GainNode | undefined
  let muted = false
  let timers: number[] = []

  const noiseBuffer = (c: AudioContext, brown: boolean) => {
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const d = b.getChannelData(0)
    let last = 0
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1
      d[i] = brown ? (last = (last + 0.02 * w) / 1.02) * 3.5 : w
    }
    return b
  }

  function start() {
    if (ctx) return void ctx.resume()
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 0.8
    master.connect(ctx.destination)
    const c = ctx

    // Crowd: brown noise through a voice-band filter, swelling slowly.
    const crowd = c.createBufferSource()
    crowd.buffer = noiseBuffer(c, true)
    crowd.loop = true
    const band = c.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 520
    band.Q.value = 0.8
    const crowdGain = c.createGain()
    crowdGain.gain.value = 0.05
    const lfo = c.createOscillator()
    const lfoGain = c.createGain()
    lfo.frequency.value = 0.13
    lfoGain.gain.value = 0.02
    lfo.connect(lfoGain).connect(crowdGain.gain)
    crowd.connect(band).connect(crowdGain).connect(master)
    crowd.start()
    lfo.start()

    // Lounge: soft electric-piano chords, ii–V–I–vi in D♭, one chord every 3.2 s.
    const chords = [[63, 66, 70, 73], [56, 60, 63, 66], [61, 65, 68, 72], [58, 61, 65, 68]]
    let n = 0
    const chord = () => {
      const t = c.currentTime
      for (const m of chords[n++ % chords.length]!) {
        const o = c.createOscillator()
        const g = c.createGain()
        o.type = 'triangle'
        o.frequency.value = 440 * 2 ** ((m - 69) / 12)
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(0.014, t + 0.08)
        g.gain.exponentialRampToValueAtTime(0.0005, t + 3.1)
        o.connect(g).connect(master!)
        o.start(t)
        o.stop(t + 3.2)
      }
      const bass = c.createOscillator()
      const bg = c.createGain()
      bass.frequency.value = 440 * 2 ** ((chords[(n - 1) % chords.length]![0]! - 12 - 69) / 12)
      bg.gain.setValueAtTime(0.04, t)
      bg.gain.exponentialRampToValueAtTime(0.001, t + 1.5)
      bass.connect(bg).connect(master!)
      bass.start(t)
      bass.stop(t + 1.6)
    }
    chord()
    timers.push(window.setInterval(chord, 3200))
    // Far-off chips at other tables, at random moments.
    const far = () => {
      chips(0.25)
      timers.push(window.setTimeout(far, 2500 + Math.random() * 6000))
    }
    timers.push(window.setTimeout(far, 3000))
  }

  // A chip clack: two short metallic pings and a click.
  function chips(level = 1) {
    if (!ctx || !master) return
    const t = ctx.currentTime
    for (let i = 0; i < 3; i++) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.value = 2400 + Math.random() * 1800
      const at = t + i * (0.04 + Math.random() * 0.03)
      g.gain.setValueAtTime(0.06 * level, at)
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.09)
      o.connect(g).connect(master)
      o.start(at)
      o.stop(at + 0.1)
    }
  }

  // A card sliding off the shoe: a short burst of filtered white noise.
  function card() {
    if (!ctx || !master) return
    const s = ctx.createBufferSource()
    s.buffer = noiseBuffer(ctx, false)
    const f = ctx.createBiquadFilter()
    f.type = 'highpass'
    f.frequency.value = 2500
    const g = ctx.createGain()
    const t = ctx.currentTime
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14)
    s.connect(f).connect(g).connect(master)
    s.start(t, Math.random())
    s.stop(t + 0.15)
  }

  // Rising arpeggio for a win, a longer fanfare for a blackjack.
  function win(big: boolean) {
    if (!ctx || !master) return
    const t = ctx.currentTime
    const notes = big ? [72, 76, 79, 84, 88, 91] : [72, 76, 79, 84]
    notes.forEach((m, i) => {
      const o = ctx!.createOscillator()
      const g = ctx!.createGain()
      o.type = 'triangle'
      o.frequency.value = 440 * 2 ** ((m - 69) / 12)
      const at = t + i * 0.09
      g.gain.setValueAtTime(0.05, at)
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.5)
      o.connect(g).connect(master!)
      o.start(at)
      o.stop(at + 0.5)
    })
  }

  return {
    start,
    card,
    chips,
    win,
    setMuted(m: boolean) {
      muted = m
      if (ctx && master) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.05)
    },
    dispose() {
      timers.forEach((id) => (clearInterval(id), clearTimeout(id)))
      timers = []
      void ctx?.close()
      ctx = undefined
    },
  }
}
