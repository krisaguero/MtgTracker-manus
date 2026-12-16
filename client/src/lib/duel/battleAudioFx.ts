import type { TurnLogEntry } from './types';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak = 0.08,
  delaySec = 0
) {
  const startAt = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, startAt);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startAt + durationSec);

  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(gainPeak, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + durationSec + 0.02);
}

/**
 * Procedural Web Audio API sound cues for AI Battle Audio.
 * Requires zero external MP3/WAV assets and works offline.
 */
export function playBattleCue(cue: TurnLogEntry['cue'], enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  switch (cue) {
    case 'commander':
      playTone(ctx, 220, 440, 0.16, 'triangle', 0.09, 0);
      playTone(ctx, 330, 660, 0.22, 'triangle', 0.08, 0.12);
      break;
    case 'combat':
      playTone(ctx, 180, 75, 0.14, 'sawtooth', 0.08, 0);
      break;
    case 'twist':
      playTone(ctx, 520, 880, 0.18, 'sine', 0.07, 0);
      playTone(ctx, 880, 520, 0.2, 'sine', 0.06, 0.14);
      break;
    case 'lethal':
      playTone(ctx, 293.66, 440, 0.18, 'triangle', 0.09, 0);
      playTone(ctx, 440, 587.33, 0.22, 'triangle', 0.09, 0.14);
      playTone(ctx, 587.33, 880, 0.35, 'sine', 0.1, 0.28);
      break;
    case 'cast':
    default:
      playTone(ctx, 392, 523.25, 0.11, 'sine', 0.05, 0);
      break;
  }
}
