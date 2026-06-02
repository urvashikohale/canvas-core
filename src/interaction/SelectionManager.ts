import type { CanvasNode, Rect, ResizeHandle, SelectionState, Vec2 } from '../types'
import type { HistoryManager } from '../history/HistoryManager'
import type { SceneGraph } from '../scene/SceneGraph'

export class SelectionManager {
  private nodeIds = new Set<string>()
  private activeHandle: ResizeHandle | null = null
  private dragStart: Map<string, { x: number; y: number }> = new Map()
  private dragOrigin: Vec2 | null = null
  private resizeStartBox: Rect | null = null
  private resizeStartNodes: Map<string, CanvasNode> = new Map()

  constructor(private scene: SceneGraph) {}

  getState(): SelectionState {
    return {
      nodeIds: new Set(this.nodeIds),
      boundingBox: this.computeBoundingBox(),
      activeHandle: this.activeHandle,
    }
  }

  isSelected(id: string): boolean {
    return this.nodeIds.has(id)
  }

  select(id: string, additive = false): void {
    if (!additive) this.nodeIds.clear()
    this.nodeIds.add(id)
  }

  setSelection(ids: Set<string>): void {
    this.nodeIds = new Set(ids)
  }

  clear(): void {
    this.nodeIds.clear()
    this.activeHandle = null
  }

  selectAll(): void {
    this.nodeIds.clear()
    for (const n of this.scene.all()) {
      if (n.visible && !n.locked) this.nodeIds.add(n.id)
    }
  }

  getSelectedNodes(): CanvasNode[] {
    return this.scene.all().filter((n) => this.nodeIds.has(n.id))
  }

  startDrag(world: Vec2): void {
    this.dragOrigin = { ...world }
    this.dragStart.clear()
    for (const n of this.getSelectedNodes()) {
      this.dragStart.set(n.id, { x: n.x, y: n.y })
    }
  }

  drag(world: Vec2): void {
    if (!this.dragOrigin) return
    const dx = world.x - this.dragOrigin.x
    const dy = world.y - this.dragOrigin.y
    for (const [id, start] of this.dragStart) {
      this.scene.update(id, { x: start.x + dx, y: start.y + dy })
    }
  }

  commitDrag(history: HistoryManager): void {
    if (!this.dragOrigin || this.dragStart.size === 0) return

    const afterPositions = new Map<string, { x: number; y: number }>()
    for (const [id] of this.dragStart) {
      const current = this.scene.get(id)!
      afterPositions.set(id, { x: current.x, y: current.y })
      const start = this.dragStart.get(id)!
      this.scene.update(id, { x: start.x, y: start.y })
    }

    const beforePositions = new Map(this.dragStart)

    history.execute({
      label: 'Move nodes',
      execute: () => {
        for (const [id, pos] of afterPositions) {
          this.scene.update(id, pos)
        }
      },
      undo: () => {
        for (const [id, pos] of beforePositions) {
          this.scene.update(id, pos)
        }
      },
    })

    this.dragOrigin = null
    this.dragStart.clear()
  }

  startResize(handle: ResizeHandle, world: Vec2): void {
    this.activeHandle = handle
    this.resizeStartBox = this.computeBoundingBox()
    this.resizeStartNodes.clear()
    for (const n of this.getSelectedNodes()) {
      this.resizeStartNodes.set(n.id, { ...n })
    }
    void world
  }

  resize(world: Vec2): void {
    if (!this.activeHandle || !this.resizeStartBox) return
    const box = this.resizeStartBox
    let { x, y, width, height } = box

    switch (this.activeHandle) {
      case 'se':
        width = world.x - box.x
        height = world.y - box.y
        break
      case 'nw':
        width = box.x + box.width - world.x
        height = box.y + box.height - world.y
        x = world.x
        y = world.y
        break
      case 'ne':
        width = world.x - box.x
        height = box.y + box.height - world.y
        y = world.y
        break
      case 'sw':
        width = box.x + box.width - world.x
        height = world.y - box.y
        x = world.x
        break
      case 'n':
        height = box.y + box.height - world.y
        y = world.y
        break
      case 's':
        height = world.y - box.y
        break
      case 'e':
        width = world.x - box.x
        break
      case 'w':
        width = box.x + box.width - world.x
        x = world.x
        break
    }

    width = Math.max(width, 1)
    height = Math.max(height, 1)

    const scaleX = width / box.width
    const scaleY = height / box.height

    for (const [id, start] of this.resizeStartNodes) {
      const relX = (start.x - box.x) / box.width
      const relY = (start.y - box.y) / box.height
      this.scene.update(id, {
        x: x + relX * width,
        y: y + relY * height,
        width: start.width * scaleX,
        height: start.height * scaleY,
      })
    }
  }

  commitResize(history: HistoryManager): void {
    if (!this.activeHandle) return
    const before = new Map(this.resizeStartNodes)
    const after = new Map<string, CanvasNode>()
    for (const n of this.getSelectedNodes()) {
      after.set(n.id, { ...n })
      const b = before.get(n.id)!
      this.scene.update(n.id, {
        x: b.x,
        y: b.y,
        width: b.width,
        height: b.height,
      })
    }

    history.execute({
      label: 'Resize nodes',
      execute: () => {
        for (const [id, node] of after) {
          this.scene.update(id, {
            x: node.x,
            y: node.y,
            width: node.width,
            height: node.height,
          })
        }
      },
      undo: () => {
        for (const [id, node] of before) {
          this.scene.update(id, {
            x: node.x,
            y: node.y,
            width: node.width,
            height: node.height,
          })
        }
      },
    })

    this.activeHandle = null
    this.resizeStartBox = null
    this.resizeStartNodes.clear()
  }

  nudge(delta: Vec2, history: HistoryManager): void {
    const selected = this.getSelectedNodes()
    if (selected.length === 0) return

    const before = selected.map((n) => ({ id: n.id, x: n.x, y: n.y }))
    history.execute({
      label: 'Nudge',
      execute: () => {
        for (const n of selected) {
          this.scene.update(n.id, { x: n.x + delta.x, y: n.y + delta.y })
        }
      },
      undo: () => {
        for (const b of before) {
          this.scene.update(b.id, { x: b.x, y: b.y })
        }
      },
    })
  }

  private computeBoundingBox(): Rect | null {
    const nodes = this.getSelectedNodes()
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
