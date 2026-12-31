/**
 * fx/useReducedMotion.ts — 组件里订阅 reduced-motion 状态（响应式）。
 * 初始值来自 fxManager（同一次 matchMedia 查询的结果），随后跟随变化。
 */
import { onBeforeUnmount, ref } from 'vue'
import type { Ref } from 'vue'
import { fxManager } from './manager'

export function useReducedMotion(): Ref<boolean> {
  const reduced = ref(fxManager.isReduced)
  const unsub = fxManager.onReducedChange((v) => {
    reduced.value = v
  })
  onBeforeUnmount(unsub)
  return reduced
}

export default useReducedMotion
