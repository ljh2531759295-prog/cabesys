import { defineStore } from 'pinia'
import { getAllCategories, getCategoryById, createCategory, updateCategory, deleteCategory } from '../api/index.js'
import { ElMessage } from 'element-plus'

export const useCategoryStore = defineStore('category', {
  state: () => ({
    categories: [],
    loading: false,
    currentCategory: null
  }),
  
  getters: {
    // 获取分类选项（用于下拉框）
    categoryOptions: (state) => {
      return state.categories.map(cat => ({
        label: cat.name,
        value: cat.id
      }))
    }
  },
  
  actions: {
    // 获取所有分类
    async fetchCategories() {
      this.loading = true
      try {
        const res = await getAllCategories()
        this.categories = res.data
      } catch (error) {
        ElMessage.error('获取分类列表失败')
      } finally {
        this.loading = false
      }
    },
    
    // 获取单个分类
    async fetchCategoryById(id) {
      try {
        const res = await getCategoryById(id)
        this.currentCategory = res.data
        return res.data
      } catch (error) {
        ElMessage.error('获取分类详情失败')
      }
    },
    
    // 创建分类
    async createCategory(data) {
      try {
        await createCategory(data)
        ElMessage.success('分类创建成功')
        await this.fetchCategories()
      } catch (error) {
        ElMessage.error('分类创建失败')
        throw error
      }
    },
    
    // 更新分类
    async updateCategory(id, data) {
      try {
        await updateCategory(id, data)
        ElMessage.success('分类更新成功')
        await this.fetchCategories()
      } catch (error) {
        ElMessage.error('分类更新失败')
        throw error
      }
    },
    
    // 删除分类
    async deleteCategory(id) {
      try {
        await deleteCategory(id)
        ElMessage.success('分类删除成功')
        await this.fetchCategories()
      } catch (error) {
        ElMessage.error('分类删除失败')
        throw error
      }
    }
  }
})