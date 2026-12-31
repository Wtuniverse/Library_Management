<!-- @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2 -->
<template>
  <div class="auth-page">
    <!-- 全屏星空粒子 + 鼠标连线（原生 Canvas，琥珀色调） -->
    <ParticleField class="auth-fx-bg" :density="0.9" />

    <div class="auth-glow" aria-hidden="true"></div>

    <div ref="cardRef" class="auth-card" :class="{ 'fx-reduced': reduced }">
      <div class="card-glare" aria-hidden="true"></div>

      <div class="auth-head">
        <div class="auth-logo fx-float" aria-hidden="true">🛠️</div>
        <h1 class="auth-title">
          <span class="typewriter">{{ typedTitle }}</span><span class="caret" aria-hidden="true">|</span>
        </h1>
        <p class="auth-sub">图书管理系统 · 管理端</p>
      </div>

      <Transition name="form-swap" mode="out-in">
        <el-form
          :key="isRegister ? 'register' : 'login'"
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          class="auth-form"
          @submit.prevent="handleSubmit"
        >
          <el-form-item label="管理员用户名" prop="username">
            <el-input
              v-model="form.username"
              placeholder="请输入管理员用户名"
              size="large"
              clearable
              autocomplete="username"
            />
          </el-form-item>

          <el-form-item v-if="isRegister" label="安全码" prop="securityCode">
            <el-input
              v-model="form.securityCode"
              placeholder="请输入管理员安全码"
              size="large"
              show-password
            />
          </el-form-item>

          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="请输入密码"
              size="large"
              show-password
              autocomplete="current-password"
            />
          </el-form-item>

          <el-button
            type="primary"
            size="large"
            class="submit-btn"
            :loading="loading"
            native-type="submit"
            @pointerdown="onRipple"
          >
            {{ isRegister ? '注 册' : '登 录' }}
          </el-button>
        </el-form>
      </Transition>

      <div class="auth-footer">
        <span class="toggle-link" @click="toggleForm">
          {{ isRegister ? '已有管理员账号？去登录' : '新管理员？去注册' }}
        </span>
        <RouterLink to="/" class="reader-link">读者登录 →</RouterLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElForm, ElFormItem, ElInput, ElButton, ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { adminLogin, adminRegister, saveSession } from '../api/auth'
import { extractErrorMessage } from '../api/client'
import ParticleField from '../fx/ParticleField.vue'
import useTilt from '../fx/useTilt'
import useReducedMotion from '../fx/useReducedMotion'

const router = useRouter()
const formRef = ref<FormInstance>()
const loading = ref(false)
const isRegister = ref(false)

const cardRef = ref<HTMLElement | null>(null)
const reduced = useReducedMotion()
useTilt(cardRef, { max: 9 })

const form = reactive({
  username: '',
  password: '',
  securityCode: '',
})

const rules: FormRules = {
  username: [
    { required: true, message: '请输入管理员用户名', trigger: 'blur' },
    { min: 2, max: 32, message: '用户名长度 2–32 个字符', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' },
  ],
  securityCode: [{ required: true, message: '请输入安全码', trigger: 'blur' }],
}

/* ---------------- 标题打字机 ---------------- */
const typedTitle = ref('')
let typeTimer: number | null = null
function typeTitle(text: string) {
  if (typeTimer) window.clearInterval(typeTimer)
  if (reduced.value) {
    typedTitle.value = text
    return
  }
  let i = 0
  typedTitle.value = ''
  typeTimer = window.setInterval(() => {
    i += 1
    typedTitle.value = text.slice(0, i)
    if (i >= text.length) {
      window.clearInterval(typeTimer!)
      typeTimer = null
    }
  }, 70)
}
watch(isRegister, (v) => typeTitle(v ? '管理员注册' : '管理员登录'), { immediate: true })

/* ---------------- 按钮波纹 ---------------- */
function onRipple(e: PointerEvent) {
  if (reduced.value) return
  const el = e.currentTarget as HTMLElement
  const rect = el.getBoundingClientRect()
  const span = document.createElement('span')
  span.className = 'fx-ripple'
  const size = Math.max(rect.width, rect.height)
  span.style.width = span.style.height = `${size}px`
  span.style.left = `${e.clientX - rect.left - size / 2}px`
  span.style.top = `${e.clientY - rect.top - size / 2}px`
  el.appendChild(span)
  window.setTimeout(() => span.remove(), 650)
}

async function toggleForm() {
  isRegister.value = !isRegister.value
  form.securityCode = ''
  await formRef.value?.clearValidate()
}

async function handleSubmit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    if (isRegister.value) {
      await adminRegister(form.username, form.password, form.securityCode)
      ElMessage.success('管理员注册成功，请登录')
      isRegister.value = false
      form.password = ''
      form.securityCode = ''
      await formRef.value?.clearValidate()
    } else {
      const res = await adminLogin(form.username, form.password)
      saveSession(res.token, res.user.role)
      localStorage.setItem('username', res.user.username)
      ElMessage.success('登录成功')
      router.push('/admin/introduce')
    }
  } catch (err) {
    ElMessage.error(extractErrorMessage(err, isRegister.value ? '注册失败' : '登录失败'))
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
  overflow: hidden;
  background: #10161f;
}
.auth-fx-bg { position: absolute; inset: 0; filter: hue-rotate(300deg) saturate(0.85); }

