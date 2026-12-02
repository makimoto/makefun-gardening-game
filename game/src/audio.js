// audio.js — feedback chirps synthesized with WebAudio, no files.
// Each action maps to a two-note sweep: planting rises, watering
// falls like pouring, harvesting jumps up, and a refused action
// buzzes low. The context is created lazily inside the first user
// gesture, and every failure path is swallowed — sound is a garnish,
// never a reason for the game to break.
const TONES = {
  plant: [330, 470],
  water: [730, 380],
  harvest: [480, 770],
  error: [260, 140],
};

let sharedContext = null;

export function blip(action) {
  if (!action || !window.AudioContext) return;
  const sweep = TONES[action];
  if (!sweep) return;
  try {
    sharedContext ??= new AudioContext();
    if (sharedContext.state === 'suspended') {
      sharedContext.resume().catch(() => {});
    }
    const now = sharedContext.currentTime;
    const oscillator = sharedContext.createOscillator();
    const gain = sharedContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(sweep[0], now);
    oscillator.frequency.exponentialRampToValueAtTime(sweep[1], now + 0.12);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    oscillator.connect(gain);
    gain.connect(sharedContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.15);
  } catch {
    // Browsers that restrict playback simply stay silent.
  }
}
