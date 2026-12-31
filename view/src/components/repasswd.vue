<template>
  <div class="page">
    <div class="page-head page-head--sub">
      <el-button class="lib-back" text @click="goBack">← 返回工作台</el-button>
      <h2 class="page-title">修改密码</h2>
      <p class="page-hint">修改当前登录账号的密码</p>
    </div>

    <el-card shadow="never" class="pwd-card fx-hover-lift">
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        @submit.prevent="handleSubmit"
      >
        <el-form-item label="原密码" prop="oldPassword">
          <el-input
            v-model="form.oldPassword"
            type="password"
            show-password
            placeholder="请输入原密码"
          />
        </el-form-item>

        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="form.newPassword"
            type="password"
            show-password
            placeholder="请输入新密码（至少 6 位）"
          />
          <div class="pwd-strength">建议：至少 6 位，包含字母与数字</div>
        </el-form-item>

        <el-form-item label="确认新密码" prop="confirmPassword">
          <el-input
            v-model="form.confirmPassword"
            type="password"
            show-password
            placeholder="请再次输入新密码"
          />
        </el-form-item>

        <el-alert
          v-if="formError"
          type="error"
          :closable="false"
          show-icon
          :title="formError"
          class="form-error"
        />

        <el-form-item>
          <el-button type="primary" :loading="submitting" native-type="submit">确认修改</el-button>
          <el-button class="lib-btn-ghost" @click="resetForm">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElCard, ElForm, ElFormItem, ElInput, ElButton, ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { changePassword } from '../api/auth'
import { extractErrorMessage } from '../api/client'

const router = useRouter()
const route = useRoute()
const formRef = ref<FormInstance>()
const submitting = ref(false)
const formError = ref('')

function goBack() {
  if (window.history.state?.back) router.back()
  else router.push(route.path.startsWith('/admin') ? '/admin/introduce' : '/reader/introduce')
}

const form = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const rules: FormRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '新密码至少 6 位', trigger: 'blur' },
    {
      validator: (_r, value, cb) => {
        if (value && value === form.oldPassword) cb(new Error('新密码不能与原密码相同'))
        else cb()
      },
      trigger: 'blur',
    },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (_r, value, cb) => {
        if (value !== form.newPassword) cb(new Error('两次输入的新密码不一致'))
        else cb()
      },
      trigger: 'blur',
    },
  ],
}

function resetForm() {
  form.oldPassword = ''
  form.newPassword = ''
  form.confirmPassword = ''
  formRef.value?.clearValidate()
}

async function handleSubmit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  formError.value = ''
  try {
    await changePassword({ oldPassword: form.oldPassword, newPassword: form.newPassword })
    ElMessage.success('密码修改成功')
    resetForm()
  } catch (err) {
    formError.value = extractErrorMessage(err, '密码修改失败')
    ElMessage.error(formError.value)
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.page { width: 100%; max-width: 720px; margin: 0 auto; }
.pwd-card { border-radius: var(--lib-r-md); }
.pwd-strength { font-size: var(--lib-font-caption); color: var(--lib-text-3); margin-top: var(--lib-sp-1); }
.form-error { margin-bottom: var(--lib-sp-3); }
</style>
