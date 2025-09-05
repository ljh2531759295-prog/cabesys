<template>
  <div class="export-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>数据导出中心</span>
          <el-text type="info">选择需要导出的数据类型和格式</el-text>
        </div>
      </template>

      <el-row :gutter="20">
        <!-- 物品数据导出 -->
        <el-col :span="12">
          <el-card class="export-card">
            <template #header>
              <div class="export-card-header">
                <el-icon><Box /></el-icon>
                <span>物品数据导出</span>
              </div>
            </template>
            
            <div class="export-options">
              <el-form :model="itemExportForm" label-width="100px">
                <el-form-item label="分类筛选">
                  <el-select v-model="itemExportForm.category_id" placeholder="全部分类" clearable>
                    <el-option
                      v-for="category in categories"
                      :key="category.id"
                      :label="category.name"
                      :value="category.id"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="库存状态">
                  <el-checkbox v-model="itemExportForm.low_stock_only">仅导出低库存物品</el-checkbox>
                </el-form-item>
              </el-form>
              
              <div class="export-buttons">
                <el-button type="primary" @click="exportItems" :loading="loading.items">
                  <el-icon><Download /></el-icon>
                  导出物品清单
                </el-button>
                <el-button type="success" @click="exportStockReport" :loading="loading.stock">
                  <el-icon><Document /></el-icon>
                  导出库存报表
                </el-button>
              </div>
            </div>
          </el-card>
        </el-col>

        <!-- 交易记录导出 -->
        <el-col :span="12">
          <el-card class="export-card">
            <template #header>
              <div class="export-card-header">
                <el-icon><List /></el-icon>
                <span>交易记录导出</span>
              </div>
            </template>
            
            <div class="export-options">
              <el-form :model="transactionExportForm" label-width="100px">
                <el-form-item label="操作类型">
                  <el-select v-model="transactionExportForm.type" placeholder="全部类型" clearable>
                    <el-option label="入库" value="IN" />
                    <el-option label="出库" value="OUT" />
                  </el-select>
                </el-form-item>
                <el-form-item label="时间范围">
                  <el-date-picker
                    v-model="transactionExportForm.dateRange"
                    type="daterange"
                    range-separator="至"
                    start-placeholder="开始日期"
                    end-placeholder="结束日期"
                    format="YYYY-MM-DD"
                    value-format="YYYY-MM-DD"
                  />
                </el-form-item>
              </el-form>
              
              <div class="export-buttons">
                <el-button type="primary" @click="exportTransactions" :loading="loading.transactions">
                  <el-icon><Download /></el-icon>
                  导出交易记录
                </el-button>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="20" style="margin-top: 20px;">
        <!-- 统计报表导出 -->
        <el-col :span="12">
          <el-card class="export-card">
            <template #header>
              <div class="export-card-header">
                <el-icon><TrendCharts /></el-icon>
                <span>统计报表导出</span>
              </div>
            </template>
            
            <div class="export-options">
              <el-text type="info">导出包含概览统计、分类分布、热门物品等数据的综合报表</el-text>
              
              <div class="export-buttons">
                <el-button type="primary" @click="exportStatistics" :loading="loading.statistics">
                  <el-icon><Document /></el-icon>
                  导出统计报表
                </el-button>
              </div>
            </div>
          </el-card>
        </el-col>

        <!-- ABC分析导出 -->
        <el-col :span="12">
          <el-card class="export-card">
            <template #header>
              <div class="export-card-header">
                <el-icon><DataLine /></el-icon>
                <span>ABC分析导出</span>
              </div>
            </template>
            
            <div class="export-options">
              <el-text type="info">导出基于出库量的ABC分析结果，帮助优化库存管理策略</el-text>
              
              <div class="export-buttons">
                <el-button type="primary" @click="exportAbcAnalysis" :loading="loading.abc">
                  <el-icon><TrendCharts /></el-icon>
                  导出ABC分析
                </el-button>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Box,
  List,
  TrendCharts,
  DataLine,
  Download,
  Document
} from '@element-plus/icons-vue'
import { 
  exportItems as exportItemsUtil,
  exportStockReport as exportStockReportUtil,
  exportTransactions as exportTransactionsUtil,
  exportStatisticsReport,
  exportAbcAnalysis as exportAbcAnalysisUtil
} from '../utils/excel.js'
import { 
  getItemsForExport,
  getTransactionsForExport,
  getStatisticsForExport,
  getAbcAnalysisForExport
} from '../api/exportApi.js'
import { getAllCategories } from '../api/categoryApi.js'

