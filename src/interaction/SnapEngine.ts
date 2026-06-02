import type { CanvasNode, CanvasSettings, Rect, SnapGuide, Vec2 } from '../types'
import type { SceneGraph } from '../scene/SceneGraph'

export type { SnapGuide }

export class SnapEngine {
  private guides: SnapGuide[] = []
  private rubberBand: Rect | null = null

  constructor(
    private scene: SceneGraph,
    private settings: CanvasSettings,
  ) {}

  snapPoint(point: Vec2, movingNodes: CanvasNode[]): Vec2 {
    let { x, y } = point
    this.guides = []

    if (this.settings.snapToGrid) {
      const g = this.settings.gridSize
      x = Math.round(x / g) * g
      y = Math.round(y / g) * g
    }

    if (this.settings.snapToObjects) {
      const movingIds = new Set(movingNodes.map((m) => m.id))
      const staticNodes = this.scene.all().filter((n) => !movingIds.has(n.id))
      const snapped = this.snapToNodeEdges({ x, y }, staticNodes)
      x = snapped.x
      y = snapped.y
    }

    return { x, y }
  }

  private snapToNodeEdges(point: Vec2, nodes: CanvasNode[]): Vec2 {
    const THRESHOLD = this.settings.snapThreshold
    let bestX = point.x
    let bestY = point.y
    let minDX = THRESHOLD
    let minDY = THRESHOLD

    for (const node of nodes) {
      const edges = {
        left: node.x,
        right: node.x + node.width,
        top: node.y,
        bottom: node.y + node.height,
        centerX: node.x + node.width / 2,
        centerY: node.y + node.height / 2,
      }

      for (const ex of [edges.left, edges.right, edges.centerX]) {
        const d = Math.abs(point.x - ex)
        if (d < minDX) {
          minDX = d
          bestX = ex
          this.guides.push({ type: 'vertical', position: ex })
        }
      }

      for (const ey of [edges.top, edges.bottom, edges.centerY]) {
        const d = Math.abs(point.y - ey)
        if (d < minDY) {
          minDY = d
          bestY = ey
          this.guides.push({ type: 'horizontal', position: ey })
        }
      }
    }

    return { x: bestX, y: bestY }
  }

  getGuides(): SnapGuide[] {
    return this.guides
  }

  setRubberBand(rect: Rect): void {
    this.rubberBand = rect
  }

  getRubberBand(): Rect | null {
    return this.rubberBand
  }

  clearGuides(): void {
    this.guides = []
    this.rubberBand = null
  }
}
