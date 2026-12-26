import CanvasBackground from '@/components/common/CanvasBackground';
import { rijksblauw, nadruk } from '@/config/brandColors';
import { drawVignette, seededRandom, type CanvasScene } from '@/lib/canvasScene';

// Alinea's die zich vanzelf schrijven: regels als balkjes, met een rode cursor
// voorop. Is een alinea af, dan knippert de cursor even, vervaagt de tekst en
// begint hij opnieuw. Elk blok loopt op zijn eigen tempo.

type Block = { x: number; y: number; lines: number[]; total: number; speed: number; offset: number; heading: boolean };

const alineas: CanvasScene<{ blocks: Block[] }> = {
  init(_ctx, W, H, dpr) {
    const random = seededRandom(67);
    const cellW = 300 * dpr;
    const cellH = 190 * dpr;
    const cols = Math.max(1, Math.ceil(W / cellW));
    const rows = Math.max(1, Math.ceil(H / cellH));
    const blocks: Block[] = [];
    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        const x = cx * cellW + 24 * dpr + random() * 20 * dpr;
        const y = cy * cellH + 24 * dpr + random() * 20 * dpr;
        const width = cellW * (0.6 + random() * 0.2);
        const count = 4 + Math.floor(random() * 5);
        // De laatste regel van een alinea is korter.
        const lines = Array.from({ length: count }, (_, i) =>
          width * (i === count - 1 ? 0.3 + random() * 0.4 : 0.82 + random() * 0.18),
        );
        const total = lines.reduce((sum, w) => sum + w, 0);
        blocks.push({ x, y, lines, total, speed: (90 + random() * 70) * dpr, offset: random() * 20, heading: random() < 0.35 });
      }
    }
    return { blocks };
  },

  draw(ctx, { blocks }, t, W, H, dpr) {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, rijksblauw[800]);
    bg.addColorStop(1, rijksblauw[900]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const lineHeight = 15 * dpr;
    const bar = 5 * dpr;
    for (const b of blocks) {
      const writeTime = b.total / b.speed;
      const cycle = writeTime + 4;
      const local = (t + b.offset) % cycle;
      const written = Math.min(b.total, local * b.speed);
      const fade = local > cycle - 1 ? cycle - local : 1;
      let left = written;
      let y = b.y + (b.heading ? 22 * dpr : 0);
      let cursor: [number, number] | null = null;

      if (b.heading) {
        ctx.fillStyle = `rgba(179, 210, 225, ${0.34 * fade})`;
        ctx.fillRect(b.x, b.y, b.lines[0] * 0.45 * Math.min(1, local / 0.6), 8 * dpr);
      }
      for (const w of b.lines) {
        if (left <= 0) break;
        const shown = Math.min(w, left);
        ctx.fillStyle = `rgba(140, 187, 210, ${0.24 * fade})`;
        ctx.fillRect(b.x, y, shown, bar);
        cursor = [b.x + shown + 3 * dpr, y];
        left -= w;
        y += lineHeight;
      }
      // Tijdens het schrijven staat de cursor vast, daarna knippert hij.
      const blinkOn = written < b.total || Math.floor(t * 2) % 2 === 0;
      if (cursor && local < writeTime + 2.5 && blinkOn) {
        ctx.fillStyle = nadruk;
        ctx.fillRect(cursor[0], cursor[1] - 3 * dpr, 2 * dpr, bar + 6 * dpr);
      }
    }

    drawVignette(ctx, W, H, 0.82);
  },
};

export default function AlineasBackground({ className = '' }: { className?: string }) {
  return <CanvasBackground scene={alineas} className={className} />;
}
