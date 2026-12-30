import { useEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { drawPlanetOrb, drawSunOrb } from '../utils/orbRenderer'
import { getPlanetPalette, hasPlanetRing } from '../utils/palette'
import { spaceSound } from '../utils/sound'

export default function TrailView({ trail, onSelectTrailItem, onClearTrail, onStartExploring }) {
  const canvasRef = useRef(null)
  const [hoveredItem, setHoveredItem] = useState(null)
  const onSelectRef = useRef(onSelectTrailItem)
  onSelectRef.current = onSelectTrailItem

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

    // Lay out trail nodes in a graceful wave across the sky
    const padX = Math.max(120, width * 0.16)
    const spanX = Math.max(200, width - padX * 2)
    const cy = height * 0.48

    const nodes = trail.map((item, idx) => {
      const t = trail.length <= 1 ? 0.5 : idx / (trail.length - 1)
      const waveY = Math.sin(t * Math.PI * 1.65 - 0.5) * Math.min(115, height * 0.17)
      const ax = padX + t * spanX
      const ay = cy - waveY
      return {
        item,
        idx,
        anchorX: ax,
        anchorY: ay,
        x: ax,
        y: ay + 24,
        vx: 0,
        vy: 0,
        radius: item.type === 'question' ? 22 : 19,
        palette: getPlanetPalette(item.id || item.label),
        hasRing: item.type !== 'question' && hasPlanetRing(item.id || item.label),
        phase: idx * 0.9,
      }
    })

    // Dim ghost constellation stars in background
    const ghosts = Array.from({ length: 8 }, (_, i) => ({
      rx: 0.15 + ((i * 0.11) % 0.72),
      ry: 0.22 + ((i * 0.19) % 0.56),
      r: 3 + (i % 3),
    }))

    let dragged = null
    let hovered = null
    let dragStart = { x: 0, y: 0 }
    let lastPointer = { x: 0, y: 0 }
    let dragMoved = false

    const findNodeAt = (px, py) => {
      for (let i = nodes.length - 1; i >= 0; i -= 1) {
        const n = nodes[i]
        if (Math.hypot(px - n.x, py - n.y) <= n.radius + 14) return n
      }
      return null
    }

    const onPointerDown = (e) => {
      const hit = findNodeAt(e.clientX, e.clientY)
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
        dragged.vx = (px - lastPointer.x) * 0.85
        dragged.vy = (py - lastPointer.y) * 0.85
        dragged.x = px
        dragged.y = py
        if (Math.hypot(px - dragStart.x, py - dragStart.y) > 6) {
          dragMoved = true
        }
        lastPointer = { x: px, y: py }
        return
      }
      const hit = findNodeAt(px, py)
      if (hit !== hovered) {
        hovered = hit
        setHoveredItem(hit ? { ...hit.item, x: hit.x, y: hit.y } : null)
        canvas.style.cursor = hit ? 'pointer' : 'default'
        if (hit) spaceSound.playHover()
      }
    }

    const onPointerUp = () => {
      if (!dragged) return
      const target = dragged
      const wasClick = !dragMoved
      dragged = null
      canvas.style.cursor = hovered ? 'pointer' : 'default'
      if (wasClick) {
        onSelectRef.current(target.item)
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

      // Faint background ghost web
      ctx.save()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)'
      ctx.lineWidth = 1
      for (let i = 0; i < ghosts.length - 1; i += 1) {
        const a = ghosts[i]
        const b = ghosts[i + 1]
        ctx.beginPath()
        ctx.moveTo(a.rx * width, a.ry * height)
        ctx.lineTo(b.rx * width, b.ry * height)
        ctx.stroke()
      }
      ghosts.forEach((g) => {
        ctx.fillStyle = 'rgba(226, 232, 255, 0.22)'
        ctx.beginPath()
        ctx.arc(g.rx * width, g.ry * height, g.r, 0, Math.PI * 2)
        ctx.fill()
      })
      ctx.restore()

      // Update node springs
      nodes.forEach((n) => {
        const tx = n.anchorX + Math.sin(frame * 0.015 + n.phase) * 7
        const ty = n.anchorY + Math.cos(frame * 0.013 + n.phase) * 9
        if (n !== dragged) {
          n.vx = (n.vx + (tx - n.x) * 0.045) * 0.9
          n.vy = (n.vy + (ty - n.y) * 0.045) * 0.9
          n.x += n.vx
          n.y += n.vy
        }
      })

      // Connect constellation path with glowing smooth gradient curves & travelling spark
      for (let i = 0; i < nodes.length - 1; i += 1) {
        const a = nodes[i]
        const b = nodes[i + 1]
        const midX = (a.x + b.x) / 2
        const midY = (a.y + b.y) / 2 - 22

        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y)
        grad.addColorStop(0, a.palette.core)
        grad.addColorStop(1, b.palette.core)

        ctx.save()
        ctx.strokeStyle = grad
        ctx.globalAlpha = 0.62
        ctx.lineWidth = 2.2
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.quadraticCurveTo(midX, midY, b.x, b.y)
        ctx.stroke()

        // Animated light pulse travelling along each link
        const t = ((frame * 0.008 + i * 0.27) % 1)
        const px = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * midX + t * t * b.x
        const py = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * midY + t * t * b.y
        ctx.fillStyle = '#FFFFFF'
        ctx.globalAlpha = 0.85
        ctx.beginPath()
        ctx.arc(px, py, 2.4, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      // Draw constellation stars/planets
      nodes.forEach((n) => {
        if (n.item.type === 'question') {
          drawSunOrb(ctx, n.x, n.y, n.radius, n.item.shortLabel || n.item.label, frame * 0.04)
        } else {
          drawPlanetOrb(ctx, {
            x: n.x,
            y: n.y,
            radius: n.radius,
            palette: n.palette,
            label: n.item.label,
            isHovered: n === hovered,
            isDragging: n === dragged,
            hasRing: n.hasRing,
          })
        }
      })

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
  }, [trail])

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

      {/* Top-left subtle title */}
      <div
        className="anim-float-in"
        style={{
          position: 'fixed',
          top: '76px',
          left: '28px',
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <h2
          className="font-display"
          style={{
            fontSize: '20px',
            fontWeight: 600,
            color: '#F5F7FF',
          }}
        >
          Your Constellation
        </h2>

        {trail.length > 0 && (
          <button
            type="button"
            onClick={onClearTrail}
            className="glass-pill glass-pill-interactive"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 11px',
              borderRadius: '999px',
              fontSize: '12px',
              color: 'rgba(226, 232, 255, 0.72)',
            }}
          >
            <Trash2 size={12} />
            Clear
          </button>
        )}
      </div>

      {/* Empty state if user visits Trail first */}
      {trail.length === 0 && (
        <div
          className="anim-float-in"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '14px',
            pointerEvents: 'none',
          }}
        >
          <p style={{ fontSize: '15px', color: 'rgba(226, 232, 255, 0.65)' }}>
            Your sky is empty — ask a question to chart your first star.
          </p>
          <button
            type="button"
            onClick={onStartExploring}
            className="glass-pill glass-pill-interactive"
            style={{
              pointerEvents: 'auto',
              padding: '9px 18px',
              borderRadius: '999px',
              fontSize: '13.5px',
              fontWeight: 500,
            }}
          >
            Ask the sky →
          </button>
        </div>
      )}

      {/* Hover bubble preview */}
      {hoveredItem && hoveredItem.description && (
        <div
          className="glass-card anim-pop-in"
          style={{
            position: 'fixed',
            left: `${Math.min(window.innerWidth - 260, Math.max(20, hoveredItem.x + 26))}px`,
            top: `${Math.max(84, hoveredItem.y - 44)}px`,
            width: '235px',
            zIndex: 25,
            borderRadius: '16px',
            padding: '12px 14px',
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontSize: '13.5px', fontWeight: 600, marginBottom: '4px' }}>
            {hoveredItem.label}
          </div>
          <div style={{ fontSize: '12px', color: 'rgba(226, 232, 255, 0.72)', lineHeight: 1.4 }}>
            {hoveredItem.description}
          </div>
        </div>
      )}

      {/* Bottom floating chip dock */}
      {trail.length > 0 && (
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
            gap: '10px',
            padding: '8px 16px',
            borderRadius: '999px',
            maxWidth: 'calc(100vw - 48px)',
            overflowX: 'auto',
            whiteSpace: 'nowrap',
          }}
        >
          {trail.map((item, idx) => {
            const palette = getPlanetPalette(item.id || item.label)
            return (
              <span
                key={`${item.id || item.label}-${idx}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
              >
                {idx > 0 && (
                  <span style={{ color: 'rgba(255, 255, 255, 0.28)', fontSize: '12px' }}>·</span>
                )}
                <button
                  type="button"
                  onClick={() => onSelectTrailItem(item)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '12.5px',
                    color: 'rgba(240, 244, 255, 0.85)',
                    transition: 'color 0.2s ease',
                  }}
                >
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '999px',
                      background: item.type === 'question' ? '#FFD88A' : palette.core,
                      boxShadow: `0 0 8px ${item.type === 'question' ? 'rgba(255,216,138,0.75)' : palette.glow}`,
                    }}
                  />
                  {item.shortLabel || item.label}
                </button>
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}
