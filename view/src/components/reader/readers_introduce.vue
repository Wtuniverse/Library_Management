<template>
  <div class="page">
    <div class="page-head">
      <h2 class="page-title">欢迎使用图书管理系统</h2>
      <p class="page-hint">读者端 · 借阅规则与使用说明</p>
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
      <template #header><span class="rules-title">借阅规则</span></template>
      <ul class="rules-list">
        <li>每位读者可在「图书借阅」中搜索书名、作者或 ISBN，并借阅在馆可借的图书。</li>
        <li>借阅时需选择应还日期，默认借期 14 天，应还日期不能早于今天。</li>
        <li>在「我的借阅」中可查看借阅状态：<el-tag size="small" type="success">在借</el-tag>、
          <el-tag size="small" type="info">已归还</el-tag>、
          <el-tag size="small" type="danger">逾期</el-tag>（逾期会显示逾期天数）。</li>
        <li>在借的图书可以「归还」或「续借」；续借会把应还日期延长 14 天，最多续借 2 次。</li>
        <li>图书库存为 0 时显示「无库存」，该图书暂时无法借阅。</li>
        <li>请按时归还，避免产生逾期记录。</li>
      </ul>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ElRow, ElCol, ElCard, ElTag } from 'element-plus'

const cards = [
  { icon: '🔍', title: '图书借阅', text: '按书名、作者或 ISBN 搜索馆藏图书，查看在馆可借数量并借阅。' },
  { icon: '📋', title: '我的借阅', text: '查看我的全部借阅记录与状态，在借图书可归还或续借。' },
  { icon: '👤', title: '个人信息', text: '查看当前登录账号的信息，并可修改登录密码。' },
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
