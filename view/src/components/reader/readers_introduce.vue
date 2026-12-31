<template>
  <div class="page">
    <div class="page-head">
      <div class="page-head-main">
        <h2 class="page-title">欢迎使用图书管理系统</h2>
        <p class="page-hint">读者端 · 借阅规则与使用说明</p>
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
      <template #header><span class="rules-title">借阅规则</span></template>
      <ul class="rules-list">
        <li>每位读者可在「图书借阅」中搜索书名、作者或 ISBN，并借阅在馆可借的图书。</li>
        <li>借阅时需选择应还日期，默认借期 14 天，应还日期不能早于今天。</li>
        <li>在「我的借阅」中可查看借阅状态：<span class="lib-tag lib-tag--borrowed">在借</span>
          <span class="lib-tag lib-tag--returned">已归还</span>
          <span class="lib-tag lib-tag--overdue">逾期</span>（逾期会显示逾期天数）。</li>
        <li>在借的图书可以「归还」或「续借」；续借会把应还日期延长 14 天，最多续借 2 次。</li>
        <li>图书库存为 0 时显示「无库存」，该图书暂时无法借阅。</li>
        <li>请按时归还，避免产生逾期记录。</li>
      </ul>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ElRow, ElCol, ElCard } from 'element-plus'

const cards = [
  { icon: '🔍', title: '图书借阅', text: '按书名、作者或 ISBN 搜索馆藏图书，查看在馆可借数量并借阅。' },
  { icon: '📋', title: '我的借阅', text: '查看我的全部借阅记录与状态，在借图书可归还或续借。' },
  { icon: '👤', title: '个人信息', text: '查看当前登录账号的信息，并可修改登录密码。' },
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
.rules-title { display: inline-block; }
.rules-list { margin: 0; padding-left: 20px; font-size: 14px; line-height: 2; color: var(--lib-text-2); }
.rules-list .lib-tag { margin: 0 2px; }
</style>
