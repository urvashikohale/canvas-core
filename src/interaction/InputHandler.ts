import type { Vec2 } from '../types'
import type { HistoryManager } from '../history/HistoryManager'
import type { SceneGraph } from '../scene/SceneGraph'
import type { SnapEngine } from './SnapEngine'
import { HitTester } from './HitTester'
import { SelectionManager } from './SelectionManager'
import type { Viewport } from '../viewport/Viewport'

type InteractionMode = 'idle' | 'panning' | 'dragging' | 'rubber-band' | 'resizing'

export class InputHandler {
  private mode: InteractionMode = 'idle'
  private lastMouse: Vec2 = { x: 0, y: 0 }
  private rubberBandStart: Vec2 | null = null
  private hitTester = new HitTester()
  private spacePressed = false

  constructor(
    private container: HTMLElement,
    private viewport: Viewport,
    private scene: SceneGraph,
    private selection: SelectionManager,
    private history: HistoryManager,
    private snap: SnapEngine,
  ) {
    this.attach()
  }

  private attach(): void {
    this.container.addEventListener('mousedown', this.onMouseDown)
    this.container.addEventListener('mousemove', this.onMouseMove)
    this.container.addEventListener('mouseup', this.onMouseUp)
    this.container.addEventListener('wheel', this.onWheel, { passive: false })
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
  }

  private onMouseDown = (e: MouseEvent): void => {
    const screen = this.getScreenPoint(e)
    const world = this.viewport.screenToWorld(screen)
    const camera = this.viewport.getCamera()

    if (e.button === 1 || (e.button === 0 && (e.altKey || this.spacePressed))) {
      this.mode = 'panning'
      this.lastMouse = screen
      return
    }

    const selState = this.selection.getState()
    if (selState.boundingBox) {
      const handle = this.hitTester.hitHandle(screen, selState.boundingBox, camera)
      if (handle) {
        this.mode = 'resizing'
        this.selection.startResize(handle, world)
        this.lastMouse = screen
        return
      }
    }

    const hit = this.hitTester.hitTest(world, this.scene.all())
    if (hit) {
      if (!e.shiftKey && !this.selection.isSelected(hit.id)) {
        this.selection.clear()
      }
      this.selection.select(hit.id, e.shiftKey)
      this.mode = 'dragging'
      this.selection.startDrag(world)
    } else {
      if (!e.shiftKey) this.selection.clear()
      this.rubberBandStart = world
      this.mode = 'rubber-band'
    }

    this.lastMouse = screen
  }

  private onMouseMove = (e: MouseEvent): void => {
    const screen = this.getScreenPoint(e)
    const world = this.viewport.screenToWorld(screen)
    const dx = screen.x - this.lastMouse.x
    const dy = screen.y - this.lastMouse.y

    if (this.mode === 'panning') {
      this.viewport.pan(dx, dy)
    } else if (this.mode === 'dragging') {
      const snapped = this.snap.snapPoint(world, this.selection.getSelectedNodes())
      this.selection.drag(snapped)
    } else if (this.mode === 'resizing') {
      this.selection.resize(world)
    } else if (this.mode === 'rubber-band' && this.rubberBandStart) {
      const rect = normalizeRect(this.rubberBandStart, world)
      const hits = this.hitTester.rectIntersect(rect, this.scene.all())
      this.selection.setSelection(new Set(hits.map((h) => h.id)))
      this.snap.setRubberBand(rect)
    }

    this.updateCursor(screen, world)
    this.lastMouse = screen
  }

  private onMouseUp = (): void => {
    if (this.mode === 'dragging') {
      this.selection.commitDrag(this.history)
    } else if (this.mode === 'resizing') {
      this.selection.commitResize(this.history)
    }
    this.mode = 'idle'
    this.rubberBandStart = null
    this.snap.clearGuides()
  }

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault()
    const screen = this.getScreenPoint(e)
    if (e.ctrlKey || e.metaKey) {
      this.viewport.zoom(-e.deltaY, screen)
    } else {
      this.viewport.pan(-e.deltaX, -e.deltaY)
    }
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Space') {
      this.spacePressed = true
      e.preventDefault()
    }

    const isMac = navigator.platform.includes('Mac')
    const mod = isMac ? e.metaKey : e.ctrlKey

    if (mod && e.key === 'z') {
      e.preventDefault()
      e.shiftKey ? this.history.redo() : this.history.undo()
    }
    if (mod && e.key === 'a') {
      e.preventDefault()
      this.selection.selectAll()
    }
    if (e.key === 'Escape') {
      this.selection.clear()
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      const selected = this.selection.getSelectedNodes()
      if (selected.length > 0) {
        this.history.execute({
          label: 'Delete nodes',
          execute: () => selected.forEach((n) => this.scene.remove(n.id)),
          undo: () => selected.forEach((n) => this.scene.add(n)),
        })
        this.selection.clear()
      }
    }

    const nudge = e.shiftKey ? 10 : 1
    const dirs: Record<string, Vec2> = {
      ArrowLeft: { x: -nudge, y: 0 },
      ArrowRight: { x: nudge, y: 0 },
      ArrowUp: { x: 0, y: -nudge },
      ArrowDown: { x: 0, y: nudge },
    }
    if (dirs[e.key]) {
      e.preventDefault()
      this.selection.nudge(dirs[e.key], this.history)
    }
  }

  private onKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'Space') {
      this.spacePressed = false
    }
  }

  private updateCursor(screen: Vec2, world: Vec2): void {
    const camera = this.viewport.getCamera()
    const selState = this.selection.getState()
    const CURSOR_MAP: Record<string, string> = {
      nw: 'nw-resize',
      n: 'n-resize',
      ne: 'ne-resize',
      w: 'w-resize',
      e: 'e-resize',
      sw: 'sw-resize',
      s: 's-resize',
      se: 'se-resize',
    }
    if (selState.boundingBox) {
      const handle = this.hitTester.hitHandle(screen, selState.boundingBox, camera)
      if (handle) {
        this.container.style.cursor = CURSOR_MAP[handle]
        return
      }
    }
    const hit = this.hitTester.hitTest(world, this.scene.all())
    this.container.style.cursor =
      this.spacePressed ? 'grab' : hit ? 'move' : 'default'
  }

  private getScreenPoint(e: MouseEvent): Vec2 {
    const rect = this.container.getBoundingClientRect()
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }
  }

  destroy(): void {
    this.container.removeEventListener('mousedown', this.onMouseDown)
    this.container.removeEventListener('mousemove', this.onMouseMove)
    this.container.removeEventListener('mouseup', this.onMouseUp)
    this.container.removeEventListener('wheel', this.onWheel)
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
  }
}

function normalizeRect(a: Vec2, b: Vec2) {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(b.x - a.x),
    height: Math.abs(b.y - a.y),
  }
}
