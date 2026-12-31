/**
 * fx/manager.ts — 全站唯一的 rAF 动画管理器。
 *
 * 设计要点（同屏只有一个 requestAnimationFrame 循环）：
 * - 所有持续动画（Canvas 粒子场、其它 tick 型特效）注册到同一个循环。
 * - visibilitychange 时整条循环暂停（document.hidden 时不调度 rAF），恢复时续跑。
 * - prefers-reduced-motion: reduce 时「整条循环不启动」并通知订阅者（特效层降级为静态）。
 * - 订阅者必须返回 unsubscribe；组件卸载时调用，保证没有悬挂的 rAF 回调。
 *
 * 该模块不依赖任何第三方库。
 */

type Tick = (dt: number, now: number) => void

export interface FxHandle {
  dispose(): void
}

/** 运行时能力探测：reduced-motion。SSR/测试环境无 matchMedia 时按 false 处理。 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** 响应式订阅 reduced-motion 的变化（用户中途切换系统设置也能生效）。返回取消订阅函数。 */
export function onReducedMotionChange(cb: (reduced: boolean) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {}
  const mql = window.matchMedia('(prefers-reduced-motion: reduce)')
  const handler = (e: MediaQueryListEvent) => cb(e.matches)
  mql.addEventListener('change', handler)
  return () => mql.removeEventListener('change', handler)
}

/**
 * 管理器单例。*不要* 直接 new，用 `fxManager`。
 */
class FxManager {
  private ticks = new Set<Tick>()
  private rafId: number | null = null
  private last = 0
  private running = false
  private reduced = false
  private listeners = new Set<(reduced: boolean) => void>()
  private visibilityBound = false

  constructor() {
    this.reduced = prefersReducedMotion()
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => this.onVisibility())
      this.visibilityBound = true
      onReducedMotionChange((v) => this.setReduced(v))
    }
  }

  get isReduced(): boolean {
    return this.reduced
  }

  /** 订阅 reduced-motion 变化（组件里也要能知道 → 降级渲染）。 */
  onReducedChange(cb: (reduced: boolean) => void): () => void {
    this.listeners.add(cb)
    return () => this.listeners.delete(cb)
  }

  private setReduced(v: boolean) {
    if (v === this.reduced) return
    this.reduced = v
    if (v) this.stopLoop()
    else if (this.ticks.size > 0 && !document.hidden) this.startLoop()
    this.listeners.forEach((l) => l(v))
  }

  /** 注册一个每帧 tick。返回句柄，dispose() 后不会再被调用。 */
  add(tick: Tick): FxHandle {
    let disposed = false
    const wrapped: Tick = (dt, now) => {
      if (disposed) return
      tick(dt, now)
    }
    this.ticks.add(wrapped)
    if (!this.reduced && !document.hidden) this.startLoop()
    return {
      dispose: () => {
        if (disposed) return
        disposed = true
        this.ticks.delete(wrapped)
        if (this.ticks.size === 0) this.stopLoop()
      },
    }
  }

  private onVisibility() {
    if (typeof document === 'undefined') return
    if (document.hidden) this.stopLoop()
    else if (this.ticks.size > 0 && !this.reduced) this.startLoop()
  }

  private startLoop() {
    if (this.running) return
    this.running = true
    this.last = performance.now()
    this.rafId = requestAnimationFrame(this.frame)
  }

  private stopLoop() {
    this.running = false
    if (this.rafId != null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
  }

  private frame = (now: number) => {
    if (!this.running) return
    const dt = Math.min(64, now - this.last) // 标签页切回时 dt 很大，截断防跳帧
    this.last = now
    for (const t of Array.from(this.ticks)) {
      try {
        t(dt, now)
      } catch {
        /* 单个订阅者异常不应打断整条循环 */
      }
    }
    // 暂停（document.hidden）时不再调度
    if (document.hidden || this.reduced || this.ticks.size === 0) {
      this.running = false
      this.rafId = null
      return
    }
    this.rafId = requestAnimationFrame(this.frame)
  }

  /** 给测试/自检用：当前注册的 tick 数。 */
  get tickCount(): number {
    return this.ticks.size
  }

  /** 测试辅助：是否正在循环。 */
  get isRunning(): boolean {
    return this.running
  }
}

export const fxManager = new FxManager()

export default fxManager
