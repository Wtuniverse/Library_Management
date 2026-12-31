/**
 * fx/useCountUp.ts — 数字滚动（价格/库存）：值变化时从旧值缓动到新值。
 *
 * - 由 fxManager 的单一 rAF 循环驱动（不自行 requestAnimationFrame）。
 * - reduced-motion → 直接显示终值。
 * - 组件卸载时 dispose，无悬挂回调。
 */
import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { fxManager } from './manager'

export function useCountUp(source: Ref<number>, duration = 420) {
  const display = ref(source.value)
  let handle: { dispose(): void } | null = null
  let from = source.value
  let to = source.value
  let elapsed = 0
  let rafStarted = false

  const opts = (t: number) => 1 - Math.pow(1 - t, 3) // easeOutCubic

  const stop = () => {
    handle?.dispose()
    handle = null
    rafStarted = false
  }

  const animate = (target: number) => {
    if (fxManager.isReduced) {
      display.value = target
      from = to = target
      return
    }
    from = display.value
    to = target
    elapsed = 0
    if (rafStarted) return
    rafStarted = true
    handle = fxManager.add((dt) => {
      elapsed += dt
      const t = Math.min(1, elapsed / duration)
      display.value = from + (to - from) * opts(t)
      if (t >= 1) {
        display.value = to
        stop()
      }
    })
  }

  watch(source, (v) => animate(Number(v) || 0), { immediate: true })

  onBeforeUnmount(stop)

  return display
}

export default useCountUp
