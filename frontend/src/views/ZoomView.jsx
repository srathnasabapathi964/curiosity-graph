import { useEffect, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { drawPlanetOrb, drawSpringTether } from '../utils/orbRenderer'
import { getPlanetPalette, hasPlanetRing } from '../utils/palette'
import { spaceSound } from '../utils/sound'

export default function ZoomView({
  concept,
  neighbours,
  breadcrumbs,
  onBack,
  onHopConcept,
  onJumpBreadcrumb,
}) {
  const canvasRef = useRef(null)
  const [hoveredMoon, setHoveredMoon] = useState(null)
  const onHopRef = useRef(onHopConcept)
  onHopRef.current = onHopConcept

  useEffect(() => {
    setHoveredMoon(null)
  }, [concept])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !concept) return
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
    const cy = () => height / 2 - 6

    const mainPalette = getPlanetPalette(concept.id)
    const mainHasRing = hasPlanetRing(concept.id)
    const targetMainRadius = Math.min(76, Math.max(54, Math.min(width, height) * 0.088))

    // Spring-animated entrance radius for central planet
    let mainRadius = 18
    let mainRadiusVel = 0

    const list = neighbours || []
    const orbitRx = Math.min(width * 0.34, 300)
    const orbitRy = orbitRx * 0.44
    const tilt = -0.18

    const moons = list.map((n, idx) => {
      const angle = (idx / Math.max(1, list.length)) * Math.PI * 2 - Math.PI * 0.25
      const lx = Math.cos(angle) * orbitRx
      const ly = Math.sin(angle) * orbitRy
      const rx = lx * Math.cos(tilt) - ly * Math.sin(tilt)
      const ry = lx * Math.sin(tilt) + ly * Math.cos(tilt)
      return {
        concept: n,
        angle,
        orbitSpeed: 0.0026 + (idx % 2) * 0.0005,
        radius: 20,
        palette: getPlanetPalette(n.id),
        hasRing: hasPlanetRing(n.id),
        x: cx() + rx * 0.25,
        y: cy() + ry * 0.25,
        vx: (rx / (orbitRx || 1)) * 6,
        vy: (ry / (orbitRy || 1)) * 4,
        homeX: cx() + rx,
        homeY: cy() + ry,
      }
    })

    let dragged = null
    let hovered = null
    let dragStart = { x: 0, y: 0 }
    let lastPointer = { x: 0, y: 0 }
    let dragMoved = false

    const findMoonAt = (px, py) => {
      for (let i = moons.length - 1; i >= 0; i -= 1) {
        const m = moons[i]
        if (Math.hypot(px - m.x, py - m.y) <= m.radius + 14) return m
      }
      return null
    }

    const onPointerDown = (e) => {
      const hit = findMoonAt(e.clientX, e.clientY)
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

      const hit = findMoonAt(px, py)
      if (hit !== hovered) {
        hovered = hit
        setHoveredMoon(hit ? hit.concept : null)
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
        onHopRef.current(target.concept)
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

      const centerX = cx()
      const centerY = cy()

      // Spring-animate central planet zoom-in
      mainRadiusVel += (targetMainRadius - mainRadius) * 0.11
      mainRadiusVel *= 0.74
      mainRadius += mainRadiusVel

      // Tilted dashed orbital ring
      ctx.save()
      ctx.translate(centerX, centerY)
      ctx.rotate(tilt)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)'
      ctx.lineWidth = 1.15
      ctx.setLineDash([4, 6])
      ctx.beginPath()
      ctx.ellipse(0, 0, orbitRx, orbitRy, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      // Step moon physics
      moons.forEach((m) => {
        if (m !== dragged) {
          m.angle += m.orbitSpeed
        }
        const lx = Math.cos(m.angle) * orbitRx
        const ly = Math.sin(m.angle) * orbitRy
        const rx = lx * Math.cos(tilt) - ly * Math.sin(tilt)
        const ry = lx * Math.sin(tilt) + ly * Math.cos(tilt)

        m.homeX = centerX + rx
        m.homeY = centerY + ry

        if (m !== dragged) {
          const ax = (m.homeX - m.x) * 0.04
          const ay = (m.homeY - m.y) * 0.04
          m.vx = (m.vx + ax) * 0.91
          m.vy = (m.vy + ay) * 0.91
          m.x += m.vx
          m.y += m.vy
        }
      })

      // Moon-moon and moon-planet soft collisions
      for (let i = 0; i < moons.length; i += 1) {
        const a = moons[i]
        // Bounce off central planet
        if (a !== dragged) {
          const dx = a.x - centerX
          const dy = a.y - centerY
          const dist = Math.hypot(dx, dy) || 1
          const minCenter = mainRadius + a.radius + 18
          if (dist < minCenter) {
            const nx = dx / dist
            const ny = dy / dist
            a.x = centerX + nx * minCenter
            a.y = centerY + ny * minCenter
            a.vx += nx * 1.8
            a.vy += ny * 1.8
            spaceSound.playBounce(1.2)
          }
        }
        for (let j = i + 1; j < moons.length; j += 1) {
          const b = moons[j]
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
              a.vx -= nx * 1.1
              a.vy -= ny * 1.1
            }
            if (b !== dragged) {
              b.x += nx * overlap * 0.5
              b.y += ny * overlap * 0.5
              b.vx += nx * 1.1
              b.vy += ny * 1.1
            }
          }
        }
      }

      // Draw curved tethers behind back moons
      moons.forEach((m) => {
        const stretch = Math.hypot(m.x - m.homeX, m.y - m.homeY)
        drawSpringTether(
          ctx,
          centerX,
          centerY,
          m.x,
          m.y,
          m.palette.tether,
          m === hovered || m === dragged,
          Math.min(42, 10 + stretch * 0.25)
        )
      })

      // Draw back moons (above centerY) -> main planet -> front moons (below centerY)
      const backMoons = moons.filter((m) => m.y < centerY).sort((a, b) => a.y - b.y)
      const frontMoons = moons.filter((m) => m.y >= centerY).sort((a, b) => a.y - b.y)

      backMoons.forEach((m) => {
        drawPlanetOrb(ctx, {
          x: m.x,
          y: m.y,
          radius: m.radius,
          palette: m.palette,
          label: m.concept.name,
          isHovered: m === hovered,
          isDragging: m === dragged,
          hasRing: m.hasRing,
        })
      })

      // Central big planet
      const floatOffset = Math.sin(frame * 0.025) * 3
      drawPlanetOrb(ctx, {
        x: centerX,
        y: centerY + floatOffset,
        radius: Math.max(8, mainRadius),
        palette: mainPalette,
        label: '',
        hasRing: mainHasRing,
        ringAngle: -0.25,
      })

      frontMoons.forEach((m) => {
        drawPlanetOrb(ctx, {
          x: m.x,
          y: m.y,
          radius: m.radius,
          palette: m.palette,
          label: m.concept.name,
          isHovered: m === hovered,
          isDragging: m === dragged,
          hasRing: m.hasRing,
        })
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
  }, [concept, neighbours])

  const shownConcept = hoveredMoon || concept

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

      {/* Top-left floating Back + Breadcrumb pill */}
      <div
        className="anim-float-in"
        style={{
          position: 'fixed',
          top: '74px',
          left: '28px',
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <button
          type="button"
          onClick={onBack}
          className="glass-pill glass-pill-interactive"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 14px',
            borderRadius: '999px',
            fontSize: '13px',
            fontWeight: 500,
          }}
        >
          <ArrowLeft size={14} />
          Back
        </button>

        {breadcrumbs.length > 0 && (
          <div
            className="glass-pill"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '7px 14px',
              borderRadius: '999px',
              fontSize: '12.5px',
              color: 'rgba(226, 232, 255, 0.72)',
              maxWidth: 'min(520px, 65vw)',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
            }}
          >
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1
              return (
                <span
                  key={`${crumb.id || crumb.label}-${idx}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}
                >
                  {idx > 0 && <span style={{ opacity: 0.4 }}>›</span>}
                  <button
                    type="button"
                    disabled={isLast}
                    onClick={() => onJumpBreadcrumb(idx)}
                    style={{
                      color: isLast ? '#FFFFFF' : 'rgba(226, 232, 255, 0.65)',
                      fontWeight: isLast ? 600 : 400,
                      cursor: isLast ? 'default' : 'pointer',
                    }}
                  >
                    {crumb.label}
                  </button>
                </span>
              )
            })}
          </div>
        )}
      </div>

      {/* Bottom-left minimal frosted info card */}
      <div
        key={shownConcept.id}
        className="glass-card anim-pop-in"
        style={{
          position: 'fixed',
          bottom: '26px',
          left: '28px',
          zIndex: 20,
          width: 'min(315px, calc(100vw - 56px))',
          borderRadius: '20px',
          padding: '18px 20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '6px',
          }}
        >
          <h2
            className="font-display"
            style={{
              fontSize: '18px',
              fontWeight: 600,
              color: '#FFFFFF',
            }}
          >
            {shownConcept.name}
          </h2>
          {hoveredMoon && (
            <span
              style={{
                fontSize: '11px',
                padding: '2px 8px',
                borderRadius: '999px',
                background: 'rgba(255, 226, 138, 0.16)',
                color: '#FFE28A',
              }}
            >
              Moon preview
            </span>
          )}
        </div>

        <p
          style={{
            fontSize: '13px',
            lineHeight: 1.5,
            color: 'rgba(226, 232, 255, 0.78)',
            marginBottom: '12px',
          }}
        >
          {shownConcept.description}
        </p>

        <div
          style={{
            fontSize: '11.5px',
            color: 'rgba(203, 213, 245, 0.5)',
          }}
        >
          {hoveredMoon
            ? 'Click this moon to hop here →'
            : `Drag moons to play · Click any moon to hop (${(neighbours || []).length})`}
        </div>
      </div>
    </div>
  )
}
