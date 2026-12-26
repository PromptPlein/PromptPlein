import CanvasBackground from '@/components/common/CanvasBackground';
import { rijksblauw } from '@/config/brandColors';
import {
  drawVignette,
  hexToRgb,
  mixRgb,
  rgbCss,
  seededRandom,
  type CanvasScene,
} from '@/lib/canvasScene';

// Wadden bij nacht: een sterrenhemel boven het wad die heel traag om de Poolster
// draait. Af en toe trekt er aan de linker- of rechterrand een rode vallende ster
// voorbij, zodat het midden rustig blijft.

type Star = { angle: number; distance: number; size: number; twinkle: number; phase: number };
type Shooting = { x: number; y: number; dx: number; start: number };
type State = {
  pole: { x: number; y: number };
  stars: Star[];
  shooting: Shooting | null;
  nextShooting: number;
  random: () => number;
};

const NIGHT = '#0c1a2e';
const HORIZON_GLOW = rgbCss(mixRgb(hexToRgb(rijksblauw[800]), hexToRgb(rijksblauw[600]), 0.4));

const sterren: CanvasScene<State> = {
  init(_ctx, W, H, dpr) {
    const random = seededRandom(41);
    const reach = Math.hypot(W, H);
    const count = Math.round((W * H) / (dpr * dpr) / 1800);
    const stars = Array.from({ length: count }, () => ({
      angle: random() * Math.PI * 2,
      distance: Math.sqrt(random()) * reach,
      size: (0.4 + Math.pow(random(), 3) * 1.4) * dpr,
      twinkle: 0.5 + random() * 2,
      phase: random() * Math.PI * 2,
    }));
    return { pole: { x: W * 0.16, y: H * 0.14 }, stars, shooting: null, nextShooting: 1.5, random };
  },

  draw(ctx, state, t, W, H, dpr) {
    const horizon = H * 0.86;
    const bg = ctx.createLinearGradient(0, 0, 0, horizon);
    bg.addColorStop(0, NIGHT);
    bg.addColorStop(0.7, rijksblauw[900]);
    bg.addColorStop(1, HORIZON_GLOW);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const rotation = t * 0.012;
    for (const s of state.stars) {
      const x = state.pole.x + Math.cos(s.angle + rotation) * s.distance;
      const y = state.pole.y + Math.sin(s.angle + rotation) * s.distance;
      if (x < 0 || x > W || y < 0 || y > horizon) continue;
      const alpha = 0.35 + 0.65 * (Math.sin(t * s.twinkle + s.phase) * 0.5 + 0.5);
      ctx.fillStyle = `rgba(217, 232, 240, ${alpha * 0.85})`;
      ctx.beginPath();
      ctx.arc(x, y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(217, 232, 240, 0.95)';
    ctx.beginPath();
    ctx.arc(state.pole.x, state.pole.y, 1.8 * dpr, 0, Math.PI * 2);
    ctx.fill();

    if (!state.shooting && t > state.nextShooting) {
      const fromLeft = state.random() < 0.5;
      state.shooting = {
        x: fromLeft ? W * (0.02 + state.random() * 0.2) : W * (0.78 + state.random() * 0.2),
        y: H * (0.05 + state.random() * 0.25),
        dx: fromLeft ? 1 : -1,
        start: t,
      };
    }
    if (state.shooting) {
      const shot = state.shooting;
      const p = (t - shot.start) / 0.9;
      if (p >= 1) {
        state.shooting = null;
        state.nextShooting = t + 3 + state.random() * 5;
      } else {
        const travelled = 260 * dpr * p;
        const x = shot.x + shot.dx * travelled;
        const y = shot.y + travelled * 0.45;
        const tailX = x - shot.dx * 90 * dpr;
        const tailY = y - 40 * dpr;
        const trail = ctx.createLinearGradient(x, y, tailX, tailY);
        trail.addColorStop(0, `rgba(213, 43, 30, ${Math.sin(Math.PI * p)})`);
        trail.addColorStop(1, 'rgba(213, 43, 30, 0)');
        ctx.strokeStyle = trail;
        ctx.lineWidth = 1.8 * dpr;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }
    }

    // Het wad, met een zweem licht vlak onder de horizon.
    ctx.fillStyle = NIGHT;
    ctx.fillRect(0, horizon, W, H - horizon);
    const shine = ctx.createLinearGradient(0, horizon, 0, H);
    shine.addColorStop(0, 'rgba(102, 164, 195, 0.18)');
    shine.addColorStop(1, 'rgba(102, 164, 195, 0)');
    ctx.fillStyle = shine;
    ctx.fillRect(0, horizon, W, H - horizon);

    drawVignette(ctx, W, H, 0.55);
  },
};

export default function SterrenBackground({ className = '' }: { className?: string }) {
  return <CanvasBackground scene={sterren} className={className} />;
}
