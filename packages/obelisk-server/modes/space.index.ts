import { scaleColor } from '../panel/color';
import type { ModeState } from '../panel/types';

const starColor = 0xf4f4f4;
const tintedStarColors = [0xdce8ff, 0xffead6];
const meteorColor = 0xfff5e5;
let timer: NodeJS.Timeout;

interface Glint {
  start: number;
  duration: number;
  strength: number;
}

function init({ matrix }: ModeState) {
  const width = matrix.width();
  const height = matrix.height();
  const startedAt = performance.now();
  const stars = new Map<number, { color: number; glint?: Glint }>();
  const count = Math.min(512, Math.ceil(width * height / 12));
  const brightCount = Math.max(1, Math.round(count / 28));
  const twinkleCount = Math.round((count - brightCount) * .16);
  while (stars.size < count) {
    const index = Math.floor(Math.random() * width * height);
    if (stars.has(index)) continue;

    const bright = stars.size < brightCount;
    const twinkles = !bright && stars.size < brightCount + twinkleCount;
    const tint = bright && Math.random() < .4
      ? tintedStarColors[Math.floor(Math.random() * tintedStarColors.length)]
      : starColor;
    // Give animated faint stars a visible resting point at low panel brightness.
    const brightness = bright ? .74 + Math.random() * .24
      : twinkles ? .36 + .19 * Math.random() ** 2
        : .11 + .39 * Math.random() ** 2.7;
    const glint = bright || twinkles ? {
      start: startedAt + 300 + Math.random() * 4200,
      duration: 380 + Math.random() * 650,
      strength: bright ? .018 : .34 - .3 * brightness,
    } : undefined;
    stars.set(index, { color: scaleColor(tint, brightness), glint });
  }

  function newMeteor(start: number) {
    const horizontal = width >= height;
    const span = (horizontal ? width : height) - 1;
    const crossSpan = (horizontal ? height : width) - 1;
    const along = Math.random() < .5 ? 0 : span;
    const across = Math.random() * crossSpan;
    const forward = span - 2 * along;
    const sideways = Math.random() * crossSpan - across;
    const distance = Math.max(1, Math.hypot(forward, sideways));
    return {
      start,
      // Limit pixel speed so the short tail still reads clearly on larger panels.
      duration: Math.max(740 + Math.random() * 240, distance * 6),
      x: horizontal ? along : across,
      y: horizontal ? across : along,
      dx: horizontal ? forward : sideways,
      dy: horizontal ? sideways : forward,
      distance,
      tailLength: Math.min(9, Math.max(1, Math.round(distance * .32))),
    };
  }

  let meteor = newMeteor(startedAt + 30_000 + Math.random() * 30_000);

  function paint() {
    const now = performance.now();
    matrix.clear();

    for (const [index, { color, glint }] of stars) {
      let visibleColor = color;
      if (glint && now >= glint.start) {
        const progress = (now - glint.start) / glint.duration;
        if (progress >= 1) {
          glint.start = now + 650 + Math.random() * 3200;
          glint.duration = 380 + Math.random() * 650;
        } else {
          const shimmer = Math.sin(Math.PI * progress) ** 2;
          visibleColor = scaleColor(color, 1 + glint.strength * shimmer);
        }
      }
      matrix.fgColor(visibleColor).setPixel(index % width, Math.floor(index / width));
    }

    const head = (now - meteor.start) / meteor.duration;
    const tailEnd = 1 + meteor.tailLength / meteor.distance;
    const meteorVisible = head >= 0 && head <= tailEnd;
    if (head > tailEnd) {
      meteor = newMeteor(now + 55_000 + Math.random() * 65_000);
    } else if (meteorVisible) {
      const edgeTolerance = .5 / meteor.distance;
      for (let i = meteor.tailLength; i >= 0; i--) {
        const progress = head - i / meteor.distance;
        if (progress < -edgeTolerance || progress > 1 + edgeTolerance) continue;
        const position = Math.max(0, Math.min(1, progress));
        const x = Math.round(meteor.x + meteor.dx * position);
        const y = Math.round(meteor.y + meteor.dy * position);
        const strength = (1 - i / (meteor.tailLength + 1)) ** 1.15;
        matrix.fgColor(scaleColor(meteorColor, strength)).setPixel(x, y);
      }
    }

    matrix.sync();
    timer = setTimeout(paint, meteorVisible ? 20 : 40);
  }

  paint();
}

export const Space = {
  init,
  deactivate() { clearTimeout(timer); },
};
