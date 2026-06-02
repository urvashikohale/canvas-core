import type { HistoryCommand } from '../types'

export class HistoryManager {
  private stack: HistoryCommand[] = []
  private cursor = -1
  private maxSize = 100

  execute(command: HistoryCommand): void {
    this.stack = this.stack.slice(0, this.cursor + 1)
    command.execute()
    this.stack.push(command)
    if (this.stack.length > this.maxSize) {
      this.stack.shift()
    } else {
      this.cursor++
    }
  }

  undo(): void {
    if (this.cursor < 0) return
    this.stack[this.cursor].undo()
    this.cursor--
  }

  redo(): void {
    if (this.cursor >= this.stack.length - 1) return
    this.cursor++
    this.stack[this.cursor].execute()
  }

  canUndo(): boolean {
    return this.cursor >= 0
  }

  canRedo(): boolean {
    return this.cursor < this.stack.length - 1
  }

  getLabel(): string | null {
    return this.cursor >= 0 ? this.stack[this.cursor].label : null
  }
}
