<template>
  <el-container class="layout-container">
    <!-- 移动端顶部导航栏 -->
    <el-header v-if="isMobile" class="mobile-header">
      <div class="mobile-header-content">
        <el-button
          type="text"
          @click="toggleMobileMenu"
          class="mobile-menu-btn"
        >
          <el-icon size="20"><Menu /></el-icon>
        </el-button>
        <h3 class="mobile-title">{{ $route.meta.title || '仓库管理系统' }}</h3>
        <div class="mobile-alert-badge">
          <el-badge :value="alertStore.unreadCount" :hidden="alertStore.unreadCount === 0">
            <el-icon size="20"><Warning /></el-icon>
          </el-badge>
        </div>
      </div>
    </el-header>

    <!-- 侧边栏 -->
    <el-aside
      :width="isMobile ? '100%' : '200px'"
      :class="{
        'mobile-aside': isMobile,
        'mobile-aside-hidden': isMobile && !showMobileMenu
      }"
    >
      <div class="logo" v-if="!isMobile">
        <h2>仓库管理系统</h2>
      </div>

      <!-- 移动端遮罩层 -->
      <div
        v-if="isMobile && showMobileMenu"
        class="mobile-overlay"
        @click="toggleMobileMenu"
      ></div>

      <div class="menu-container" :class="{ 'mobile-menu': isMobile }">
        <div v-if="isMobile" class="mobile-menu-header">
          <h3>仓库管理系统</h3>
          <el-button
            type="text"
            @click="toggleMobileMenu"
            class="mobile-close-btn"
          >
            <el-icon><Close /></el-icon>
          </el-button>
        </div>

        <el-menu
          :default-active="$route.path"
          router
          background-color="#304156"
          text-color="#bfcbd9"
          active-text-color="#409EFF"
          :collapse="false"
          @select="handleMenuSelect"
        >
        <el-menu-item index="/dashboard">
          <el-icon><House /></el-icon>
          <span>仪表盘</span>
        </el-menu-item>
        <el-menu-item index="/items">
          <el-icon><Box /></el-icon>
          <span>物品管理</span>
        </el-menu-item>
        <el-menu-item index="/categories">
          <el-icon><Menu /></el-icon>
          <span>分类管理</span>
        </el-menu-item>
        <el-menu-item index="/transactions">
          <el-icon><Document /></el-icon>
          <span>出入库记录</span>
        </el-menu-item>
        <el-menu-item index="/alerts">
          <el-icon><Warning /></el-icon>
          <span>库存预警</span>
        </el-menu-item>
        <el-menu-item index="/logs">
          <el-icon><Document /></el-icon>
          <span>操作日志</span>
        </el-menu-item>
        <el-menu-item index="/export">
          <el-icon><Download /></el-icon>
          <span>数据导出</span>
        </el-menu-item>
        </el-menu>
      </div>
    </el-aside>

    <!-- 主内容区 -->
    <el-container>
      <el-header v-if="!isMobile" class="desktop-header">
        <div class="header-content">
          <h3>{{ $route.meta.title }}</h3>
          <div class="header-actions">
            <el-badge :value="alertStore.unresolvedCount" :hidden="alertStore.unresolvedCount === 0" class="alert-badge">
              <el-button
                type="text"
                @click="goToAlerts"
                :class="{ 'alert-button': alertStore.unresolvedCount > 0 }"
              >
                <el-icon size="20">
                  <Warning />
                </el-icon>
              </el-button>
            </el-badge>
          </div>
        </div>
      </el-header>
      <el-main :class="{ 'mobile-main': isMobile }">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { House, Box, Menu, Document, Warning, Download, Close } from '@element-plus/icons-vue'
import { useAlertStore } from '../stores/index.js'

const router = useRouter()
const alertStore = useAlertStore()

// 响应式状态
const isMobile = ref(false)
const showMobileMenu = ref(false)

// 检查是否为移动端
const checkMobile = () => {
  isMobile.value = window.innerWidth <= 768
  if (!isMobile.value) {
    showMobileMenu.value = false
  }
}

