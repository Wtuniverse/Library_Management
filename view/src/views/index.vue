<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-head">
        <div class="auth-logo">📚</div>
        <h1 class="auth-title">{{ isRegister ? '读者注册' : '读者登录' }}</h1>
        <p class="auth-sub">图书管理系统 · 读者端</p>
      </div>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        class="auth-form"
        @submit.prevent="handleSubmit"
      >
        <el-form-item label="用户名" prop="username">
          <el-input
            v-model="form.username"
            placeholder="请输入用户名"
            size="large"
            clearable
            autocomplete="username"
          />
        </el-form-item>

        <el-form-item v-if="isRegister" label="邮箱" prop="email">
          <el-input
            v-model="form.email"
            placeholder="请输入邮箱"
            size="large"
            clearable
            autocomplete="email"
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

        <el-form-item v-if="isRegister" label="确认密码" prop="confirmPassword">
          <el-input
            v-model="form.confirmPassword"
            type="password"
            placeholder="请再次输入密码"
            size="large"
            show-password
          />
        </el-form-item>

        <el-button
          type="primary"
          size="large"
          class="submit-btn"
          :loading="loading"
          native-type="submit"
        >
          {{ isRegister ? '注 册' : '登 录' }}
        </el-button>
      </el-form>

      <div class="auth-footer">
        <span class="toggle-link" @click="toggleForm">
          {{ isRegister ? '已有账号？去登录' : '还没有账号？立即注册' }}
        </span>
        <RouterLink to="/admin_login" class="admin-link">管理员登录 →</RouterLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElForm, ElFormItem, ElInput, ElButton, ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { login, register, saveSession } from '../api/auth'
import { extractErrorMessage } from '../api/client'

const router = useRouter()
const formRef = ref<FormInstance>()
const loading = ref(false)
const isRegister = ref(false)

const form = reactive({
  username: '',
  password: '',
  email: '',
  confirmPassword: '',
})

const rules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 2, max: 32, message: '用户名长度 2–32 个字符', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' },
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: ['blur', 'change'] },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (value !== form.password) callback(new Error('两次输入的密码不一致'))
        else callback()
      },
      trigger: 'blur',
    },
  ],
}

async function toggleForm() {
  isRegister.value = !isRegister.value
  form.confirmPassword = ''
  form.email = ''
  await formRef.value?.clearValidate()
}

async function handleSubmit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    if (isRegister.value) {
      await register({ username: form.username, password: form.password, email: form.email })
      ElMessage.success('注册成功，请使用新账号登录')
      isRegister.value = false
      form.password = ''
      form.confirmPassword = ''
      form.email = ''
      await formRef.value?.clearValidate()
    } else {
      const res = await login(form.username, form.password)
      saveSession(res.token, res.user.role)
      localStorage.setItem('username', res.user.username)
      ElMessage.success('登录成功')
      router.push('/reader/introduce')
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
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
  background: linear-gradient(135deg, #1f3d7a 0%, #3b6fb6 55%, #6fa8dc 100%);
}
.auth-card {
  width: 100%;
  max-width: 400px;
  background: #fff;
  border-radius: 14px;
  padding: 32px 28px 22px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.22);
  box-sizing: border-box;
}
.auth-head { text-align: center; margin-bottom: 18px; }
.auth-logo { font-size: 34px; line-height: 1; }
.auth-title { margin: 8px 0 4px; font-size: 22px; color: #1f3d7a; }
.auth-sub { margin: 0; font-size: 13px; color: #8a94a6; }
.auth-form :deep(.el-form-item) { margin-bottom: 16px; }
.submit-btn { width: 100%; margin-top: 4px; }
.auth-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16px;
  font-size: 13px;
}
.toggle-link { color: #3b6fb6; cursor: pointer; }
.toggle-link:hover { text-decoration: underline; }
.admin-link { color: #8a94a6; text-decoration: none; }
.admin-link:hover { color: #1f3d7a; }
</style>
