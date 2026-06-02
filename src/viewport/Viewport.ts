import type { CameraState, Rect, Vec2 } from '../types'
import { Camera } from './Camera'

export class Viewport {
  container: HTMLElement
  private camera: CameraState = {
    x: 0,
    y: 0,
    zoom: 1,
    minZoom: 0.02,
    maxZoom: 256,
  }

  constructor(container: HTMLElement) {
    this.container = container
  }

  pan(dx: number, dy: number): void {
    this.camera.x -= dx / this.camera.zoom
    this.camera.y -= dy / this.camera.zoom
  }

  zoom(delta: number, screenPoint: Vec2): void {
    const worldBefore = this.screenToWorld(screenPoint)
    const factor = delta > 0 ? 1.1 : 0.9
    this.camera.zoom = Math.max(
      this.camera.minZoom,
      Math.min(this.camera.maxZoom, this.camera.zoom * factor),
    )
    const worldAfter = this.screenToWorld(screenPoint)
    this.camera.x += worldBefore.x - worldAfter.x
    this.camera.y += worldBefore.y - worldAfter.y
  }

  screenToWorld(screen: Vec2): Vec2 {
    return Camera.screenToWorld(screen, this.camera)
  }

  worldToScreen(world: Vec2): Vec2 {
    return Camera.worldToScreen(world, this.camera)
  }

  setZoom(level: number, center?: Vec2): void {
    const point = center ?? {
      x: this.container.offsetWidth / 2,
      y: this.container.offsetHeight / 2,
    }
    const worldBefore = this.screenToWorld(point)
    this.camera.zoom = Math.max(
      this.camera.minZoom,
      Math.min(this.camera.maxZoom, level),
    )
    const worldAfter = this.screenToWorld(point)
    this.camera.x += worldBefore.x - worldAfter.x
    this.camera.y += worldBefore.y - worldAfter.y
  }

  fitAll(bbox: Rect | null): void {
    if (!bbox || bbox.width <= 0 || bbox.height <= 0) return
    const cw = this.container.offsetWidth
    const ch = this.container.offsetHeight
    const padding = 80
    const zoomX = (cw - padding * 2) / bbox.width
    const zoomY = (ch - padding * 2) / bbox.height
    this.camera.zoom = Math.min(zoomX, zoomY, this.camera.maxZoom)
    this.camera.x = bbox.x - (cw / this.camera.zoom - bbox.width) / 2
    this.camera.y = bbox.y - (ch / this.camera.zoom - bbox.height) / 2
  }

  reset(): void {
    this.camera = { x: 0, y: 0, zoom: 1, minZoom: 0.02, maxZoom: 256 }
  }

  getCamera(): CameraState {
    return { ...this.camera }
  }

  setCamera(c: CameraState): void {
    this.camera = { ...c }
  }
}
