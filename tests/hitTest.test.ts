import { describe, it, expect } from 'vitest'
import { HitTester } from '../src/interaction/HitTester'

const tester = new HitTester()
const rect = {
  id: '1',
  type: 'rect' as const,
  x: 100,
  y: 100,
  width: 200,
  height: 100,
  rotation: 0,
  zIndex: 0,
  visible: true,
  locked: false,
  name: 'r',
  fill: { r: 1, g: 0, b: 0, a: 1 },
  stroke: { r: 0, g: 0, b: 0, a: 0 },
  strokeWidth: 0,
  cornerRadius: 0,
  opacity: 1,
}

describe('HitTester', () => {
  it('hits inside rect', () => {
    expect(tester.hitTest({ x: 150, y: 150 }, [rect])).toBe(rect)
  })

  it('misses outside rect', () => {
    expect(tester.hitTest({ x: 50, y: 50 }, [rect])).toBeNull()
  })

  it('rubber band intersects', () => {
    const found = tester.rectIntersect({ x: 0, y: 0, width: 150, height: 150 }, [rect])
    expect(found).toContain(rect)
  })

  it('respects locked nodes', () => {
    expect(tester.hitTest({ x: 150, y: 150 }, [{ ...rect, locked: true }])).toBeNull()
  })

  it('hits inside ellipse', () => {
    const ellipse = { ...rect, type: 'ellipse' as const }
    expect(tester.hitTest({ x: 200, y: 150 }, [ellipse])).toBe(ellipse)
  })
})
