import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { getAmbientConcepts } from '../api/client'
import { drawPlanetOrb } from '../utils/orbRenderer'
import { getPlanetPalette, hasPlanetRing } from '../utils/palette'
import { spaceSound } from '../utils/sound'

const STARTER_PROMPTS = [
  { label: 'fake news', query: 'why do people believe in fake news?' },
  { label: 'gut feelings', query: 'how do gut feelings shape our decisions?' },
  { label: 'random patterns', query: 'why do we see patterns in randomness?' },
]

const AMBIENT_IDS = [
  'misinformation',
  'intuition',
  'pattern_recognition',
  'emotion',
  'probability',
  'overfitting',
  'social_influence',
]

export default function HomeView({ onLaunchQuestion, onJumpConcept }) {
  const [query, setQuery] = useState('')
  const [hoveredOrb, setHoveredOrb] = useState(null)
  const canvasRef = useRef(null)
  const onJumpRef = useRef(onJumpConcept)
  onJumpRef.current = onJumpConcept

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const concepts = getAmbientConcepts().filter((c) => AMBIENT_IDS.includes(c.id))
    const anchors = [
      { rx: 0.21, ry: 0.34, r: 16 },
      { rx: 0.79, ry: 0.27, r: 13 },
      { rx: 0.14, ry: 0.72, r: 15 },
      { rx: 0.45, ry: 0.84, r: 17 },
      { rx: 0.87, ry: 0.66, r: 15 },
      { rx: 0.71, ry: 0.82, r: 11 },
      { rx: 0.28, ry: 0.18, r: 10 },
    ]

    const orbs = concepts.map((c, idx) => {
      const a = anchors[idx % anchors.length]
      return {
        concept: c,
        anchorRx: a.rx,
        anchorRy: a.ry,
        x: width * a.rx,
        y: height * a.ry,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        radius: a.r,
        palette: getPlanetPalette(c.id),
        hasRing: hasPlanetRing(c.id),
        phase: idx * 1.1,
      }
    })

    let dragged = null
    let dragStart = { x: 0, y: 0 }
    let dragMoved = false
    let hovered = null
    let lastPointer = { x: 0, y: 0 }

    const findOrbAt = (px, py) => {
      for (let i = orbs.length - 1; i >= 0; i -= 1) {
        const o = orbs[i]
        if (Math.hypot(px - o.x, py - o.y) <= o.radius + 14) return o
      }
      return null
    }

    const onPointerDown = (e) => {
      const hit = findOrbAt(e.clientX, e.clientY)
      if (!hit) return
      dragged = hit
      dragStart = { x: e.clientX, y: e.clientY }
      lastPointer = { x: e.clientX, y: e.clientY }
      dragMoved = false
      canvas.style.cursor = 'grabbing'
      spaceSound.playHover()
    }

    const onPointerMove = (e) => {
      const px = e.clientX
      const py = e.clientY
      if (dragged) {
        const vx = px - lastPointer.x
        const vy = py - lastPointer.y
        dragged.x = px
        dragged.y = py
        dragged.vx = vx * 0.85
        dragged.vy = vy * 0.85
        if (Math.hypot(px - dragStart.x, py - dragStart.y) > 5) {
          dragMoved = true
        }
        lastPointer = { x: px, y: py }
        return
      }

      const hit = findOrbAt(px, py)
      if (hit !== hovered) {
        hovered = hit
        setHoveredOrb(hit ? { ...hit.concept, x: hit.x, y: hit.y } : null)
        canvas.style.cursor = hit ? 'grab' : 'default'
        if (hit) spaceSound.playHover()
      }
    }

    const onPointerUp = () => {
      if (!dragged) return
      const target = dragged
      const wasClick = !dragMoved
      dragged = null
      canvas.style.cursor = hovered ? 'grab' : 'default'
      if (wasClick) {
        spaceSound.playSelect()
        onJumpRef.current(target.concept)
      }
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)

    let frame = 0
    let rafId = 0

    const tick = () => {
      frame += 1
      ctx.clearRect(0, 0, width, height)

      // Center safe zone around headline & input so ambient planets gently bounce around it
      const safeX = width / 2
      const safeY = height / 2
      const safeW = Math.min(540, width * 0.65) * 0.5
      const safeH = 115

      for (let i = 0; i < orbs.length; i += 1) {
        const o = orbs[i]
        if (o !== dragged) {
          const targetX = width * o.anchorRx + Math.sin(frame * 0.012 + o.phase) * 16
          const targetY = height * o.anchorRy + Math.cos(frame * 0.01 + o.phase * 1.3) * 14
          o.vx += (targetX - o.x) * 0.008
          o.vy += (targetY - o.y) * 0.008
          o.vx *= 0.94
          o.vy *= 0.94
          o.x += o.vx
          o.y += o.vy

          // Soft bounce off screen edges
          const pad = o.radius + 20
          if (o.x < pad) {
            o.x = pad
            o.vx = Math.abs(o.vx) * 0.78
          } else if (o.x > width - pad) {
            o.x = width - pad
            o.vx = -Math.abs(o.vx) * 0.78
          }
          if (o.y < pad + 54) {
            o.y = pad + 54
            o.vy = Math.abs(o.vy) * 0.78
          } else if (o.y > height - pad) {
            o.y = height - pad
            o.vy = -Math.abs(o.vy) * 0.78
          }

          // Gently deflect away from center search pill
          const dxSafe = o.x - safeX
          const dySafe = o.y - safeY
          if (Math.abs(dxSafe) < safeW + o.radius && Math.abs(dySafe) < safeH + o.radius) {
            const pushY = dySafe >= 0 ? 1 : -1
            o.vy += pushY * 0.55
          }
        }
      }

      // Orb-to-orb soft collisions
      for (let i = 0; i < orbs.length; i += 1) {
        for (let j = i + 1; j < orbs.length; j += 1) {
          const a = orbs[i]
          const b = orbs[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const dist = Math.hypot(dx, dy) || 1
          const minDist = a.radius + b.radius + 14
          if (dist < minDist) {
            const nx = dx / dist
            const ny = dy / dist
            const overlap = minDist - dist
            if (a !== dragged) {
              a.x -= nx * overlap * 0.5
              a.y -= ny * overlap * 0.5
              a.vx -= nx * 0.6
              a.vy -= ny * 0.6
            }
            if (b !== dragged) {
              b.x += nx * overlap * 0.5
              b.y += ny * overlap * 0.5
              b.vx += nx * 0.6
              b.vy += ny * 0.6
            }
          }
        }
      }

      for (let i = 0; i < orbs.length; i += 1) {
        const o = orbs[i]
        drawPlanetOrb(ctx, {
          x: o.x,
          y: o.y,
          radius: o.radius,
          palette: o.palette,
          label: o === hovered || o === dragged ? o.concept.name : '',
          isHovered: o === hovered,
          isDragging: o === dragged,
          hasRing: o.hasRing,
        })
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
    }
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return
    onLaunchQuestion(trimmed)
  }

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2,
        pointerEvents: 'none',
      }}
    >
      {/* Interactive ambient planets canvas */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1,
          pointerEvents: 'auto',
        }}
      />

      {/* Minimal Centerpiece */}
      <div
        className="anim-float-in"
        style={{
          position: 'relative',
          zIndex: 5,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: 'min(580px, 90vw)',
          pointerEvents: 'none',
        }}
      >
        <h1
          className="font-display"
          style={{
            fontSize: 'clamp(2rem, 4vw, 2.95rem)',
            fontWeight: 600,
            letterSpacing: '-0.03em',
            color: '#F8FAFF',
            textAlign: 'center',
            marginBottom: '26px',
            textShadow: '0 8px 32px rgba(0, 0, 0, 0.45)',
          }}
        >
          Ask the sky anything.
        </h1>

        <form
          onSubmit={handleSubmit}
          className="glass-pill"
          style={{
            pointerEvents: 'auto',
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            padding: '7px 8px 7px 22px',
            borderRadius: '999px',
            gap: '10px',
          }}
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="What makes people believe fake news?"
            autoFocus
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              fontSize: '15.5px',
              color: '#F5F7FF',
            }}
          />
          <button
            type="submit"
            aria-label="Explore question"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '999px',
              background: 'linear-gradient(135deg, #FFE4A3 0%, #F2AF5C 100%)',
              color: '#19130A',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 18px rgba(242, 175, 92, 0.45)',
              transition: 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease',
              flexShrink: 0,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.07)'
              e.currentTarget.style.boxShadow = '0 6px 24px rgba(242, 175, 92, 0.65)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)'
              e.currentTarget.style.boxShadow = '0 4px 18px rgba(242, 175, 92, 0.45)'
            }}
          >
            <ArrowRight size={18} strokeWidth={2.3} />
          </button>
        </form>

        {/* Minimal starter prompt chips */}
        <div
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '10px',
            marginTop: '18px',
          }}
        >
          {STARTER_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onLaunchQuestion(item.query)}
              className="glass-pill glass-pill-interactive"
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                fontSize: '12.5px',
                color: 'rgba(226, 232, 255, 0.78)',
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Subtle micro-hint at bottom */}
      <div
        style={{
          position: 'fixed',
          bottom: '24px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 4,
          fontSize: '12px',
          color: 'rgba(203, 213, 245, 0.4)',
          letterSpacing: '0.01em',
          pointerEvents: 'none',
        }}
      >
        {hoveredOrb
          ? `Click to zoom into ${hoveredOrb.name} · or drag & fling`
          : 'Psst — grab and fling the floating planets'}
      </div>
    </div>
  )
}
