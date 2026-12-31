<template>
  <div class="page">
    <div class="page-head">
      <div class="page-head-main">
        <h2 class="page-title">欢迎使用图书管理系统 · 管理端</h2>
        <p class="page-hint">管理端 · 功能导航与使用说明</p>
      </div>
    </div>

    <el-row :gutter="20" class="intro-grid fx-stagger">
      <el-col :xs="24" :sm="12" :md="8" v-for="(card, i) in cards" :key="card.title" :style="{ '--i': i }">
        <el-card shadow="hover" class="intro-card fx-hover-lift">
          <div class="card-icon"><span class="fx-float">{{ card.icon }}</span></div>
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
.intro-grid { margin-bottom: var(--lib-sp-5); }
.intro-card { border-radius: var(--lib-r-md); text-align: center; margin-bottom: var(--lib-sp-4); }
.card-icon {
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
  font-size: 28px;
  margin: 0 auto var(--lib-sp-2);
  border-radius: 16px;
  background: var(--lib-primary-weak);
}
.card-title { margin: var(--lib-sp-2) 0 var(--lib-sp-1); }
.card-text { margin: 0; }
.rules-card { border-radius: var(--lib-r-md); }
.rules-title {
  position: relative;
  padding-left: var(--lib-sp-3);
  display: inline-block;
  font-weight: var(--lib-w-bold);
  color: var(--lib-text-1);
  font-size: var(--lib-font-h3);
}
.rules-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 16px;
  border-radius: 2px;
  background: var(--lib-primary-grad);
}
.rules-list { margin: 0; padding-left: 20px; font-size: 14px; line-height: 2; color: var(--lib-text-2); }
</style>
