<template>
  <div class="transactions-page">
    <!-- 筛选栏 -->
    <el-card class="filter-card">
      <el-row :gutter="20">
        <el-col :xs="24" :sm="12" :md="6" :lg="6" :xl="6">
          <el-select
            v-model="filterType"
            placeholder="操作类型"
            clearable
            @change="handleFilter"
            class="mobile-select"
          >
            <el-option label="入库" value="IN" />
            <el-option label="出库" value="OUT" />
          </el-select>
        </el-col>
        <el-col :xs="24" :sm="12" :md="8" :lg="8" :xl="8">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            @change="handleFilter"
            class="mobile-date-picker"
          />
        </el-col>
        <el-col :xs="24" :sm="24" :md="10" :lg="10" :xl="10" class="text-right mobile-export">
          <el-button type="success" @click="handleExportTransactions">
            <el-icon><Download /></el-icon>
            导出记录
          </el-button>
        </el-col>
      </el-row>
    </el-card>

    <!-- 记录列表 -->
    <el-card>
      <el-table
        :data="filteredTransactions"
        v-loading="transactionStore.loading"
        class="mobile-table"
      >
        <el-table-column prop="item_name" label="物品名称" min-width="120" />
        <el-table-column prop="type" label="类型" width="80">
          <template #default="{ row }">
            <el-tag :type="row.type === 'IN' ? 'success' : 'warning'" size="small">
              {{ row.type === 'IN' ? '入库' : '出库' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" width="80" />
        <el-table-column prop="operator" label="操作人" width="100" />
        <el-table-column prop="notes" label="备注" min-width="120" />
        <el-table-column prop="created_at" label="操作时间" width="150">
          <template #default="{ row }">
            <span class="mobile-time">
              {{ formatTime(row.created_at) }}
            </span>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Download } from '@element-plus/icons-vue'
import { useTransactionStore } from '../stores/index.js'
import { exportTransactions } from '../utils/excel.js'

const transactionStore = useTransactionStore()

// 筛选条件
const filterType = ref('')
const dateRange = ref([])

const filteredTransactions = computed(() => {
  let transactions = transactionStore.transactions
  
  if (filterType.value) {
    transactions = transactions.filter(t => t.type === filterType.value)
  }
  
  if (dateRange.value && dateRange.value.length === 2) {
    const [start, end] = dateRange.value
    transactions = transactions.filter(t => {
      const date = new Date(t.created_at)
      return date >= start && date <= end
    })
  }
  
  return transactions
})

const handleFilter = () => {
  // 筛选逻辑已在computed中处理
}

// 导出出入库记录
const handleExportTransactions = () => {
  try {
    if (!filteredTransactions.value || filteredTransactions.value.length === 0) {
      ElMessage.warning('没有可导出的数据')
      return
    }

    let filename = '出入库记录'
    if (filterType.value) {
      filename += `_${filterType.value === 'IN' ? '入库' : '出库'}`
    }
    if (dateRange.value && dateRange.value.length === 2) {
      const startDate = dateRange.value[0].toISOString().split('T')[0]
      const endDate = dateRange.value[1].toISOString().split('T')[0]
      filename += `_${startDate}_${endDate}`
    }

    exportTransactions(filteredTransactions.value, filename)
    ElMessage.success('出入库记录导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败: ' + error.message)
  }
}

// 格式化时间显示
const formatTime = (dateString) => {
  const date = new Date(dateString)
  const now = new Date()
  const diff = now - date

  // 如果是今天，只显示时间
  if (diff < 24 * 60 * 60 * 1000 && date.getDate() === now.getDate()) {
    return date.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // 如果是移动端，显示简短格式
  if (window.innerWidth <= 768) {
    return date.toLocaleDateString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return date.toLocaleString('zh-CN')
}

onMounted(() => {
  transactionStore.fetchTransactions()
})
</script>

<style scoped>
.transactions-page {
  .filter-card {
    margin-bottom: 20px;
  }
}

.mobile-time {
  font-size: 12px;
  color: #666;
}

/* 响应式样式 */
@media (max-width: 768px) {
  .transactions-page {
    .filter-card {
      margin-bottom: 16px;
    }
  }

  .mobile-select,
  .mobile-date-picker {
    width: 100%;
    margin-bottom: 12px;
  }

  .mobile-export {
    text-align: left !important;
    margin-top: 12px;

    .el-button {
      width: 100%;
    }
  }

  .mobile-table {
    .el-table__body-wrapper {
      overflow-x: auto;
    }

    .el-table__cell {
      padding: 8px 4px;
    }

    .mobile-time {
      font-size: 11px;
      line-height: 1.2;
    }
  }
}

@media (max-width: 480px) {
  .mobile-table {
    font-size: 12px;

    .el-tag {
      font-size: 10px;
      padding: 2px 4px;
    }

    .mobile-time {
      font-size: 10px;
    }
  }
}
</style>