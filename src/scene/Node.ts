import type { BaseNode, CanvasNode } from '../types'

export function createDefaultNode(
  partial: Omit<CanvasNode, 'id' | 'zIndex'> & { id?: string; zIndex?: number },
  zIndex: number,
): CanvasNode {
  const base: BaseNode = {
    id: partial.id ?? crypto.randomUUID(),
    type: partial.type,
    x: partial.x,
    y: partial.y,
    width: partial.width,
    height: partial.height,
    rotation: partial.rotation ?? 0,
    zIndex: partial.zIndex ?? zIndex,
    visible: partial.visible ?? true,
    locked: partial.locked ?? false,
    name: partial.name ?? partial.type,
    fill: partial.fill,
    stroke: partial.stroke ?? { r: 0, g: 0, b: 0, a: 0 },
    strokeWidth: partial.strokeWidth ?? 0,
    cornerRadius: partial.cornerRadius ?? 0,
    opacity: partial.opacity ?? 1,
  }

  if (partial.type === 'text') {
    const t = partial as Extract<CanvasNode, { type: 'text' }>
    return {
      ...base,
      type: 'text',
      content: t.content ?? 'Text',
      fontSize: t.fontSize ?? 16,
      fontFamily: t.fontFamily ?? 'system-ui, sans-serif',
      fontWeight: t.fontWeight ?? 400,
      textAlign: t.textAlign ?? 'left',
      color: t.color ?? partial.fill,
    }
  }

  return { ...base, type: partial.type } as CanvasNode
}
