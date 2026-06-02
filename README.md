# canvas-core

**The infinite canvas engine for design tools. WebGL-powered, TypeScript-first.**

canvas-core is an open-source WebGL infinite canvas engine for building Figma-like interfaces in the browser. It handles infinite pan/zoom, hit detection, multi-select, snap-to-grid, and undo/redo — with zero runtime dependencies.

## Features

- **WebGL rendering** — stable 60fps at 5,000+ shapes
- **Canvas 2D fallback** — live toggle to compare performance
- **Infinite viewport** — cursor-anchored pan and zoom
- **Interaction** — click select, rubber-band multi-select, drag, 8-handle resize
- **Snap** — grid snap and alignment guides
- **History** — 100-level undo/redo stack
- **TypeScript** — full type definitions

## Quick start

```bash
npm install
npm run dev      # demo at http://localhost:5173
npm run build    # library + demo
npm test
```

### Library usage

```typescript
import { Canvas } from 'canvas-core'

const canvas = new Canvas({
  container: document.getElementById('canvas')!,
  settings: { renderMode: 'webgl' },
})

canvas.addNode({
  type: 'rect',
  x: 100,
  y: 100,
  width: 200,
  height: 120,
  fill: { r: 0.2, g: 0.5, b: 1, a: 1 },
  stroke: { r: 0, g: 0, b: 0, a: 0 },
  strokeWidth: 0,
  rotation: 0,
  visible: true,
  locked: false,
  opacity: 1,
  cornerRadius: 8,
  name: 'box',
})
```

## Demo controls

| Action | Input |
|--------|--------|
| Pan | Middle-click, Alt+drag, or Space+drag |
| Zoom | Ctrl/Cmd + scroll |
| Select | Click |
| Multi-select | Shift+click or rubber-band |
| Undo/Redo | ⌘Z / ⌘⇧Z |
| Stress test | +1000 / +5000 buttons |

## Project structure

```
src/           Library source (published to npm)
demo/          Live demo (Vercel)
tests/         Vitest unit tests
```

## Deploy

```bash
npm run build:demo
npx vercel --prod
```

## License

MIT
