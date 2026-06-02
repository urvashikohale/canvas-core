import { describe, it, expect } from 'vitest'
import { HistoryManager } from '../src/history/HistoryManager'

describe('HistoryManager', () => {
  it('undo and redo work correctly', () => {
    const h = new HistoryManager()
    let val = 0
    h.execute({ label: 'set 1', execute: () => { val = 1 }, undo: () => { val = 0 } })
    h.execute({ label: 'set 2', execute: () => { val = 2 }, undo: () => { val = 1 } })
    expect(val).toBe(2)
    h.undo()
    expect(val).toBe(1)
    h.undo()
    expect(val).toBe(0)
    h.redo()
    expect(val).toBe(1)
  })

  it('branching clears redo history', () => {
    const h = new HistoryManager()
    let val = 0
    h.execute({ label: 'a', execute: () => { val = 1 }, undo: () => { val = 0 } })
    h.undo()
    h.execute({ label: 'b', execute: () => { val = 2 }, undo: () => { val = 0 } })
    expect(h.canRedo()).toBe(false)
  })
})
