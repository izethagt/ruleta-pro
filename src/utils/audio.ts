let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

function clampVolume(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Plays a selectable tick sound when a slice boundary crosses the pointer.
 */
export function playTickSound(soundId = "classic-tick", volume = 0.75): void {
  const vol = clampVolume(volume);
  if (vol <= 0.001) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const peak = vol * 0.35;

  switch (soundId) {
    case "soft-pop": {
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.032);
      gain.gain.setValueAtTime(peak * 0.9, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
      break;
    }
    case "arcade-blip": {
      osc.type = "square";
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.setValueAtTime(980, now + 0.014);
      gain.gain.setValueAtTime(peak * 0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
      break;
    }
    case "bell-ping": {
      osc.type = "sine";
      osc.frequency.setValueAtTime(1760, now);
      gain.gain.setValueAtTime(peak * 0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.085);
      break;
    }
    case "woodblock": {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1250, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.02);
      gain.gain.setValueAtTime(peak, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.032);
      break;
    }
    case "classic-tick":
    default: {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(950, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.035);
      gain.gain.setValueAtTime(peak, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
      break;
    }
  }
}

function playNotes(
  ctx: AudioContext,
  notes: { freq: number; delay: number; duration: number; type?: OscillatorType }[],
  peakVolume: number
): void {
  const now = ctx.currentTime;
  for (const n of notes) {
    const start = now + n.delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = n.type ?? "sine";
    osc.frequency.setValueAtTime(n.freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(peakVolume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + n.duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + n.duration + 0.02);
  }
}

/**
 * Plays the selected winner celebration sound (synthesized or custom audio file).
 */
export function playWinnerFanfare(
  soundId = "fanfare",
  volume = 0.8,
  customAudioDataUrl?: string | null
): void {
  const vol = clampVolume(volume);
  if (vol <= 0.001) return;

  if (soundId === "custom" && customAudioDataUrl) {
    const audio = new Audio(customAudioDataUrl);
    audio.volume = vol;
    void audio.play().catch((err) => console.error("Error playing custom audio:", err));
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;
  const peak = vol * 0.36;

  switch (soundId) {
    case "tada": {
      playNotes(
        ctx,
        [
          { freq: 523.25, delay: 0, duration: 0.14, type: "triangle" },
          { freq: 659.25, delay: 0.12, duration: 0.65, type: "triangle" },
          { freq: 783.99, delay: 0.12, duration: 0.65, type: "sine" },
          { freq: 1046.5, delay: 0.12, duration: 0.7, type: "sine" },
        ],
        peak * 0.85
      );
      break;
    }
    case "level-up": {
      playNotes(
        ctx,
        [
          { freq: 440, delay: 0, duration: 0.1, type: "square" },
          { freq: 554.37, delay: 0.08, duration: 0.1, type: "square" },
          { freq: 659.25, delay: 0.16, duration: 0.1, type: "square" },
          { freq: 880, delay: 0.24, duration: 0.45, type: "square" },
        ],
        peak * 0.45
      );
      break;
    }
    case "chime": {
      playNotes(
        ctx,
        [
          { freq: 1046.5, delay: 0, duration: 0.5, type: "sine" },
          { freq: 1318.5, delay: 0.11, duration: 0.55, type: "sine" },
          { freq: 1567.98, delay: 0.22, duration: 0.75, type: "sine" },
        ],
        peak * 0.7
      );
      break;
    }
    case "applause-synth": {
      playNotes(
        ctx,
        [
          { freq: 392.0, delay: 0, duration: 0.09, type: "triangle" },
          { freq: 392.0, delay: 0.1, duration: 0.09, type: "triangle" },
          { freq: 392.0, delay: 0.2, duration: 0.09, type: "triangle" },
          { freq: 523.25, delay: 0.32, duration: 0.65, type: "triangle" },
          { freq: 659.25, delay: 0.32, duration: 0.65, type: "sine" },
          { freq: 783.99, delay: 0.32, duration: 0.65, type: "sine" },
        ],
        peak * 0.85
      );
      break;
    }
    case "fanfare":
    default: {
      playNotes(
        ctx,
        [
          { freq: 523.25, delay: 0, duration: 0.25, type: "sine" },
          { freq: 659.25, delay: 0.09, duration: 0.25, type: "sine" },
          { freq: 783.99, delay: 0.18, duration: 0.25, type: "sine" },
          { freq: 1046.5, delay: 0.27, duration: 0.55, type: "sine" },
        ],
        peak
      );
      break;
    }
  }
}

/**
 * Plays a soft tumbling ball collision sound during Tombola mixing.
 */
export function playTombolaMixSound(volume = 0.75): void {
  const vol = clampVolume(volume);
  if (vol <= 0.001) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const freq = 320 + Math.random() * 280;

  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.6, now + 0.045);

  gain.gain.setValueAtTime(vol * 0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.055);
}

/**
 * Plays a crisp pop/drop chime when the winning Tombola ball exits the drum.
 */
export function playBallDropSound(volume = 0.8): void {
  const vol = clampVolume(volume);
  if (vol <= 0.001) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  playNotes(
    ctx,
    [
      { freq: 380, delay: 0, duration: 0.08, type: "sine" },
      { freq: 760, delay: 0.06, duration: 0.14, type: "triangle" },
    ],
    vol * 0.28
  );
}

/**
 * Uses the OS native offline speech synthesis to announce Bingo balls or Loteria cards.
 */
export function speakAnnouncement(text: string, localeOverride?: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    let lang = localeOverride || "es-GT";
    if (!localeOverride) {
      const saved = window.localStorage.getItem("ruleta_pro_lang");
      if (saved === "en") lang = "en-US";
      else if (saved === "pt") lang = "pt-BR";
    }
    utter.lang = lang;
    utter.rate = 0.96;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore TTS errors on unsupported environments
  }
}

/**
 * Plays a crisp metallic scissor-snip + rope snap sound for ¡Aguas! / Pastelazo.
 */
export function playRopeSnipSound(volume = 0.75): void {
  const vol = clampVolume(volume);
  if (vol <= 0.001) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Short filtered noise burst for metallic snip
  const sampleRate = ctx.sampleRate;
  const len = Math.floor(sampleRate * 0.08);
  const buffer = ctx.createBuffer(1, len, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.exp(-i / (sampleRate * 0.015));
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(2800, now);
  filter.Q.setValueAtTime(1.8, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol * 0.45, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);

  // Subtle low snap/twang
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(210, now + 0.015);
  osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
  oscGain.gain.setValueAtTime(vol * 0.25, now + 0.015);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(now + 0.015);
  osc.stop(now + 0.16);
}
