import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Pause, Play, RotateCcw, Sparkles, Waves } from 'lucide-react'
import { drawPlanetOrb, drawSpringTether, drawSunOrb } from '../utils/orbRenderer'
import { getPlanetPalette, hasPlanetRing } from '../utils/palette'
import { spaceSound } from '../utils/sound'

export default function SpaceView({ data, onZoomConcept, loading }) {
  const canvasRef = useRef(null)
  const tooltipRef = useRef(null)
  const [selected, setSelected] = useState(null) // { node, x, y }
  const [paused, setPaused] = useState(false)
  const [bouncy, setBouncy] = useState(true)

  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const bouncyRef = useRef(bouncy)
  bouncyRef.current = bouncy

  const nodesRef = useRef([])
  const selectedIdRef = useRef(null)

  const scatterActionRef = useRef(null)
  const resetActionRef = useRef(null)

  useEffect(() => {
    setSelected(null)
    selectedIdRef.current = null
  }, [data])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !data) return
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

    const cx = () => width / 2
    const cy = () => height / 2 + 12

    const startNodes = data.start || []
    const candidateNodes = (data.candidates || []).slice(0, 7)

    const maxRx = Math.min(width * 0.39, 430)
    const minRx = Math.min(width * 0.17, 165)

    // Build orbital physics nodes
    const bodies = []

    startNodes.forEach((c, idx) => {
      const angle = (idx / Math.max(1, startNodes.length)) * Math.PI * 2 - Math.PI * 0.35
      const orbitRx = minRx + (idx % 2) * 26
      const orbitRy = orbitRx * 0.56
      const homeX = cx() + Math.cos(angle) * orbitRx
      const homeY = cy() + Math.sin(angle) * orbitRy
      bodies.push({
        id: c.id,
        name: c.name,
        description: c.description,
        isStart: true,
        score: null,
        orbitRx,
        orbitRy,
        angle,
        orbitSpeed: 0.0022 + (idx % 2) * 0.0004,
        radius: 23,
        palette: getPlanetPalette(c.id),
        hasRing: hasPlanetRing(c.id),
        // Start slightly bunched near sun for juicy spring-out entrance animation!
        x: cx() + Math.cos(angle) * 26,
        y: cy() + Math.sin(angle) * 16,
        vx: Math.cos(angle) * 4.2,
        vy: Math.sin(angle) * 2.6,
        homeX,
        homeY,
      })
    })

    candidateNodes.forEach((c, idx) => {
      const score = typeof c.score === 'number' ? c.score : 0.5
      const closeness = 1 - Math.max(0.1, Math.min(0.95, score))
      const orbitRx = minRx + 68 + closeness * (maxRx - minRx - 40)
      const orbitRy = orbitRx * 0.56
      const angle = (idx / Math.max(1, candidateNodes.length)) * Math.PI * 2 + 0.45
      const homeX = cx() + Math.cos(angle) * orbitRx
      const homeY = cy() + Math.sin(angle) * orbitRy
      bodies.push({
        id: c.id,
        name: c.name,
        description: c.description,
        isStart: false,
        score,
        orbitRx,
        orbitRy,
        angle,
        orbitSpeed: 0.0012 + (idx % 3) * 0.0003,
        radius: 17 + Math.round(score * 7),
        palette: getPlanetPalette(c.id),
        hasRing: hasPlanetRing(c.id),
        x: cx() + Math.cos(angle) * 32,
        y: cy() + Math.sin(angle) * 20,
        vx: Math.cos(angle) * 5.2,
        vy: Math.sin(angle) * 3.4,
        homeX,
        homeY,
      })
    })

    nodesRef.current = bodies

    // Pre-select the first start match subtly after entrance? Wait: let user click to feel cleanest,
    // or show a tiny hint until they click/drag!
    scatterActionRef.current = () => {
      spaceSound.playWarp()
      bodies.forEach((b) => {
        const a = Math.random() * Math.PI * 2
        const power = 11 + Math.random() * 9
        b.vx += Math.cos(a) * power
        b.vy += Math.sin(a) * power
      })
    }

    resetActionRef.current = () => {
      spaceSound.playSelect()
      setSelected(null)
      selectedIdRef.current = null
      bodies.forEach((b) => {
        b.x = cx() + Math.cos(b.angle) * b.orbitRx
        b.y = cy() + Math.sin(b.angle) * b.orbitRy
        b.vx = 0
        b.vy = 0
      })
    }

    let dragged = null
    let hovered = null
    let dragStart = { x: 0, y: 0 }
    let lastPointer = { x: 0, y: 0 }
    let dragMoved = false

    const findBodyAt = (px, py) => {
      for (let i = bodies.length - 1; i >= 0; i -= 1) {
        const b = bodies[i]
        if (Math.hypot(px - b.x, py - b.y) <= b.radius + 14) return b
      }
      return null
    }

    const onPointerDown = (e) => {
      const hit = findBodyAt(e.clientX, e.clientY)
      if (!hit) {
        // Clicking empty space dismisses the floating bubble
        setSelected(null)
        selectedIdRef.current = null
        return
      }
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
        dragged.vx = (px - lastPointer.x) * 0.9
        dragged.vy = (py - lastPointer.y) * 0.9
        dragged.x = px
        dragged.y = py
        if (Math.hypot(px - dragStart.x, py - dragStart.y) > 6) {
          dragMoved = true
        }
        lastPointer = { x: px, y: py }
        return
      }

      const hit = findBodyAt(px, py)
      if (hit !== hovered) {
        hovered = hit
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
        selectedIdRef.current = target.id
        setSelected({
          node: target,
          x: target.x,
          y: target.y,
        })
      }
    }

    const onDoubleClick = (e) => {
      const hit = findBodyAt(e.clientX, e.clientY)
      if (hit) {
        onZoomConcept(hit)
      }
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('dblclick', onDoubleClick)

    let frame = 0
    let rafId = 0

    const tick = () => {
      frame += 1
      ctx.clearRect(0, 0, width, height)

      const centerX = cx()
      const centerY = cy()
      const isPaused = pausedRef.current
      const isBouncy = bouncyRef.current

      const springK = isBouncy ? 0.042 : 0.025
      const damping = isBouncy ? 0.915 : 0.84
      const bounceRestitution = isBouncy ? 1.15 : 0.65

      // 1. Draw faint tilted orbital rings
      const uniqueOrbits = []
      bodies.forEach((b) => {
        if (!uniqueOrbits.some((u) => Math.abs(u.rx - b.orbitRx) < 18)) {
          uniqueOrbits.push({ rx: b.orbitRx, ry: b.orbitRy, isStart: b.isStart })
        }
      })

      uniqueOrbits.forEach((orb) => {
        ctx.save()
        ctx.strokeStyle = orb.isStart
          ? 'rgba(255, 224, 150, 0.14)'
          : 'rgba(255, 255, 255, 0.08)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.ellipse(centerX, centerY, orb.rx, orb.ry, 0, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      })

      // 2. Step physics
      bodies.forEach((b) => {
        if (!isPaused && b !== dragged) {
          b.angle += b.orbitSpeed
        }
        b.homeX = centerX + Math.cos(b.angle) * b.orbitRx
        b.homeY = centerY + Math.sin(b.angle) * b.orbitRy

        if (b !== dragged) {
          const ax = (b.homeX - b.x) * springK
          const ay = (b.homeY - b.y) * springK
          b.vx = (b.vx + ax) * damping
          b.vy = (b.vy + ay) * damping
          b.x += b.vx
          b.y += b.vy
        }
      })

      // 3. Soft planet-to-planet elastic collisions
      for (let i = 0; i < bodies.length; i += 1) {
        for (let j = i + 1; j < bodies.length; j += 1) {
          const a = bodies[i]
          const b = bodies[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const dist = Math.hypot(dx, dy) || 1
          const minDist = a.radius + b.radius + 12
          if (dist < minDist) {
            const nx = dx / dist
            const ny = dy / dist
            const overlap = minDist - dist
            const relV = Math.hypot(a.vx - b.vx, a.vy - b.vy)
            if (relV > 1.8) spaceSound.playBounce(relV)

            if (a !== dragged) {
              a.x -= nx * overlap * 0.5
              a.y -= ny * overlap * 0.5
              a.vx -= nx * bounceRestitution
              a.vy -= ny * bounceRestitution
            }
            if (b !== dragged) {
              b.x += nx * overlap * 0.5
              b.y += ny * overlap * 0.5
              b.vx += nx * bounceRestitution
              b.vy += ny * bounceRestitution
            }
          }
        }
      }

      // Keep clear of central sun
      bodies.forEach((b) => {
        if (b === dragged) return
        const dx = b.x - centerX
        const dy = b.y - centerY
        const dist = Math.hypot(dx, dy) || 1
        const minSun = 46 + b.radius
        if (dist < minSun) {
          const nx = dx / dist
          const ny = dy / dist
          b.x = centerX + nx * minSun
          b.y = centerY + ny * minSun
          b.vx += nx * 1.6
          b.vy += ny * 1.6
        }
      })

      // 4. Draw curved spring tethers
      bodies.forEach((b) => {
        const isFocus = b === hovered || b === dragged || b.id === selectedIdRef.current
        const stretch = Math.hypot(b.x - b.homeX, b.y - b.homeY)
        drawSpringTether(
          ctx,
          centerX,
          centerY,
          b.x,
          b.y,
          b.palette.tether,
          isFocus,
          Math.min(48, 12 + stretch * 0.25)
        )
      })

      // 5. Draw central Sun ("Your Question")
      drawSunOrb(ctx, centerX, centerY, 34, 'Your Question', frame * 0.04)

      // 6. Draw planets sorted by Y for subtle depth overlap
      const sorted = [...bodies].sort((a, b) => a.y - b.y)
      sorted.forEach((b) => {
        const isSelected = b.id === selectedIdRef.current
        drawPlanetOrb(ctx, {
          x: b.x,
          y: b.y,
          radius: b.radius,
          palette: b.palette,
          label: b.name,
          isHovered: b === hovered,
          isSelected,
          isDragging: b === dragged,
          hasRing: b.hasRing,
        })
      })

      // Keep floating bubble anchored smoothly to the selected orb as it orbits!
      if (selectedIdRef.current && tooltipRef.current) {
        const active = bodies.find((b) => b.id === selectedIdRef.current)
        if (active) {
          const cardW = 246
          const cardH = 148
          const pad = 20
          let left = active.x + 28
          let top = active.y - 76
          if (left + cardW > width - pad) left = active.x - cardW - 28
          if (left < pad) left = pad
          if (top < 78) top = 78
          if (top + cardH > height - 92) top = height - cardH - 92
          tooltipRef.current.style.left = `${left}px`
          tooltipRef.current.style.top = `${top}px`
        }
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
      canvas.removeEventListener('dblclick', onDoubleClick)
    }
  }, [data, onZoomConcept])

  // Position tooltip neatly without overflowing viewport
  const getTooltipStyle = () => {
    if (!selected) return {}
    const cardW = 246
    const cardH = 148
    const pad = 20
    let left = selected.x + 28
    let top = selected.y - 76

    if (left + cardW > window.innerWidth - pad) {
      left = selected.x - cardW - 28
    }
    if (top < 78) top = 78
    if (top + cardH > window.innerHeight - 92) {
      top = window.innerHeight - cardH - 92
    }
    return { left: `${left}px`, top: `${top}px`, width: `${cardW}px` }
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', zIndex: 2 }}>
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 2,
        }}
      />

      {loading && (
        <div
          className="glass-pill anim-pop-in"
          style={{
            position: 'fixed',
            top: '78px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 20,
            padding: '6px 14px',
            borderRadius: '999px',
            fontSize: '12px',
            color: '#FFE28A',
          }}
        >
          Charting solar system...
        </div>
      )}

      {/* Minimal Floating Concept Bubble Card */}
      {selected && (
        <div
          ref={tooltipRef}
          key={selected.node.id}
          className="glass-card anim-pop-in"
          style={{
            position: 'fixed',
            zIndex: 25,
            borderRadius: '18px',
            padding: '15px 16px',
            ...getTooltipStyle(),
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              marginBottom: '6px',
            }}
          >
            <h3
              className="font-display"
              style={{
                fontSize: '15px',
                fontWeight: 600,
                color: '#FFFFFF',
                lineHeight: 1.2,
              }}
            >
              {selected.node.name}
            </h3>
            <span
              style={{
                fontSize: '10.5px',
                padding: '2px 7px',
                borderRadius: '999px',
                background: 'rgba(255, 255, 255, 0.1)',
                color: selected.node.isStart ? '#FFE28A' : 'rgba(226, 232, 255, 0.72)',
                flexShrink: 0,
              }}
            >
              {selected.node.isStart
                ? 'Core match'
                : `${Math.round((selected.node.score || 0.5) * 100)}%`}
            </span>
          </div>

          <p
            style={{
              fontSize: '12.5px',
              lineHeight: 1.45,
              color: 'rgba(226, 232, 255, 0.75)',
              marginBottom: '12px',
            }}
          >
            {selected.node.description}
          </p>

          <button
            type="button"
            onClick={() => onZoomConcept(selected.node)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#F5F7FF',
              color: '#0D1020',
              fontSize: '12.5px',
              fontWeight: 600,
              padding: '7px 13px',
              borderRadius: '999px',
              transition: 'transform 0.18s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.04)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)'
            }}
          >
            Zoom in <ArrowRight size={13} />
          </button>
        </div>
      )}

      {/* Bottom Floating Physics Dock */}
      <div
        className="glass-pill anim-float-in"
        style={{
          position: 'fixed',
          bottom: '24px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          padding: '5px 7px',
          borderRadius: '999px',
          fontSize: '12px',
          maxWidth: 'calc(100vw - 24px)',
          overflowX: 'auto',
          whiteSpace: 'nowrap',
        }}
      >
        <button
          type="button"
          onClick={() => {
            setBouncy((v) => !v)
            spaceSound.playHover()
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '999px',
            background: bouncy ? 'rgba(255, 255, 255, 0.11)' : 'transparent',
            color: bouncy ? '#FFFFFF' : 'rgba(226, 232, 255, 0.68)',
            transition: 'background 0.2s ease',
          }}
        >
          <Waves size={13} />
          Physics: {bouncy ? 'Bouncy' : 'Gentle'}
        </button>

        <button
          type="button"
          onClick={() => {
            setPaused((p) => !p)
            spaceSound.playHover()
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '999px',
            color: 'rgba(226, 232, 255, 0.78)',
          }}
        >
          {paused ? <Play size={13} /> : <Pause size={13} />}
          {paused ? 'Resume' : 'Pause'}
        </button>

        <button
          type="button"
          onClick={() => scatterActionRef.current?.()}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '999px',
            color: '#FFE28A',
          }}
        >
          <Sparkles size={13} />
          Scatter
        </button>

        <button
          type="button"
          onClick={() => resetActionRef.current?.()}
          title="Reset orbits"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '30px',
            height: '30px',
            borderRadius: '999px',
            color: 'rgba(226, 232, 255, 0.6)',
          }}
        >
          <RotateCcw size={13} />
        </button>
      </div>
    </div>
  )
}
