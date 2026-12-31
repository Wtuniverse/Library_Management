<template>
  <canvas
    ref="canvasRef"
    class="fx-particles"
    :class="{ 'is-static': staticMode }"
    aria-hidden="true"
  ></canvas>
</template>

<script setup lang="ts">
/**
 * fx/ParticleField.vue — 全屏星空/粒子 + 鼠标跟随连线（原生 Canvas API，无库）。
 *
 * - 所有动画 tick 注册到 fxManager（全站唯一 rAF 循环）。
 * - 粒子数按屏幕面积自适应；窄屏 / 触屏减量；极小容器直接关闭。
 * - prefers-reduced-motion → 只画一帧静态星空（不注册 tick）。
 * - 组件卸载 → dispose tick，无悬挂 rAF。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { fxManager } from './manager'

const props = withDefaults(defineProps<{ density?: number; maxParticles?: number }>(), {
  density: 1,
  maxParticles: 120,
})

const canvasRef = ref<HTMLCanvasElement | null>(null)
const staticMode = ref(false)

interface P {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  hue: number
  tw: number
}

let ctx: CanvasRenderingContext2D | null = null
let particles: P[] = []
let width = 0
let height = 0
let dpr = 1
let mouse = { x: -9999, y: -9999, active: false }
let disposeTick: { dispose(): void } | null = null
let unsubReduced: (() => void) | null = null
let rafForResize: number | null = null

function computeCount(): number {
  const area = width * height
  const byArea = Math.round((area / 16000) * props.density)
  const narrow = width < 640
  const cap = narrow ? Math.min(props.maxParticles, 40) : props.maxParticles
  return Math.max(narrow ? 12 : 28, Math.min(cap, byArea))
}

function resize() {
  const c = canvasRef.value
  if (!c) return
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  width = c.clientWidth || window.innerWidth
  height = c.clientHeight || window.innerHeight
  c.width = Math.round(width * dpr)
  c.height = Math.round(height * dpr)
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  seed()
}

function seed() {
  const n = computeCount()
  particles = Array.from({ length: n }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.32,
    vy: (Math.random() - 0.5) * 0.32,
    r: 1 + Math.random() * 1.8,
    hue: 190 + Math.random() * 60,
    tw: Math.random() * Math.PI * 2,
  }))
}

function draw(dt: number) {
  if (!ctx) return
  ctx.clearRect(0, 0, width, height)

  // 背景渐变（淡淡的深蓝夜空）
  const g = ctx.createRadialGradient(width * 0.5, height * 0.42, 0, width * 0.5, height * 0.42, Math.max(width, height) * 0.75)
  g.addColorStop(0, 'rgba(38, 72, 140, 0.55)')
  g.addColorStop(1, 'rgba(10, 20, 45, 0.92)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, width, height)

  const t = performance.now() / 1000

  for (const p of particles) {
    p.x += p.vx * (dt / 16.67)
    p.y += p.vy * (dt / 16.67)
    if (p.x < 0) p.x = width
    if (p.x > width) p.x = 0
    if (p.y < 0) p.y = height
    if (p.y > height) p.y = 0
    p.tw += 0.02
    const alpha = 0.55 + Math.sin(p.tw) * 0.35
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
    ctx.fillStyle = `hsla(${p.hue}, 90%, 74%, ${alpha.toFixed(2)})`
    ctx.fill()
  }

  // 粒子之间近距离连线
  const maxDist = width < 640 ? 90 : 130
  ctx.lineWidth = 0.7
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const a = particles[i]
      const b = particles[j]
      const dx = a.x - b.x
      const dy = a.y - b.y
      const d2 = dx * dx + dy * dy
      if (d2 < maxDist * maxDist) {
        const op = (1 - Math.sqrt(d2) / maxDist) * 0.32
        ctx.strokeStyle = `rgba(140, 200, 255, ${op.toFixed(3)})`
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
    }
  }

  // 鼠标跟随连线（鼠标半径内粒子 + 指向鼠标）
  if (mouse.active) {
    const mr = width < 640 ? 120 : 190
    for (const p of particles) {
      const dx = p.x - mouse.x
      const dy = p.y - mouse.y
      const d = Math.hypot(dx, dy)
      if (d < mr) {
        const op = (1 - d / mr) * 0.7
        ctx.strokeStyle = `rgba(160, 230, 255, ${op.toFixed(3)})`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(mouse.x, mouse.y)
        ctx.stroke()
        // 鼠标附近微光
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r * 1.5, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(190, 240, 255, ${(op * 0.5).toFixed(3)})`
        ctx.fill()
      }
    }
    ctx.beginPath()
    ctx.arc(mouse.x, mouse.y, 3, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(200, 245, 255, 0.85)'
    ctx.fill()
    // 时间性呼吸环
    const ringR = 12 + Math.sin(t * 3) * 5
    ctx.beginPath()
    ctx.arc(mouse.x, mouse.y, ringR, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(150, 220, 255, 0.35)'
    ctx.lineWidth = 1.2
    ctx.stroke()
  }
}

function drawStatic() {
  // reduced-motion：只画一帧静态星空，不跑 tick
  if (!ctx) return
  ctx.clearRect(0, 0, width, height)
  const g = ctx.createRadialGradient(width * 0.5, height * 0.42, 0, width * 0.5, height * 0.42, Math.max(width, height) * 0.75)
  g.addColorStop(0, 'rgba(38, 72, 140, 0.55)')
  g.addColorStop(1, 'rgba(10, 20, 45, 0.92)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, width, height)
  for (const p of particles) {
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
    ctx.fillStyle = `hsla(${p.hue}, 90%, 74%, 0.6)`
    ctx.fill()
  }
}

function onPointerMove(e: PointerEvent) {
  const c = canvasRef.value
  if (!c) return
  const rect = c.getBoundingClientRect()
  mouse.x = e.clientX - rect.left
  mouse.y = e.clientY - rect.top
  mouse.active = true
}
function onPointerLeave() {
  mouse.active = false
  mouse.x = -9999
  mouse.y = -9999
}

function startTicking() {
  if (disposeTick) return
  disposeTick = fxManager.add((dt) => draw(dt))
}

function stopTicking() {
  disposeTick?.dispose()
  disposeTick = null
}

function applyReduced(reduced: boolean) {
  staticMode.value = reduced
  if (reduced) {
    stopTicking()
    drawStatic()
  } else {
    startTicking()
  }
}

onMounted(() => {
  const c = canvasRef.value
  if (!c) return
  ctx = c.getContext('2d')
  resize()

  window.addEventListener('resize', onResize)
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerleave', onPointerLeave)

  staticMode.value = fxManager.isReduced
  if (staticMode.value) {
    drawStatic()
  } else {
    startTicking()
  }
  unsubReduced = fxManager.onReducedChange((r) => applyReduced(r))
})

function onResize() {
  if (rafForResize != null) cancelAnimationFrame(rafForResize)
  rafForResize = requestAnimationFrame(() => {
    rafForResize = null
    resize()
    if (staticMode.value) drawStatic()
  })
}

onBeforeUnmount(() => {
  stopTicking()
  unsubReduced?.()
  unsubReduced = null
  window.removeEventListener('resize', onResize)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerleave', onPointerLeave)
  if (rafForResize != null) cancelAnimationFrame(rafForResize)
  rafForResize = null
  ctx = null
  particles = []
})
</script>

<style scoped>
.fx-particles {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
  z-index: 0;
}
</style>