// 状态
const loading = ref({
  items: false,
  stock: false,
  transactions: false,
  statistics: false,
  abc: false
})

const categories = ref([])

// 表单数据
const itemExportForm = ref({
  category_id: null,
  low_stock_only: false
})

const transactionExportForm = ref({
  type: null,
  dateRange: null
})

// 导出物品清单
const exportItems = async () => {
  loading.value.items = true
  try {
    const params = {}
    if (itemExportForm.value.category_id) {
      params.category_id = itemExportForm.value.category_id
    }
    if (itemExportForm.value.low_stock_only) {
      params.low_stock_only = 'true'
    }
    
    const response = await getItemsForExport(params)
    if (response.data && response.data.length > 0) {
      exportItemsUtil(response.data, '物品清单')
      ElMessage.success('物品清单导出成功')
    } else {
      ElMessage.warning('没有符合条件的数据')
    }
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败: ' + error.message)
  } finally {
    loading.value.items = false
  }
}

// 导出库存报表
const exportStockReport = async () => {
  loading.value.stock = true
  try {
    const params = {}
    if (itemExportForm.value.category_id) {
      params.category_id = itemExportForm.value.category_id
    }
    
    const response = await getItemsForExport(params)
    if (response.data && response.data.length > 0) {
      exportStockReportUtil(response.data, '库存报表')
      ElMessage.success('库存报表导出成功')
    } else {
      ElMessage.warning('没有符合条件的数据')
    }
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败: ' + error.message)
  } finally {
    loading.value.stock = false
  }
}

// 导出交易记录
const exportTransactions = async () => {
  loading.value.transactions = true
  try {
    const params = {}
    if (transactionExportForm.value.type) {
      params.type = transactionExportForm.value.type
    }
    if (transactionExportForm.value.dateRange && transactionExportForm.value.dateRange.length === 2) {
      params.start_date = transactionExportForm.value.dateRange[0]
      params.end_date = transactionExportForm.value.dateRange[1]
    }
    
    const response = await getTransactionsForExport(params)
    if (response.data && response.data.length > 0) {
      let filename = '交易记录'
      if (params.type) {
        filename += `_${params.type === 'IN' ? '入库' : '出库'}`
      }
      if (params.start_date && params.end_date) {
        filename += `_${params.start_date}_${params.end_date}`
      }
      
      exportTransactionsUtil(response.data, filename)
      ElMessage.success('交易记录导出成功')
    } else {
      ElMessage.warning('没有符合条件的数据')
    }
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败: ' + error.message)
  } finally {
    loading.value.transactions = false
  }
}

// 导出统计报表
const exportStatistics = async () => {
  loading.value.statistics = true
  try {
    const data = await getStatisticsForExport()
    exportStatisticsReport(data, '统计分析报表')
    ElMessage.success('统计报表导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败: ' + error.message)
  } finally {
    loading.value.statistics = false
  }
}

// 导出ABC分析
const exportAbcAnalysis = async () => {
  loading.value.abc = true
  try {
    const response = await getAbcAnalysisForExport()
    if (response.data && response.data.items && response.data.items.length > 0) {
      exportAbcAnalysisUtil(response.data.items, 'ABC分析报表')
      ElMessage.success('ABC分析报表导出成功')
    } else {
      ElMessage.warning('没有ABC分析数据可导出')
    }
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败: ' + error.message)
  } finally {
    loading.value.abc = false
  }
}

// 加载分类数据
const loadCategories = async () => {
  try {
    const response = await getAllCategories()
    categories.value = response.data || []
  } catch (error) {
    console.error('加载分类失败:', error)
  }
}

onMounted(() => {
  loadCategories()
})
</script>

<style scoped>
.export-page {
  padding: 20px;
}

.card-header {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.export-card {
  height: 100%;
  
  .export-card-header {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
  }
  
  .export-options {
    .export-buttons {
      margin-top: 20px;
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }
  }
}
</style>
