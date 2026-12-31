<template>
  <div class="page">
    <div class="page-head">
      <h2 class="page-title">欢迎使用图书管理系统 · 管理端</h2>
      <p class="page-hint">管理端 · 功能导航与使用说明</p>
    </div>

    <el-row :gutter="16" class="intro-grid fx-stagger">
      <el-col :xs="24" :sm="12" :md="8" v-for="(card, i) in cards" :key="card.title" :style="{ '--i': i }">
        <el-card shadow="hover" class="intro-card fx-hover-lift">
          <div class="card-icon fx-float">{{ card.icon }}</div>
          <h3 class="card-title">{{ card.title }}</h3>
          <p class="card-text">{{ card.text }}</p>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="rules-card">
      <template #header><span class="rules-title">管理端功能说明</span></template>
      <ul class="rules-list">
        <li><strong>图书管理</strong>：搜索图书，编辑书名 / 作者 / 出版社 / 价格 / 在馆可借数，删除图书（有在借记录时会被拒绝）。</li>
        <li><strong>新增图书</strong>：表单校验必填项，ISBN 重复会提示。</li>
        <li><strong>借阅管理</strong>：查看全部借阅记录，按「在借 / 已归还 / 逾期」筛选，可归还或删除记录。</li>
        <li><strong>修改密码</strong>：修改当前管理员账号的密码。</li>
      </ul>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ElRow, ElCol, ElCard } from 'element-plus'

const cards = [
  { icon: '📚', title: '图书管理', text: '搜索、编辑、删除馆藏图书；可新增图书。' },
  { icon: '📋', title: '借阅管理', text: '查看全部借阅记录，按状态筛选，可归还或删除。' },
  { icon: '🔑', title: '修改密码', text: '修改当前管理员账号的登录密码。' },
]
</script>

<style scoped>
.page { width: 100%; }
.page-head { margin-bottom: 16px; }
.page-title { margin: 0 0 4px; font-size: 20px; color: #1f3d7a; }
.page-hint { margin: 0; font-size: 13px; color: #8a94a6; }
.intro-grid { margin-bottom: 8px; }
.intro-card { border-radius: 10px; text-align: center; margin-bottom: 16px; }
.card-icon { font-size: 32px; }
.card-title { margin: 8px 0 6px; font-size: 16px; color: #1f3d7a; }
.card-text { margin: 0; font-size: 13px; color: #606266; line-height: 1.6; }
.rules-card { border-radius: 10px; }
.rules-title { font-weight: 600; color: #1f3d7a; }
.rules-list { margin: 0; padding-left: 20px; font-size: 14px; line-height: 2; color: #606266; }
</style>
