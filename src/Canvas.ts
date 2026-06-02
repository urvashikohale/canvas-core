import { WebGLRenderer } from './renderer/WebGLRenderer'
import { Canvas2DRenderer } from './renderer/Canvas2DRenderer'
import { Viewport } from './viewport/Viewport'
import { SceneGraph } from './scene/SceneGraph'
import { InputHandler } from './interaction/InputHandler'
import { SelectionManager } from './interaction/SelectionManager'
import { HistoryManager } from './history/HistoryManager'
import { SnapEngine } from './interaction/SnapEngine'
import { createDefaultNode } from './scene/Node'
import type {
  CanvasNode,
  CanvasOptions,
  CanvasSettings,
  CanvasStats,
  Vec2,
} from './types'
import { DEFAULT_SETTINGS as DEFAULTS } from './types'

type Renderer = WebGLRenderer | Canvas2DRenderer

export class Canvas {
  private renderer: Renderer
  private viewport: Viewport
  private scene: SceneGraph
  private input: InputHandler
  private selection: SelectionManager
  private history: HistoryManager
  private snap: SnapEngine
  private animFrameId: number | null = null
  private settings: CanvasSettings
  private frameCount = 0
  private lastFpsTime = performance.now()
  private fps = 60

  constructor(options: CanvasOptions) {
    this.settings = { ...DEFAULTS, ...options.settings }
    if (options.settings?.pixelRatio === undefined && typeof window !== 'undefined') {
      this.settings.pixelRatio = window.devicePixelRatio
    }

    this.scene = new SceneGraph()
    this.viewport = new Viewport(options.container)
    this.selection = new SelectionManager(this.scene)
    this.history = new HistoryManager()
    this.snap = new SnapEngine(this.scene, this.settings)
    this.renderer = this.createRenderer(options.container)

    this.input = new InputHandler(
      options.container,
      this.viewport,
      this.scene,
      this.selection,
      this.history,
      this.snap,
    )

    if (options.initialNodes) {
      options.initialNodes.forEach((n) => this.scene.add(n))
    }

    options.container.style.position = options.container.style.position || 'relative'
    options.container.style.overflow = 'hidden'

    this.startRenderLoop()
  }

  private createRenderer(container: HTMLElement): Renderer {
    return this.settings.renderMode === 'webgl'
      ? new WebGLRenderer(container, this.settings)
      : new Canvas2DRenderer(container, this.settings)
  }

  addNode(node: Omit<CanvasNode, 'id' | 'zIndex'>): CanvasNode {
    const full = createDefaultNode(node, this.scene.nextZIndex())
    this.history.execute({
      label: `Add ${node.type}`,
      execute: () => this.scene.add(full),
      undo: () => this.scene.remove(full.id),
    })
    return full
  }

  removeNode(id: string): void {
    const node = this.scene.get(id)
    if (!node) return
    this.history.execute({
      label: `Remove ${node.type}`,
      execute: () => this.scene.remove(id),
      undo: () => this.scene.add(node),
    })
  }

  updateNode(id: string, props: Partial<CanvasNode>): void {
    const existing = this.scene.get(id)
    if (!existing) return
    const before = { ...existing }
    this.history.execute({
      label: 'Update node',
      execute: () => this.scene.update(id, props),
      undo: () => this.scene.update(id, before),
    })
  }

  getNodes(): CanvasNode[] {
    return this.scene.all()
  }

  getSelected(): CanvasNode[] {
    return this.selection.getSelectedNodes()
  }

  selectAll(): void {
    this.selection.selectAll()
  }

  deselectAll(): void {
    this.selection.clear()
  }

  undo(): void {
    this.history.undo()
  }

  redo(): void {
    this.history.redo()
  }

  zoomTo(level: number, center?: Vec2): void {
    this.viewport.setZoom(level, center)
  }

  zoomToFit(): void {
    this.viewport.fitAll(this.scene.getBoundingBox())
  }

  resetView(): void {
    this.viewport.reset()
  }

  screenToWorld(screen: Vec2): Vec2 {
    return this.viewport.screenToWorld(screen)
  }

  setRenderMode(mode: 'webgl' | 'canvas2d'): void {
    this.settings.renderMode = mode
    this.renderer.dispose()
    this.renderer = this.createRenderer(this.viewport.container)
  }

  exportJSON(): string {
    return JSON.stringify(
      {
        nodes: this.scene.all(),
        camera: this.viewport.getCamera(),
      },
      null,
      2,
    )
  }

  loadJSON(json: string): void {
    const data = JSON.parse(json) as {
      nodes: CanvasNode[]
      camera: ReturnType<Viewport['getCamera']>
    }
    this.scene.clear()
    data.nodes.forEach((n) => this.scene.add(n))
    this.viewport.setCamera(data.camera)
  }

  getStats(): CanvasStats {
    return {
      fps: this.fps,
      nodeCount: this.scene.all().length,
      zoom: this.viewport.getCamera().zoom,
    }
  }

  getSettings(): CanvasSettings {
    return { ...this.settings }
  }

  destroy(): void {
    if (this.animFrameId !== null) cancelAnimationFrame(this.animFrameId)
    this.input.destroy()
    this.renderer.dispose()
  }

  private startRenderLoop(): void {
    const loop = (now: number) => {
      this.frameCount++
      if (now - this.lastFpsTime >= 1000) {
        this.fps = this.frameCount
        this.frameCount = 0
        this.lastFpsTime = now
      }

      this.renderer.render(
        this.scene.all(),
        this.viewport.getCamera(),
        this.selection.getState(),
        this.snap.getGuides(),
        this.snap.getRubberBand(),
      )
      this.animFrameId = requestAnimationFrame(loop)
    }
    this.animFrameId = requestAnimationFrame(loop)
  }
}
