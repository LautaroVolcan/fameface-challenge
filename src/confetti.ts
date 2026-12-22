interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  color: string;
  wobble: number;
}

const GRAVITY = 0.28;
const DRAG = 0.992;

/** Canvas confetti: two cannons from the bottom corners, then a short rain from the top. */
export function launchConfetti(colors: string[], durationMs = 5000): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.className = "confetti";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);
  document.body.append(canvas);

  const pick = () => colors[Math.floor(Math.random() * colors.length)];
  const pieces: Piece[] = [];

  const cannon = (x: number, angleDeg: number, count: number) => {
    for (let i = 0; i < count; i++) {
      const angle = ((angleDeg + (Math.random() - 0.5) * 38) * Math.PI) / 180;
      const speed = 15 + Math.random() * 13;
      pieces.push({
        x,
        y: height + 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        w: 6 + Math.random() * 6,
        h: 9 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.4,
        color: pick(),
        wobble: Math.random() * Math.PI * 2,
      });
    }
  };
  const rain = (count: number) => {
    for (let i = 0; i < count; i++) {
      pieces.push({
        x: Math.random() * width,
        y: -20,
        vx: (Math.random() - 0.5) * 3,
        vy: 2 + Math.random() * 3,
        w: 6 + Math.random() * 5,
        h: 9 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.3,
        color: pick(),
        wobble: Math.random() * Math.PI * 2,
      });
    }
  };

  cannon(0, -62, 70);
  cannon(width, -118, 70);

  const start = performance.now();
  const frame = (now: number) => {
    const t = now - start;
    ctx.clearRect(0, 0, width, height);
    if (t < 2400) rain(2);

    const fade = t > durationMs - 700 ? Math.max(0, (durationMs - t) / 700) : 1;
    ctx.globalAlpha = fade;
    for (const p of pieces) {
      p.vx *= DRAG;
      p.vy = p.vy * DRAG + GRAVITY;
      p.x += p.vx + Math.sin(p.wobble) * 0.6;
      p.y += p.vy;
      p.rot += p.vr;
      p.wobble += 0.08;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      // Squash the height as it spins so it reads as a flipping piece of paper.
      ctx.fillRect(-p.w / 2, (-p.h / 2) * Math.abs(Math.cos(p.wobble)), p.w, p.h * Math.abs(Math.cos(p.wobble)) + 1);
      ctx.restore();
    }

    if (t < durationMs) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
