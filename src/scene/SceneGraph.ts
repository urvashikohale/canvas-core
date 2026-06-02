import type { CanvasNode, Rect } from '../types'

export class SceneGraph {
  private nodes = new Map<string, CanvasNode>()
  private maxZ = 0

  add(node: CanvasNode): void {
    this.nodes.set(node.id, node)
    if (node.zIndex > this.maxZ) this.maxZ = node.zIndex
  }

  remove(id: string): void {
    this.nodes.delete(id)
  }

  update(id: string, props: Partial<CanvasNode>): void {
    const node = this.nodes.get(id)
    if (!node) return
    this.nodes.set(id, { ...node, ...props } as CanvasNode)
  }

  get(id: string): CanvasNode | undefined {
    return this.nodes.get(id)
  }

  all(): CanvasNode[] {
    return Array.from(this.nodes.values())
  }

  clear(): void {
    this.nodes.clear()
    this.maxZ = 0
  }

  nextZIndex(): number {
    return ++this.maxZ
  }

  getBoundingBox(): Rect | null {
    const nodes = this.all().filter((n) => n.visible)
    if (nodes.length === 0) return null

    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity

    for (const n of nodes) {
      minX = Math.min(minX, n.x)
      minY = Math.min(minY, n.y)
      maxX = Math.max(maxX, n.x + n.width)
      maxY = Math.max(maxY, n.y + n.height)
    }

    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    }
  }
}
