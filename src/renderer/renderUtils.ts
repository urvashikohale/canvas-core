import type { CameraState, Rect, SnapGuide } from '../types'

export function worldToClipMatrix(
  x: number,
  y: number,
  w: number,
  h: number,
  camera: CameraState,
  canvasWidth: number,
  canvasHeight: number,
): Float32Array {
  const sx = (x - camera.x) * camera.zoom
  const sy = (y - camera.y) * camera.zoom
  const sw = w * camera.zoom
  const sh = h * camera.zoom
  const cw = canvasWidth
  const ch = canvasHeight

  return new Float32Array([
    (2 * sw) / cw,
    0,
    0,
    0,
    (-2 * sh) / ch,
    0,
    (2 * sx) / cw - 1,
    1 - (2 * sy) / ch,
    1,
  ])
}

export function worldRectToScreen(
  rect: Rect,
  camera: CameraState,
): { x: number; y: number; width: number; height: number } {
  return {
    x: (rect.x - camera.x) * camera.zoom,
    y: (rect.y - camera.y) * camera.zoom,
    width: rect.width * camera.zoom,
    height: rect.height * camera.zoom,
  }
}

export function rgbaToCss(c: { r: number; g: number; b: number; a: number }): string {
  const r = Math.round(c.r * 255)
  const g = Math.round(c.g * 255)
  const b = Math.round(c.b * 255)
  return `rgba(${r},${g},${b},${c.a})`
}

export type { SnapGuide }
