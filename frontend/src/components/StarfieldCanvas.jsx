import { useEffect, useRef } from 'react'

// Full-screen interactive 3D parallax starfield with cursor gravity and warp bursts
export default function StarfieldCanvas({ warpSignal = 0 }) {
  const canvasRef = useRef(null)
  const warpRef = useRef(0)

  useEffect(() => {
    if (warpSignal > 0) {
      warpRef.current = 1
    }
  }, [warpSignal])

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

    const mouse = { x: width / 2, y: height / 2, active: false, vx: 0, vy: 0 }
    const handleMove = (e) => {
      mouse.vx = e.clientX - mouse.x
      mouse.vy = e.clientY - mouse.y
      mouse.x = e.clientX
      mouse.y = e.clientY
      mouse.active = true
    }
    const handleLeave = () => {
      mouse.active = false
    }
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerleave', handleLeave)

    // Create 210 stars in 3D space
    const STAR_COUNT = 210
    const stars = Array.from({ length: STAR_COUNT }, () => ({
      x: (Math.random() - 0.5) * width * 1.4,
      y: (Math.random() - 0.5) * height * 1.4,
      z: Math.random() * 900 + 100,
      size: Math.random() * 1.6 + 0.5,
      twinkleSpeed: Math.random() * 0.02 + 0.006,
      phase: Math.random() * Math.PI * 2,
      ox: 0,
      oy: 0,
      vx: 0,
      vy: 0,
      hue: Math.random() < 0.2 ? '#FFE6B8' : Math.random() < 0.35 ? '#CFE5FF' : '#FFFFFF',
    }))

    let rafId = 0
    let frame = 0

    const tick = () => {
      frame += 1
      ctx.clearRect(0, 0, width, height)

      // Decay warp boost smoothly
      warpRef.current *= 0.935
      const warp = warpRef.current
      const zSpeed = 0.45 + warp * 24

      const cx = width / 2
      const cy = height / 2

      // Parallax shift based on cursor
      const parallaxX = mouse.active ? ((mouse.x - cx) / cx) * 18 : 0
      const parallaxY = mouse.active ? ((mouse.y - cy) / cy) * 18 : 0

      for (let i = 0; i < stars.length; i += 1) {
        const s = stars[i]
        s.z -= zSpeed
        if (s.z <= 20) {
          s.z = 980
          s.x = (Math.random() - 0.5) * width * 1.4
          s.y = (Math.random() - 0.5) * height * 1.4
          s.ox = 0
          s.oy = 0
          s.vx = 0
          s.vy = 0
        }

        const scale = 520 / s.z
        const baseX = cx + s.x * scale - parallaxX * (1 / (s.z / 500))
        const baseY = cy + s.y * scale - parallaxY * (1 / (s.z / 500))

        // Cursor gravity attraction on nearby stars
        if (mouse.active) {
          const dx = mouse.x - (baseX + s.ox)
          const dy = mouse.y - (baseY + s.oy)
          const dist = Math.hypot(dx, dy)
          if (dist < 170 && dist > 6) {
            const pull = (1 - dist / 170) * 0.95
            s.vx += (dx / dist) * pull
            s.vy += (dy / dist) * pull
          }
        }

        // Spring back to natural position
        s.vx += -s.ox * 0.045
        s.vy += -s.oy * 0.045
        s.vx *= 0.88
        s.vy *= 0.88
        s.ox += s.vx
        s.oy += s.vy

        const sx = baseX + s.ox
        const sy = baseY + s.oy

        if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue

        const depthAlpha = Math.min(1, (1000 - s.z) / 650)
        const twinkle = 0.62 + 0.38 * Math.sin(frame * s.twinkleSpeed + s.phase)
        const alpha = depthAlpha * twinkle

        const r = Math.max(0.45, s.size * scale * 0.72)

        // Motion trail when pulled by cursor or during warp burst
        const speedMag = Math.hypot(s.vx, s.vy)
        if (warp > 0.06 || speedMag > 0.6) {
          const prevScale = 520 / (s.z + zSpeed * (1.8 + warp * 4))
          const px = cx + s.x * prevScale - parallaxX * (1 / (s.z / 500)) + s.ox * 0.6
          const py = cy + s.y * prevScale - parallaxY * (1 / (s.z / 500)) + s.oy * 0.6
          ctx.strokeStyle = s.hue
          ctx.globalAlpha = Math.min(0.85, alpha * (0.45 + warp))
          ctx.lineWidth = Math.max(0.8, r * 0.9)
          ctx.beginPath()
          ctx.moveTo(px, py)
          ctx.lineTo(sx, sy)
          ctx.stroke()
        }

        ctx.fillStyle = s.hue
        ctx.globalAlpha = alpha
        ctx.beginPath()
        ctx.arc(sx, sy, r, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.globalAlpha = 1
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerleave', handleLeave)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  )
}
