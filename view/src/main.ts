import 'element-plus/dist/index.css'

import './styles/tokens.css'
import './styles/theme.css'
import './assets/main.css'
import './fx/fx.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'

const app = createApp(App)

app.use(createPinia())
app.use(router)
// 全站中文：Element Plus 内置文案（日期选择器、输入框数字校验、分页、空态）也必须是中文
app.use(ElementPlus, { locale: zhCn })
app.mount('#app')
