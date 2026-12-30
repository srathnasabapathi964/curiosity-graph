// Shared Canvas helpers for rendering glowing 3D-shaded pastel orbs,
// subtle tilted planetary rings, and curved spring-tether filaments.

export function drawSunOrb(ctx, x, y, radius, label, pulse = 0) {
  ctx.save()

  const breathe = 1 + Math.sin(pulse) * 0.035
  const r = radius * breathe

  // Wide warm corona
  const corona = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.1)
  corona.addColorStop(0, 'rgba(255, 232, 165, 0.58)')
  corona.addColorStop(0.35, 'rgba(255, 200, 112, 0.22)')
  corona.addColorStop(1, 'rgba(255, 185, 95, 0)')
  ctx.fillStyle = corona
  ctx.beginPath()
  ctx.arc(x, y, r * 3.1, 0, Math.PI * 2)
  ctx.fill()

  // Sphere shading (3D offset highlight)
  const sphere = ctx.createRadialGradient(
    x - r * 0.28,
    y - r * 0.28,
    r * 0.08,
    x,
    y,
    r
  )
  sphere.addColorStop(0, '#FFFDF5')
  sphere.addColorStop(0.45, '#FFE8A6')
  sphere.addColorStop(1, '#F5B85B')

  ctx.fillStyle = sphere
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()

  if (label) {
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillStyle = 'rgba(245, 247, 255, 0.85)'
    ctx.fillText(label, x, y + r + 10)
  }

  ctx.restore()
}

export function drawPlanetOrb(ctx, opts) {
  const {
    x,
    y,
    radius,
    palette,
    label,
    isHovered = false,
    isSelected = false,
    isDragging = false,
    hasRing = false,
    ringAngle = -0.35,
    dimmed = false,
    subtitle = '',
  } = opts

  ctx.save()
  if (dimmed) ctx.globalAlpha = 0.48

  const scale = isDragging ? 1.14 : isHovered ? 1.09 : isSelected ? 1.06 : 1
  const r = radius * scale

  // Soft outer glow
  const glowRadius = r * (isSelected || isHovered ? 2.8 : 2.15)
  const glow = ctx.createRadialGradient(x, y, r * 0.25, x, y, glowRadius)
  glow.addColorStop(0, palette.glow)
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(x, y, glowRadius, 0, Math.PI * 2)
  ctx.fill()

  // Back half of planetary ring (optional)
  if (hasRing) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(ringAngle)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)'
    ctx.lineWidth = Math.max(1.2, r * 0.08)
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 1.68, r * 0.44, 0, Math.PI, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // 3D sphere radial gradient
  const grad = ctx.createRadialGradient(
    x - r * 0.32,
    y - r * 0.34,
    r * 0.08,
    x + r * 0.12,
    y + r * 0.15,
    r * 1.1
  )
  grad.addColorStop(0, palette.highlight)
  grad.addColorStop(0.55, palette.core)
  grad.addColorStop(1, palette.shadow)

  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()

  // Subtle rim highlight
  ctx.strokeStyle = isSelected
    ? 'rgba(255, 255, 255, 0.78)'
    : isHovered
      ? 'rgba(255, 255, 255, 0.45)'
      : 'rgba(255, 255, 255, 0.16)'
  ctx.lineWidth = isSelected ? 2 : 1
  ctx.beginPath()
  ctx.arc(x, y, r + (isSelected ? 3 : 0), 0, Math.PI * 2)
  ctx.stroke()

  // Front half of planetary ring
  if (hasRing) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(ringAngle)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)'
    ctx.lineWidth = Math.max(1.2, r * 0.08)
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 1.68, r * 0.44, 0, 0, Math.PI)
    ctx.stroke()
    ctx.restore()
  }

  // Minimal floating label
  if (label) {
    ctx.font = `${isSelected || isHovered ? '600' : '500'} 12.5px "Plus Jakarta Sans", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillStyle = isSelected || isHovered ? '#FFFFFF' : 'rgba(240, 244, 255, 0.84)'
    ctx.fillText(label, x, y + r + 10)

    if (subtitle) {
      ctx.font = '500 10.5px "Plus Jakarta Sans", sans-serif'
      ctx.fillStyle = 'rgba(203, 213, 245, 0.52)'
      ctx.fillText(subtitle, x, y + r + 26)
    }
  }

  ctx.restore()
}

export function drawSpringTether(ctx, x1, y1, x2, y2, color, highlight = false, sag = 0) {
  ctx.save()
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2
  const dx = x2 - x1
  const dy = y2 - y1
  const dist = Math.hypot(dx, dy) || 1
  // Subtle perpendicular bend proportional to stretch
  const nx = -dy / dist
  const ny = dx / dist
  const bend = sag || Math.min(28, dist * 0.09)

  const grad = ctx.createLinearGradient(x1, y1, x2, y2)
  grad.addColorStop(0, highlight ? 'rgba(255, 232, 165, 0.72)' : 'rgba(255, 232, 165, 0.25)')
  grad.addColorStop(1, highlight ? color.replace(/[\d.]+\)$/, '0.85)') : color)

  ctx.strokeStyle = grad
  ctx.lineWidth = highlight ? 2 : 1.15
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.quadraticCurveTo(mx + nx * bend, my + ny * bend, x2, y2)
  ctx.stroke()
  ctx.restore()
}