.auth-glow {
  position: absolute;
  width: 640px;
  height: 640px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 190, 90, 0.26) 0%, rgba(255, 190, 90, 0) 68%);
  filter: blur(4px);
  animation: auth-glow-pulse 6s ease-in-out infinite;
  pointer-events: none;
}
@keyframes auth-glow-pulse {
  0%, 100% { transform: scale(1); opacity: 0.75; }
  50% { transform: scale(1.12); opacity: 1; }
}

.auth-card {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 400px;
  background: rgba(255, 255, 255, 0.94);
  border-radius: var(--lib-r-lg);
  padding: 40px 32px 28px;
  box-shadow:
    0 18px 60px rgba(0, 0, 0, 0.45),
    0 0 0 1px rgba(255, 200, 120, 0.28) inset;
  box-sizing: border-box;
  overflow: hidden;
  transform: perspective(900px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg));
  transition: transform 0.18s ease-out, box-shadow 0.3s ease;
  will-change: transform;
}
.auth-card.is-tilting {
  box-shadow:
    0 26px 80px rgba(0, 0, 0, 0.55),
    0 0 30px rgba(255, 190, 90, 0.4);
}
.auth-card.fx-reduced { transform: none; }

.card-glare {
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  background: radial-gradient(
    260px circle at var(--glare-x, 50%) var(--glare-y, 50%),
    rgba(255, 255, 255, 0.65),
    rgba(255, 255, 255, 0) 62%
  );
  opacity: var(--glare-o, 0);
  transition: opacity 0.25s ease;
}

.auth-head { text-align: center; margin-bottom: 18px; position: relative; z-index: 1; }
.auth-logo { font-size: 34px; line-height: 1; }
.auth-title { margin: 8px 0 4px; font-size: var(--lib-font-display); font-weight: var(--lib-w-heavy); letter-spacing: 0.5px; color: var(--lib-text-1); min-height: 36px; }
.typewriter { display: inline-block; }
.caret { display: inline-block; margin-left: 2px; color: #b8860b; animation: caret-blink 1s step-end infinite; }
@keyframes caret-blink { 50% { opacity: 0; } }
.auth-sub { margin: 0; font-size: var(--lib-font-sub); color: var(--lib-text-3); }
.auth-form { position: relative; z-index: 1; }

.submit-btn {
  position: relative;
  width: 100%;
  margin-top: 4px;
  overflow: hidden;
  background: linear-gradient(120deg, #b8860b, #e0b24a, #b8860b);
  background-size: 200% 100%;
  animation: btn-sheen 3.4s linear infinite;
  border-color: transparent;
}
.submit-btn:hover { box-shadow: 0 0 22px rgba(255, 190, 90, 0.65); }
@keyframes btn-sheen {
  0% { background-position: 0% 50%; }
  100% { background-position: 200% 50%; }
}

.auth-footer {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: var(--lib-sp-4);
  font-size: var(--lib-font-sub);
}
.toggle-link { color: var(--lib-primary); cursor: pointer; }
.toggle-link:hover { text-decoration: underline; }
.reader-link {
  color: var(--lib-text-3);
  font-size: var(--lib-font-sub);
  text-decoration: none;
  padding: 2px 6px;
  border-radius: var(--lib-r-sm);
  transition: color var(--lib-dur-fast) ease, background var(--lib-dur-fast) ease;
}
.reader-link:hover { color: var(--lib-primary); }
.reader-link:focus-visible { outline: var(--lib-ring); }

.form-swap-enter-active, .form-swap-leave-active { transition: opacity 0.22s ease, transform 0.22s ease; }
.form-swap-enter-from { opacity: 0; transform: translateX(24px); }
.form-swap-leave-to { opacity: 0; transform: translateX(-24px); }

@media (prefers-reduced-motion: reduce) {
  .auth-glow { animation: none; }
  .auth-card { transform: none; transition: none; }
  .auth-title .caret { animation: none; }
  .submit-btn { animation: none; }
  .form-swap-enter-active, .form-swap-leave-active { transition: none; }
}

@media (max-width: 480px) {
  .auth-glow { width: 380px; height: 380px; }
  .auth-card { padding: 24px 20px 20px; }
}
</style>
