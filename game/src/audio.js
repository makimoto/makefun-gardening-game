// audio.js — tiny WebAudio feedback blips, no audio files.
// One job: a short two-tone chirp per action (plant, water, harvest,
// error), created lazily on first use and silently skipped wherever
// the browser refuses playback.
let context;

export function blip(action) {
  if (!action || !window.AudioContext) return;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') context.resume().catch(() => {});
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    const now = context.currentTime;
    const [from, to] = { plant: [330, 470], water: [730, 380], harvest: [480, 770], error: [260, 140] }[action];
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(from, now);
    oscillator.frequency.exponentialRampToValueAtTime(to, now + 0.12);
    volume.gain.setValueAtTime(0.065, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    oscillator.connect(volume).connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.15);
  } catch {
    // Audio is optional on browsers that restrict playback.
  }
}