// 切换移动端菜单
const toggleMobileMenu = () => {
  showMobileMenu.value = !showMobileMenu.value
}

// 处理菜单选择（移动端自动关闭菜单）
const handleMenuSelect = () => {
  if (isMobile.value) {
    showMobileMenu.value = false
  }
}

// 跳转到预警页面
const goToAlerts = () => {
  router.push('/alerts')
}

// 定期刷新预警数据
onMounted(() => {
  // 初始检查屏幕尺寸
  checkMobile()

  // 监听窗口大小变化
  window.addEventListener('resize', checkMobile)

  // 初始加载预警数据
  alertStore.fetchUnresolvedAlerts()

  // 每30秒刷新一次预警数据
  setInterval(() => {
    alertStore.fetchUnresolvedAlerts()
  }, 30000)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})
</script>

<style scoped>
.layout-container {
  height: 100vh;
  overflow: hidden;
}

/* 桌面端样式 */
.logo {
  padding: 15px 20px;
  text-align: center;
  background-color: #263445;
  color: white;
}

.logo h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 500;
}

.el-aside {
  background-color: #304156;
  transition: all 0.3s ease;
  overflow-y: auto;
  height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 菜单项样式优化 */
.el-menu {
  border-right: none;
}

.el-menu-item {
  height: 48px !important;
  line-height: 48px !important;
  padding: 0 20px !important;
  margin: 2px 0;
}

.el-menu-item .el-icon {
  margin-right: 8px;
  font-size: 16px;
}

.el-menu-item span {
  font-size: 14px;
}

.desktop-header {
  background-color: #fff;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.header-content h3 {
  margin: 0;
  color: #303133;
}

/* 移动端样式 */
.mobile-header {
  background-color: #409EFF;
  color: white;
  height: 60px !important;
  padding: 0 16px;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1001;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.mobile-header-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
}

.mobile-menu-btn {
  color: white !important;
  padding: 8px;
}

.mobile-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  flex: 1;
  text-align: center;
}

.mobile-alert-badge {
  color: white;
}

.mobile-aside {
  position: fixed;
  top: 0;
  left: 0;
  height: 100vh;
  z-index: 1002;
  transform: translateX(0);
  transition: transform 0.3s ease;
}

.mobile-aside-hidden {
  transform: translateX(-100%);
}

.mobile-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 999;
}

.menu-container {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.menu-container .el-menu {
  flex: 1;
  overflow-y: auto;
}

.mobile-menu {
  width: 280px;
  background-color: #304156;
}

.mobile-menu-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 15px 20px;
  background-color: #263445;
  color: white;
  border-bottom: 1px solid #404854;
  min-height: 60px;
  box-sizing: border-box;
}

.mobile-menu-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
}

.mobile-close-btn {
  color: white !important;
  padding: 8px;
}

.mobile-main {
  padding-top: 60px;
  padding-left: 0 !important;
  padding-right: 0 !important;
}

.header-actions {
  display: flex;
  align-items: center;
}

.alert-badge {
  margin-right: 20px;
}

.alert-button {
  color: #f56c6c !important;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
  }
}

.el-main {
  background-color: #f0f2f5;
  padding: 20px;
}

/* 响应式断点 */
@media (max-width: 768px) {
  .el-main {
    padding: 16px;
  }

  .layout-container {
    flex-direction: column;
  }

  .header-actions {
    display: none;
  }

  .mobile-menu .el-menu-item {
    height: 44px !important;
    line-height: 44px !important;
    padding: 0 16px !important;
    margin: 1px 0;
  }

  .mobile-menu .el-menu-item .el-icon {
    margin-right: 6px;
    font-size: 15px;
  }

  .mobile-menu .el-menu-item span {
    font-size: 13px;
  }
}

@media (max-width: 480px) {
  .el-main {
    padding: 12px;
  }

  .mobile-title {
    font-size: 16px;
  }

  .mobile-menu {
    width: 100vw;
  }
}
</style>