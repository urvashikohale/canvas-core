import type { CanvasNode, RGBA } from '../../src/types'

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  let r = 0
  let g = 0
  let b = 0
  if (h < 60) {
    r = c
    g = x
  } else if (h < 120) {
    r = x
    g = c
  } else if (h < 180) {
    g = c
    b = x
  } else if (h < 240) {
    g = x
    b = c
  } else if (h < 300) {
    r = x
    b = c
  } else {
    r = c
    b = x
  }
  return [r + m, g + m, b + m]
}

export function randomColor(): RGBA {
  const h = Math.random() * 360
  const [r, g, b] = hslToRgb(h, 0.7, 0.65)
  return { r, g, b, a: 1 }
}

export function generateShapes(count: number, startZ = 1): Omit<CanvasNode, 'id' | 'zIndex'>[] {
  const shapes: Omit<CanvasNode, 'id' | 'zIndex'>[] = []
  for (let i = 0; i < count; i++) {
    shapes.push({
      type: Math.random() > 0.5 ? 'rect' : 'ellipse',
      x: Math.random() * 4000 - 2000,
      y: Math.random() * 4000 - 2000,
      width: 20 + Math.random() * 100,
      height: 20 + Math.random() * 100,
      fill: randomColor(),
      stroke: { r: 0, g: 0, b: 0, a: 0 },
      strokeWidth: 0,
      rotation: 0,
      visible: true,
      locked: false,
      opacity: 0.7 + Math.random() * 0.3,
      cornerRadius: Math.random() > 0.5 ? 8 : 0,
      name: 'shape',
    })
  }
  void startZ
  return shapes
}
