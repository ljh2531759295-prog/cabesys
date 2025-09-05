import { defineStore } from 'pinia'
import { getAllItems, getItemById, createItem, updateItem, deleteItem } from '../api/index.js'
import { ElMessage } from 'element-plus'

export const useItemStore = defineStore('item', {
  state: () => ({
    items: [],
    loading: false,
    currentItem: null
  }),
  
  getters: {
    // 库存统计
    stockStats: (state) => {
      const total = state.items.length
      const totalQuantity = state.items.reduce((sum, item) => sum + item.quantity, 0)
      const lowStock = state.items.filter(item => item.quantity < 10).length
      
      return {
        total,
        totalQuantity,
        lowStock
      }
    },
    
    // 低库存物品
    lowStockItems: (state) => {
      return state.items.filter(item => item.quantity < 10)
    }
  },
  
  actions: {
    // 获取所有物品
    async fetchItems() {
      this.loading = true
      try {
        const res = await getAllItems()
        this.items = res.data
      } catch (error) {
        ElMessage.error('获取物品列表失败')
      } finally {
        this.loading = false
      }
    },
    
    // 获取单个物品
    async fetchItemById(id) {
      try {
        const res = await getItemById(id)
        this.currentItem = res.data
        return res.data
      } catch (error) {
        ElMessage.error('获取物品详情失败')
      }
    },
    
    // 创建物品
    async createItem(data) {
      try {
        await createItem(data)
        ElMessage.success('物品创建成功')
        await this.fetchItems()
      } catch (error) {
        ElMessage.error('物品创建失败')
        throw error
      }
    },
    
    // 更新物品
    async updateItem(id, data) {
      try {
        await updateItem(id, data)
        ElMessage.success('物品更新成功')
        await this.fetchItems()
      } catch (error) {
        ElMessage.error('物品更新失败')
        throw error
      }
    },
    
    // 删除物品
    async deleteItem(id) {
      try {
        await deleteItem(id)
        ElMessage.success('物品删除成功')
        await this.fetchItems()
      } catch (error) {
        ElMessage.error('物品删除失败')
        throw error
      }
    }
  }
})