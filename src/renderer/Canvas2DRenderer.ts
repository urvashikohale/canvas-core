import type {
  CameraState,
  CanvasNode,
  CanvasSettings,
  Rect,
  SelectionState,
  SnapGuide,
} from '../types'
import { rgbaToCss } from './renderUtils'

export class Canvas2DRenderer {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private settings: CanvasSettings
  private resizeObserver: ResizeObserver | null = null
  private onResize = (): void => this.resize()

  constructor(
    private container: HTMLElement,
    settings: CanvasSettings,
  ) {
    this.settings = settings
    this.canvas = document.createElement('canvas')
    this.canvas.style.cssText =
      'position:absolute;top:0;left:0;width:100%;height:100%;touch-action:none;'
    this.container.appendChild(this.canvas)

    const ctx = this.canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D not supported')
    this.ctx = ctx

    this.resize()
    window.addEventListener('resize', this.onResize)
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(this.onResize)
      this.resizeObserver.observe(container)
    }
  }

  render(
    nodes: CanvasNode[],
    camera: CameraState,
    selection: SelectionState,
    guides: SnapGuide[],
    rubberBand: Rect | null = null,
  ): void {
    this.resize()
    const ctx = this.ctx
    const dpr = this.settings.pixelRatio || 1
    const w = this.canvas.width / dpr
    const h = this.canvas.height / dpr

    const bg = this.settings.backgroundColor
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = rgbaToCss(bg)
    ctx.fillRect(0, 0, w, h)

    if (this.settings.gridEnabled) {
      this.drawGrid(ctx, camera, w, h)
    }

    const sorted = [...nodes].sort((a, b) => a.zIndex - b.zIndex)
    for (const node of sorted) {
      if (!node.visible) continue
      this.drawNode(ctx, node, camera)
    }

    if (selection.boundingBox) {
      this.drawSelection(ctx, selection.boundingBox, camera)
    }

    if (rubberBand) {
      this.drawRubberBand(ctx, rubberBand, camera)
    }

    for (const guide of guides) {
      this.drawGuide(ctx, guide, camera, w, h)
    }
  }

  private drawNode(
    ctx: CanvasRenderingContext2D,
    node: CanvasNode,
    camera: CameraState,
  ): void {
    const sx = (node.x - camera.x) * camera.zoom
    const sy = (node.y - camera.y) * camera.zoom
    const sw = node.width * camera.zoom
    const sh = node.height * camera.zoom

    ctx.save()
    ctx.globalAlpha = node.opacity

    if (node.type === 'ellipse') {
      ctx.beginPath()
      ctx.ellipse(sx + sw / 2, sy + sh / 2, sw / 2, sh / 2, 0, 0, Math.PI * 2)
      ctx.fillStyle = rgbaToCss(node.fill)
      ctx.fill()
      if (node.strokeWidth > 0) {
        ctx.strokeStyle = rgbaToCss(node.stroke)
        ctx.lineWidth = node.strokeWidth * camera.zoom
        ctx.stroke()
      }
    } else if (node.type === 'text') {
      const t = node
      ctx.font = `${t.fontWeight} ${t.fontSize * camera.zoom}px ${t.fontFamily}`
      ctx.fillStyle = rgbaToCss(t.color)
      ctx.textAlign = t.textAlign
      ctx.fillText(t.content, sx, sy + t.fontSize * camera.zoom)
    } else {
      const r = node.cornerRadius * camera.zoom
      ctx.fillStyle = rgbaToCss(node.fill)
      if (r > 0) {
        this.roundRect(ctx, sx, sy, sw, sh, r)
        ctx.fill()
      } else {
        ctx.fillRect(sx, sy, sw, sh)
      }
      if (node.strokeWidth > 0) {
        ctx.strokeStyle = rgbaToCss(node.stroke)
        ctx.lineWidth = node.strokeWidth * camera.zoom
        if (r > 0) {
          this.roundRect(ctx, sx, sy, sw, sh, r)
          ctx.stroke()
        } else {
          ctx.strokeRect(sx, sy, sw, sh)
        }
      }
    }

    ctx.restore()
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    const rad = Math.min(r, w / 2, h / 2)
    ctx.beginPath()
    ctx.moveTo(x + rad, y)
    ctx.lineTo(x + w - rad, y)
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad)
    ctx.lineTo(x + w, y + h - rad)
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h)
    ctx.lineTo(x + rad, y + h)
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad)
    ctx.lineTo(x, y + rad)
    ctx.quadraticCurveTo(x, y, x + rad, y)
    ctx.closePath()
  }

  private drawGrid(
    ctx: CanvasRenderingContext2D,
    camera: CameraState,
    w: number,
    h: number,
  ): void {
    const gridSize = this.settings.gridSize
    const worldLeft = camera.x
    const worldTop = camera.y
    const worldRight = camera.x + w / camera.zoom
    const worldBottom = camera.y + h / camera.zoom
    const startX = Math.floor(worldLeft / gridSize) * gridSize
    const startY = Math.floor(worldTop / gridSize) * gridSize

    ctx.strokeStyle = 'rgba(255,255,255,0.06)'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = startX; x <= worldRight; x += gridSize) {
      const sx = (x - camera.x) * camera.zoom
      ctx.moveTo(sx, 0)
      ctx.lineTo(sx, h)
    }
    for (let y = startY; y <= worldBottom; y += gridSize) {
      const sy = (y - camera.y) * camera.zoom
      ctx.moveTo(0, sy)
      ctx.lineTo(w, sy)
    }
    ctx.stroke()
  }

  private drawSelection(
    ctx: CanvasRenderingContext2D,
    box: Rect,
    camera: CameraState,
  ): void {
    const sx = (box.x - camera.x) * camera.zoom
    const sy = (box.y - camera.y) * camera.zoom
    const sw = box.width * camera.zoom
    const sh = box.height * camera.zoom

    ctx.strokeStyle = 'rgba(51, 128, 255, 0.9)'
    ctx.lineWidth = 1
    ctx.strokeRect(sx, sy, sw, sh)

    const handleSize = 8
    const positions = [
      [sx, sy],
      [sx + sw / 2, sy],
      [sx + sw, sy],
      [sx, sy + sh / 2],
      [sx + sw, sy + sh / 2],
      [sx, sy + sh],
      [sx + sw / 2, sy + sh],
      [sx + sw, sy + sh],
    ]
    ctx.fillStyle = '#fff'
    for (const [hx, hy] of positions) {
      ctx.fillRect(hx - handleSize / 2, hy - handleSize / 2, handleSize, handleSize)
      ctx.strokeRect(hx - handleSize / 2, hy - handleSize / 2, handleSize, handleSize)
    }
  }

  private drawRubberBand(
    ctx: CanvasRenderingContext2D,
    rect: Rect,
    camera: CameraState,
  ): void {
    const sx = (rect.x - camera.x) * camera.zoom
    const sy = (rect.y - camera.y) * camera.zoom
    ctx.fillStyle = 'rgba(51, 128, 255, 0.15)'
    ctx.strokeStyle = 'rgba(51, 128, 255, 0.6)'
    ctx.fillRect(sx, sy, rect.width * camera.zoom, rect.height * camera.zoom)
    ctx.strokeRect(sx, sy, rect.width * camera.zoom, rect.height * camera.zoom)
  }

  private drawGuide(
    ctx: CanvasRenderingContext2D,
    guide: SnapGuide,
    camera: CameraState,
    w: number,
    h: number,
  ): void {
    ctx.strokeStyle = 'rgba(255, 77, 128, 0.9)'
    ctx.lineWidth = 1
    ctx.beginPath()
    if (guide.type === 'vertical') {
      const sx = (guide.position - camera.x) * camera.zoom
      ctx.moveTo(sx, 0)
      ctx.lineTo(sx, h)
    } else {
      const sy = (guide.position - camera.y) * camera.zoom
      ctx.moveTo(0, sy)
      ctx.lineTo(w, sy)
    }
    ctx.stroke()
  }

  private resize(): void {
    const dpr = this.settings.pixelRatio || window.devicePixelRatio || 1
    const w = this.container.clientWidth
    const h = this.container.clientHeight
    if (w === 0 || h === 0) return
    this.canvas.width = w * dpr
    this.canvas.height = h * dpr
    this.canvas.style.width = `${w}px`
    this.canvas.style.height = `${h}px`
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResize)
    this.resizeObserver?.disconnect()
    this.canvas.remove()
  }
}
