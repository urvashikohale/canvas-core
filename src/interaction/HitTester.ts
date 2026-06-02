import type { CameraState, CanvasNode, Rect, ResizeHandle, Vec2 } from '../types'

export class HitTester {
  hitTest(point: Vec2, nodes: CanvasNode[]): CanvasNode | null {
    const sorted = [...nodes].sort((a, b) => b.zIndex - a.zIndex)
    for (const node of sorted) {
      if (!node.visible || node.locked) continue
      if (this.pointInNode(point, node)) return node
    }
    return null
  }

  rectIntersect(rect: Rect, nodes: CanvasNode[]): CanvasNode[] {
    return nodes.filter((node) => {
      if (!node.visible || node.locked) return false
      return this.rectsOverlap(rect, {
        x: node.x,
        y: node.y,
        width: node.width,
        height: node.height,
      })
    })
  }

  hitHandle(
    screenPoint: Vec2,
    selectionBox: Rect,
    camera: CameraState,
  ): ResizeHandle | null {
    const handles = this.getHandlePositions(selectionBox, camera)
    const RADIUS = 6
    for (const [handle, pos] of Object.entries(handles)) {
      const dx = screenPoint.x - pos.x
      const dy = screenPoint.y - pos.y
      if (Math.sqrt(dx * dx + dy * dy) <= RADIUS) {
        return handle as ResizeHandle
      }
    }
    return null
  }

  private pointInNode(point: Vec2, node: CanvasNode): boolean {
    if (node.rotation !== 0) {
      const cx = node.x + node.width / 2
      const cy = node.y + node.height / 2
      const angle = (-node.rotation * Math.PI) / 180
      const dx = point.x - cx
      const dy = point.y - cy
      const rx = dx * Math.cos(angle) - dy * Math.sin(angle) + cx
      const ry = dx * Math.sin(angle) + dy * Math.cos(angle) + cy
      return (
        rx >= node.x &&
        rx <= node.x + node.width &&
        ry >= node.y &&
        ry <= node.y + node.height
      )
    }

    if (node.type === 'ellipse') {
      const cx = node.x + node.width / 2
      const cy = node.y + node.height / 2
      const rx = node.width / 2
      const ry = node.height / 2
      if (rx === 0 || ry === 0) return false
      return ((point.x - cx) / rx) ** 2 + ((point.y - cy) / ry) ** 2 <= 1
    }

    return (
      point.x >= node.x &&
      point.x <= node.x + node.width &&
      point.y >= node.y &&
      point.y <= node.y + node.height
    )
  }

  private rectsOverlap(a: Rect, b: Rect): boolean {
    return !(
      a.x + a.width < b.x ||
      b.x + b.width < a.x ||
      a.y + a.height < b.y ||
      b.y + b.height < a.y
    )
  }

  getHandlePositions(
    box: Rect,
    camera: CameraState,
  ): Record<ResizeHandle, Vec2> {
    const x = (box.x - camera.x) * camera.zoom
    const y = (box.y - camera.y) * camera.zoom
    const w = box.width * camera.zoom
    const h = box.height * camera.zoom
    return {
      nw: { x, y },
      n: { x: x + w / 2, y },
      ne: { x: x + w, y },
      w: { x, y: y + h / 2 },
      e: { x: x + w, y: y + h / 2 },
      sw: { x, y: y + h },
      s: { x: x + w / 2, y: y + h },
      se: { x: x + w, y: y + h },
    }
  }
}
