<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-head">
        <div class="auth-logo">🛠️</div>
        <h1 class="auth-title">{{ isRegister ? '管理员注册' : '管理员登录' }}</h1>
        <p class="auth-sub">图书管理系统 · 管理端</p>
      </div>

      <el-form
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
        >
          {{ isRegister ? '注 册' : '登 录' }}
        </el-button>
      </el-form>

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
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElForm, ElFormItem, ElInput, ElButton, ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { adminLogin, adminRegister, saveSession } from '../api/auth'
import { extractErrorMessage } from '../api/client'

const router = useRouter()
const formRef = ref<FormInstance>()
const loading = ref(false)
const isRegister = ref(false)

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
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
  background: linear-gradient(135deg, #2c3e50 0%, #4b6584 55%, #778ca3 100%);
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
.auth-title { margin: 8px 0 4px; font-size: 22px; color: #2c3e50; }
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
.toggle-link { color: #4b6584; cursor: pointer; }
.toggle-link:hover { text-decoration: underline; }
.reader-link { color: #8a94a6; text-decoration: none; }
.reader-link:hover { color: #2c3e50; }
</style>
