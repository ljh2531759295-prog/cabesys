import { defineStore } from 'pinia'
import { ElMessage } from 'element-plus'
import {
  getAllAlerts,
  getUnresolvedAlerts,
  getLowStockItems,
  createAlert,
  resolveAlert,
  resolveBatchAlerts
} from '../api/alertApi.js'
import { notificationManager } from '../utils/notification.js'

export const useAlertStore = defineStore('alert', {
  state: () => ({
    alerts: [],
    unresolvedAlerts: [],
    lowStockItems: [],
    loading: false,
    alertCount: 0
  }),

  getters: {
    // 获取未解决预警数量
    unresolvedCount: (state) => state.unresolvedAlerts.length,
    
    // 获取缺货物品数量
    outOfStockCount: (state) => 
      state.lowStockItems.filter(item => item.stock_status === 'OUT_OF_STOCK').length,
    
    // 获取低库存物品数量
    lowStockCount: (state) => 
      state.lowStockItems.filter(item => item.stock_status === 'LOW_STOCK').length
  },

  actions: {
    // 获取所有预警记录
    async fetchAlerts() {
      this.loading = true
      try {
        const res = await getAllAlerts()
        this.alerts = res.data
      } catch (error) {
        ElMessage.error('获取预警记录失败')
      } finally {
        this.loading = false
      }
    },

    // 获取未解决的预警记录
    async fetchUnresolvedAlerts() {
      try {
        const res = await getUnresolvedAlerts()
        const previousCount = this.alertCount
        this.unresolvedAlerts = res.data
        this.alertCount = res.data.length

        // 如果有新的预警，发送通知
        if (res.data.length > 0 && res.data.length > previousCount) {
          console.log(`发现 ${res.data.length} 个未解决的库存预警`)

          // 发送浏览器通知
          notificationManager.sendStockAlert(res.data.length, () => {
            // 点击通知时跳转到预警页面
            if (window.location.pathname !== '/alerts') {
              window.location.href = '/alerts'
            }
          })
        }
      } catch (error) {
        console.error('获取未解决预警失败:', error)
      }
    },

    // 获取低库存物品
    async fetchLowStockItems() {
      try {
        const res = await getLowStockItems()
        this.lowStockItems = res.data
      } catch (error) {
        ElMessage.error('获取低库存物品失败')
      }
    },

    // 创建预警
    async createAlert(data) {
      try {
        await createAlert(data)
        await this.fetchUnresolvedAlerts()
        await this.fetchLowStockItems()
      } catch (error) {
        ElMessage.error('创建预警失败')
        throw error
      }
    },

    // 解决预警
    async resolveAlert(id) {
      try {
        await resolveAlert(id)
        ElMessage.success('预警已解决')
        await this.fetchAlerts()
        await this.fetchUnresolvedAlerts()
        await this.fetchLowStockItems()
      } catch (error) {
        ElMessage.error('解决预警失败')
        throw error
      }
    },

    // 批量解决预警
    async resolveBatchAlerts(item_id) {
      try {
        await resolveBatchAlerts(item_id)
        ElMessage.success('相关预警已解决')
        await this.fetchAlerts()
        await this.fetchUnresolvedAlerts()
        await this.fetchLowStockItems()
      } catch (error) {
        ElMessage.error('批量解决预警失败')
        throw error
      }
    },

    // 刷新所有预警数据
    async refreshAllAlerts() {
      await Promise.all([
        this.fetchUnresolvedAlerts(),
        this.fetchLowStockItems()
      ])
    }
  }
})
