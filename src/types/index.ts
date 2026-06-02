// ─── Geometry ────────────────────────────────────────────────────────────────

export interface Vec2 {
  x: number
  y: number
}

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface RGBA {
  r: number
  g: number
  b: number
  a: number
}

// ─── Nodes ───────────────────────────────────────────────────────────────────

export type NodeType = 'rect' | 'ellipse' | 'text'

export interface BaseNode {
  id: string
  type: NodeType
  x: number
  y: number
  width: number
  height: number
  rotation: number
  zIndex: number
  visible: boolean
  locked: boolean
  name: string
  fill: RGBA
  stroke: RGBA
  strokeWidth: number
  cornerRadius: number
  opacity: number
}

export interface RectNode extends BaseNode {
  type: 'rect'
}

export interface EllipseNode extends BaseNode {
  type: 'ellipse'
}

export interface TextNode extends BaseNode {
  type: 'text'
  content: string
  fontSize: number
  fontFamily: string
  fontWeight: number
  textAlign: 'left' | 'center' | 'right'
  color: RGBA
}

export type CanvasNode = RectNode | EllipseNode | TextNode

// ─── Camera ──────────────────────────────────────────────────────────────────

export interface CameraState {
  x: number
  y: number
  zoom: number
  minZoom: number
  maxZoom: number
}

// ─── Selection ───────────────────────────────────────────────────────────────

export type ResizeHandle =
  | 'nw' | 'n' | 'ne'
  | 'w'  |       'e'
  | 'sw' | 's' | 'se'

export interface SelectionState {
  nodeIds: Set<string>
  boundingBox: Rect | null
  activeHandle: ResizeHandle | null
}

// ─── History ─────────────────────────────────────────────────────────────────

export interface HistoryCommand {
  label: string
  execute: () => void
  undo: () => void
}

// ─── Settings ────────────────────────────────────────────────────────────────

export interface CanvasSettings {
  backgroundColor: RGBA
  gridEnabled: boolean
  gridSize: number
  snapToGrid: boolean
  snapToObjects: boolean
  snapThreshold: number
  renderMode: 'webgl' | 'canvas2d'
  showFPS: boolean
  pixelRatio: number
}

export const DEFAULT_SETTINGS: CanvasSettings = {
  backgroundColor: { r: 0.12, g: 0.12, b: 0.14, a: 1 },
  gridEnabled: true,
  gridSize: 8,
  snapToGrid: true,
  snapToObjects: true,
  snapThreshold: 6,
  renderMode: 'webgl',
  showFPS: true,
  pixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio : 1,
}

// ─── Events ──────────────────────────────────────────────────────────────────

export type CanvasEventType =
  | 'node:add'
  | 'node:remove'
  | 'node:update'
  | 'node:select'
  | 'node:deselect'
  | 'viewport:change'
  | 'history:change'

export interface CanvasEvent<T = unknown> {
  type: CanvasEventType
  payload: T
}

// ─── Public API ──────────────────────────────────────────────────────────────

export interface CanvasOptions {
  container: HTMLElement
  settings?: Partial<CanvasSettings>
  initialNodes?: CanvasNode[]
}

export interface CanvasStats {
  fps: number
  nodeCount: number
  zoom: number
}

export interface SnapGuide {
  type: 'vertical' | 'horizontal'
  position: number
}
