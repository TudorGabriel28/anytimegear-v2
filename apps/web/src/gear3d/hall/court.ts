/** The hero floor markings: several sports painted over each other. */
import { arc, dashes, floorMesh, paintLine, rect, segment, type Line } from '../scene/courtLines.ts'
import { LINE_HEX } from '../theme.ts'

const CHALK = '#E4EEEC'

export const FADE = { centre: [0.5, -6] as [number, number], near: 4.5, far: 13.5 }

export function buildCourt(): { floor: ReturnType<typeof floorMesh>; lines: (Line & { delay: number })[] } {
  const W = 0.062
  const marks: [Parameters<typeof paintLine>[0], string, number, number][] = [
    // Centre circle and halfway line (white).
    [arc(1.1, -7.2, 1.55, -90, 270), LINE_HEX.yellow, W, 0.25],
    [segment([-11, -6.1], [13, -8.6]), CHALK, W * 0.8, 0],
    // Basketball three-point arc and key.
    [[[-1.55, 0], ...arc(2.1, -5.2, 3.65, 180, 0, 2.6), [5.75, 0]].map(([x, z]) => (z === 0 ? [x!, -20] : [x!, z!]) as [number, number]), LINE_HEX.red, W, 0.12],
    [rect(2.1, -13.5, 2.4, 11), LINE_HEX.red, W * 0.8, 0.4],
    [arc(2.1, -8, 0.95, 0, 180), LINE_HEX.red, W * 0.8, 0.55],
    // Volleyball court and attack line.
    [rect(2.6, -6.6, 7.4, 5.2), LINE_HEX.blue, W, 0.05],
    [segment([0.2, -9.2], [0.2, -4]), LINE_HEX.blue, W * 0.8, 0.45],
    // Badminton, with its doubled side lines.
    [rect(-0.9, -6.4, 4.6, 6.6), LINE_HEX.lime, W * 0.7, 0.18],
    [rect(-0.9, -6.4, 3.9, 6.6), LINE_HEX.lime, W * 0.55, 0.32],
    [segment([-0.9, -9.7], [-0.9, -3.1]), LINE_HEX.lime, W * 0.55, 0.5],
    // Handball goal area: solid arc plus the dashed free-throw arc.
    [arc(-2.4, -2.6, 2.3, 180, 360, 1.9), LINE_HEX.sky, W, 0.3],
    [dashes(arc(-2.4, -2.6, 3.2, 185, 355, 2.7), 0.32, 0.22), LINE_HEX.sky, W * 0.8, 0.48],
    // The neighbouring court, fading into the far end of the hall.
    [rect(-3.2, -15, 7, 6), LINE_HEX.blue, W, 0.35],
    [arc(3.8, -13.6, 1.5, -90, 270), LINE_HEX.sky, W, 0.55],
    [segment([-13, -12.4], [14, -13.6]), LINE_HEX.lime, W, 0.2],
    // A long side line running towards the hall.
    [segment([4.6, 0], [7.4, -21]), CHALK, W * 0.8, 0.08],
    [arc(6.3, -4.4, 0.75, -90, 270), CHALK, W * 0.7, 0.6],
  ]
  return {
    floor: floorMesh(70, FADE, [2.4, -6.5], 1.3),
    lines: marks.map(([path, color, width, delay], i) => ({ ...paintLine(path, color, width, FADE, i), delay })),
  }
}
