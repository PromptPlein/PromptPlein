import CanvasBackground from '@/components/common/CanvasBackground';
import { rijksblauw, nadruk } from '@/config/brandColors';
import { drawVignette, seededRandom, type CanvasScene } from '@/lib/canvasScene';

// Schuine regen in drie lagen: ver weg fijn en traag, dichtbij langer en sneller.
// Eens in de paar seconden valt er aan de linker- of rechterrand één rode streep.

type Layer = { count: number; length: number; speed: number; alpha: number; width: number };
type Drop = { layer: number; x: number; y: number; v: number };
type Red = { x: number; y: number };
type State = {
  layers: Layer[];
  drops: Drop[];
  red: Red | null;
  nextRed: number;
  lastT: number | null;
  random: () => number;
};

/** Hoe schuin de regen valt: horizontale verschuiving per pixel omlaag. */
const SLANT = 0.22;

const regen: CanvasScene<State> = {
  init(_ctx, W, H, dpr) {
    const random = seededRandom(31);
    const area = (W * H) / (dpr * dpr);
    const layers: Layer[] = [
      { count: area / 3200, length: 10, speed: 260, alpha: 0.12, width: 0.8 },
      { count: area / 6000, length: 18, speed: 420, alpha: 0.2, width: 1 },
      { count: area / 14000, length: 30, speed: 640, alpha: 0.3, width: 1.3 },
    ];
    const drops: Drop[] = [];
    layers.forEach((l, layer) => {
      for (let i = 0; i < l.count; i++) {
        drops.push({ layer, x: random() * W * 1.2, y: random() * H, v: 0.8 + random() * 0.4 });
      }
    });
    return { layers, drops, red: null, nextRed: 2, lastT: null, random };
  },

  draw(ctx, state, t, W, H, dpr) {
    const dt = state.lastT === null ? 0 : Math.max(0, Math.min(0.1, t - state.lastT));
    state.lastT = t;

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, rijksblauw[800]);
    bg.addColorStop(1, rijksblauw[900]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.lineCap = 'round';
    for (const d of state.drops) {
      const l = state.layers[d.layer];
      const step = l.speed * d.v * dpr * dt;
      d.y += step;
      d.x -= step * SLANT;
      if (d.y > H + 40 * dpr) {
        d.y = -40 * dpr * state.random();
        d.x = state.random() * W * 1.2;
      }
      if (d.x < -40 * dpr) d.x += W * 1.2;
      const len = l.length * dpr;
      ctx.strokeStyle = `rgba(179, 210, 225, ${l.alpha})`;
      ctx.lineWidth = l.width * dpr;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + len * SLANT, d.y - len);
      ctx.stroke();
    }

    if (!state.red && t > state.nextRed) {
      const side = state.random() < 0.5 ? state.random() * 0.28 : 0.72 + state.random() * 0.28;
      state.red = { x: side * W + H * SLANT * 0.5, y: -30 * dpr };
    }
    if (state.red) {
      const step = 520 * dpr * dt;
      state.red.y += step;
      state.red.x -= step * SLANT;
      const len = 34 * dpr;
      ctx.strokeStyle = nadruk;
      ctx.lineWidth = 1.6 * dpr;
      ctx.beginPath();
      ctx.moveTo(state.red.x, state.red.y);
      ctx.lineTo(state.red.x + len * SLANT, state.red.y - len);
      ctx.stroke();
      if (state.red.y > H + len) {
        state.red = null;
        state.nextRed = t + 3 + state.random() * 4;
      }
    }

    drawVignette(ctx, W, H, 0.7);
  },
};

export default function RegenBackground({ className = '' }: { className?: string }) {
  return <CanvasBackground scene={regen} className={className} />;
}
