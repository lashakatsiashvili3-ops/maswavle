// მოკლე, რბილი ხმოვანი ეფექტები ბრაუზერის აუდიოთი (ფაილების გარეშე)
let ctx: AudioContext | null = null;
let on = true;
export const setSound = (v: boolean) => { on = v; };

type Note = [freq: number, start: number, dur: number, vol?: number];
function tones(notes: Note[], type: OscillatorType = 'sine') {
  if (!on) return;
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext; if (!AC) return;
    ctx = ctx || new AC(); if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + 0.01;
    for (const [f, st, d, vol = 0.12] of notes) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0, t0 + st); g.gain.linearRampToValueAtTime(vol, t0 + st + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + st + d);
      o.connect(g).connect(ctx.destination); o.start(t0 + st); o.stop(t0 + st + d + 0.05);
    }
  } catch { /* ხმა არასავალდებულოა */ }
}
const buzz = (ms: number | number[]) => { try { if (on) navigator.vibrate?.(ms); } catch { /* */ } };

export const sfx = {
  ok: () => tones([[660, 0, 0.18], [880, 0.08, 0.25]]),
  combo: (n: number) => { const b = 520 * Math.pow(1.06, Math.min(n, 10)); tones([[b, 0, 0.14], [b * 1.25, 0.07, 0.14], [b * 1.5, 0.14, 0.28]]); },
  no: () => { tones([[220, 0, 0.22, 0.09], [196, 0.1, 0.28, 0.08]], 'triangle'); buzz(40); },
  done: () => tones([[523, 0, 0.3], [659, 0.12, 0.3], [784, 0.24, 0.3], [1047, 0.36, 0.5]]),
  level: () => { tones([[392, 0, 0.25], [523, 0.15, 0.25], [659, 0.3, 0.25], [784, 0.45, 0.6], [1047, 0.6, 0.7]], 'triangle'); buzz([30, 40, 30]); },
  tick: () => tones([[880, 0, 0.05, 0.05]]),
  gift: () => tones([[784, 0, 0.2], [988, 0.1, 0.2], [1175, 0.2, 0.2], [1568, 0.3, 0.5]]),
};
