import { defineStore } from 'pinia'
import { getAllTransactions, getTransactionById, stockIn, stockOut, updateTransaction, deleteTransaction } from '../api/index.js'
import { ElMessage } from 'element-plus'

export const useTransactionStore = defineStore('transaction', {
  state: () => ({
    transactions: [],
    loading: false,
    currentTransaction: null
  }),
  
  getters: {
    // 最近的出入库记录
    recentTransactions: (state) => {
      return state.transactions.slice(0, 10)
    },
    
    // 入库记录
    inTransactions: (state) => {
      return state.transactions.filter(t => t.type === 'IN')
    },
    
    // 出库记录
    outTransactions: (state) => {
      return state.transactions.filter(t => t.type === 'OUT')
    }
  },
  
  actions: {
    // 获取所有出入库记录
    async fetchTransactions() {
      this.loading = true
      try {
        const res = await getAllTransactions()
        this.transactions = res.data
      } catch (error) {
        ElMessage.error('获取出入库记录失败')
      } finally {
        this.loading = false
      }
    },
    
    // 获取单个记录
    async fetchTransactionById(id) {
      try {
        const res = await getTransactionById(id)
        this.currentTransaction = res.data
        return res.data
      } catch (error) {
        ElMessage.error('获取记录详情失败')
      }
    },
    
    // 入库操作
    async stockIn(data) {
      try {
        await stockIn(data)
        ElMessage.success('入库操作成功')
        await this.fetchTransactions()

        // 触发预警更新
        const { useAlertStore } = await import('./alertStore.js')
        const alertStore = useAlertStore()
        await alertStore.fetchUnresolvedAlerts()
      } catch (error) {
        ElMessage.error('入库操作失败')
        throw error
      }
    },

    // 出库操作
    async stockOut(data) {
      try {
        await stockOut(data)
        ElMessage.success('出库操作成功')
        await this.fetchTransactions()

        // 触发预警更新
        const { useAlertStore } = await import('./alertStore.js')
        const alertStore = useAlertStore()
        await alertStore.fetchUnresolvedAlerts()
      } catch (error) {
        ElMessage.error('出库操作失败')
        throw error
      }
    },
    
    // 更新记录
    async updateTransaction(id, data) {
      try {
        await updateTransaction(id, data)
        ElMessage.success('记录更新成功')
        await this.fetchTransactions()
      } catch (error) {
        ElMessage.error('记录更新失败')
        throw error
      }
    },
    
    // 删除记录
    async deleteTransaction(id) {
      try {
        await deleteTransaction(id)
        ElMessage.success('记录删除成功')
        await this.fetchTransactions()
      } catch (error) {
        ElMessage.error('记录删除失败')
        throw error
      }
    }
  }
})