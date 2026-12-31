/**
 * fx/useTilt.ts — 3D tilt：鼠标在元素上移动时随动倾斜 + 光泽扫过（CSS 变量驱动）。
 *
 * 实现用 pointermove 直接写 CSS custom properties（--tilt-x / --tilt-y / --glare-x / --glare-y），
 * 由元素样式消费：transform: perspective(...) rotateX(...) rotateY(...)。
 * reduced-motion 时完全不绑定监听（返回 no-op）。
 */
import { onBeforeUnmount, onMounted, type Ref } from 'vue'
import { fxManager } from './manager'

export interface TiltOptions {
  /** 最大倾斜角度（deg） */
  max?: number
  /** 是否允许在触摸设备上绑定（默认否） */
  touch?: boolean
}

export function useTilt(el: Ref<HTMLElement | null>, opts: TiltOptions = {}) {
  const max = opts.max ?? 8
  let active = false

  function onMove(e: PointerEvent) {
    const node = el.value
    if (!node) return
    if (e.pointerType === 'touch' && !opts.touch) return
    const r = node.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width // 0..1
    const py = (e.clientY - r.top) / r.height
    const rx = (0.5 - py) * max * 2
    const ry = (px - 0.5) * max * 2
    node.style.setProperty('--tilt-x', `${rx.toFixed(2)}deg`)
    node.style.setProperty('--tilt-y', `${ry.toFixed(2)}deg`)
    node.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`)
    node.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`)
    node.style.setProperty('--glare-o', '0.35')
    node.classList.add('is-tilting')
  }

  function onLeave() {
    const node = el.value
    if (!node) return
    node.style.setProperty('--tilt-x', '0deg')
    node.style.setProperty('--tilt-y', '0deg')
    node.style.setProperty('--glare-o', '0')
    node.classList.remove('is-tilting')
  }

  onMounted(() => {
    if (fxManager.isReduced) return
    const node = el.value
    if (!node) return
    active = true
    node.addEventListener('pointermove', onMove, { passive: true })
    node.addEventListener('pointerleave', onLeave)
  })

  onBeforeUnmount(() => {
    const node = el.value
    if (!node || !active) return
    node.removeEventListener('pointermove', onMove)
    node.removeEventListener('pointerleave', onLeave)
  })
}

export default useTilt
