<template>
  <div class="page">
    <div class="page-head">
      <h2 class="page-title">新增图书</h2>
      <p class="page-hint">填写图书信息并提交，ISBN 重复会被拒绝</p>
    </div>

    <el-card shadow="never" class="form-card fx-hover-lift">
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        @submit.prevent="submitForm"
      >
        <el-form-item label="书名" prop="name">
          <el-input v-model="form.name" placeholder="请输入书名" />
        </el-form-item>
        <el-form-item label="作者" prop="author">
          <el-input v-model="form.author" placeholder="请输入作者" />
        </el-form-item>
        <el-form-item label="出版社" prop="publish">
          <el-input v-model="form.publish" placeholder="请输入出版社" />
        </el-form-item>
        <el-form-item label="ISBN" prop="isbn">
          <el-input v-model="form.isbn" placeholder="请输入 ISBN" />
        </el-form-item>
        <el-form-item label="价格" prop="price">
          <el-input-number v-model="form.price" :min="0" :precision="2" style="width: 100%" />
        </el-form-item>
        <el-form-item label="在馆可借" prop="number">
          <el-input-number v-model="form.number" :min="0" :step="1" :precision="0" style="width: 100%" />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="submitting" native-type="submit">保存并新增</el-button>
          <el-button @click="resetForm">重置</el-button>
          <el-button @click="router.push('/admin/book')">返回图书管理</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ElCard,
  ElForm,
  ElFormItem,
  ElInput,
  ElInputNumber,
  ElButton,
  ElMessage,
} from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { checkIsbn, createBook } from '../../api/books'
import { extractErrorMessage } from '../../api/client'

const router = useRouter()
const formRef = ref<FormInstance>()
const submitting = ref(false)

const form = reactive({
  name: '',
  author: '',
  publish: '',
  isbn: '',
  price: 0,
  number: 0,
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入书名', trigger: 'blur' }],
  author: [{ required: true, message: '请输入作者', trigger: 'blur' }],
  publish: [{ required: true, message: '请输入出版社', trigger: 'blur' }],
  isbn: [
    { required: true, message: '请输入 ISBN', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (!value) return callback(new Error('请输入 ISBN'))
        checkIsbn(String(value))
          .then((exists) => {
            if (exists) callback(new Error('该 ISBN 已存在，请勿重复添加'))
            else callback()
          })
          .catch(() => callback()) // 校验接口失败不阻塞提交，由后端 409 兜底
      },
      trigger: 'blur',
    },
  ],
  price: [{ required: true, message: '请输入价格', trigger: 'blur' }],
  number: [{ required: true, message: '请输入在馆可借数', trigger: 'blur' }],
}

function resetForm() {
  form.name = ''
  form.author = ''
  form.publish = ''
  form.isbn = ''
  form.price = 0
  form.number = 0
  formRef.value?.clearValidate()
}

async function submitForm() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    await createBook({
      name: form.name,
      author: form.author,
      publish: form.publish,
      isbn: form.isbn,
      price: form.price,
      number: form.number,
    })
    ElMessage.success('新增图书成功')
    resetForm()
  } catch (err) {
    ElMessage.error(extractErrorMessage(err, '新增图书失败'))
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.page { width: 100%; max-width: 720px; margin: 0 auto; }
.page-head { margin-bottom: 12px; }
.page-title { margin: 0 0 4px; font-size: 20px; color: #1f3d7a; }
.page-hint { margin: 0; font-size: 13px; color: #8a94a6; }
.form-card { border-radius: 10px; }
</style>
