<template>
  <div class="alerts-page">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :span="8">
        <el-card class="stats-card">
          <div class="stats-content">
            <div class="stats-number danger">{{ alertStore.outOfStockCount }}</div>
            <div class="stats-label">缺货物品</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card class="stats-card">
          <div class="stats-content">
            <div class="stats-number warning">{{ alertStore.lowStockCount }}</div>
            <div class="stats-label">低库存物品</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card class="stats-card">
          <div class="stats-content">
            <div class="stats-number info">{{ alertStore.unresolvedCount }}</div>
            <div class="stats-label">未解决预警</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 低库存物品列表 -->
    <el-card class="list-card">
      <template #header>
        <div class="card-header">
          <span>低库存物品</span>
          <el-button type="primary" @click="refreshData">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
      </template>
      
      <el-table :data="alertStore.lowStockItems" v-loading="alertStore.loading">
        <el-table-column prop="name" label="物品名称" />
        <el-table-column prop="category_name" label="分类" />
        <el-table-column prop="quantity" label="当前库存">
          <template #default="{ row }">
            <el-tag :type="getStockTagType(row.stock_status)">
              {{ row.quantity }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="min_stock" label="最低库存" />
        <el-table-column prop="location" label="存放位置" />
        <el-table-column prop="stock_status" label="状态">
          <template #default="{ row }">
            <el-tag :type="getStockTagType(row.stock_status)">
              {{ getStockStatusText(row.stock_status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleRestock(row)">
              补货
            </el-button>
            <el-button type="success" size="small" @click="resolveAlerts(row.id)">
              解决预警
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 预警记录 -->
    <el-card class="list-card">
      <template #header>
        <div class="card-header">
          <span>预警记录</span>
          <el-radio-group v-model="alertFilter" @change="filterAlerts">
            <el-radio-button label="all">全部</el-radio-button>
            <el-radio-button label="unresolved">未解决</el-radio-button>
            <el-radio-button label="resolved">已解决</el-radio-button>
          </el-radio-group>
        </div>
      </template>
      
      <el-table :data="filteredAlerts" v-loading="alertStore.loading">
        <el-table-column prop="item_name" label="物品名称" />
        <el-table-column prop="alert_type" label="预警类型">
          <template #default="{ row }">
            <el-tag :type="row.alert_type === 'OUT_OF_STOCK' ? 'danger' : 'warning'">
              {{ row.alert_type === 'OUT_OF_STOCK' ? '缺货' : '低库存' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="current_quantity" label="当时库存" />
        <el-table-column prop="min_stock" label="最低库存" />
        <el-table-column prop="is_resolved" label="状态">
          <template #default="{ row }">
            <el-tag :type="row.is_resolved ? 'success' : 'danger'">
              {{ row.is_resolved ? '已解决' : '未解决' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="预警时间">
          <template #default="{ row }">
            {{ new Date(row.created_at).toLocaleString() }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120">
          <template #default="{ row }">
            <el-button 
              v-if="!row.is_resolved" 
              type="success" 
              size="small" 
              @click="resolveAlert(row.id)"
            >
              解决
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 补货对话框 -->
    <el-dialog v-model="restockDialogVisible" title="补货操作" width="400px">
      <el-form :model="restockForm" ref="restockFormRef" label-width="80px">
        <el-form-item label="物品名称">
          <el-input v-model="currentItem.name" disabled />
        </el-form-item>
        <el-form-item label="当前库存">
          <el-input v-model="currentItem.quantity" disabled />
        </el-form-item>
        <el-form-item label="最低库存">
          <el-input v-model="currentItem.min_stock" disabled />
        </el-form-item>
        <el-form-item label="补货数量" prop="quantity">
          <el-input-number v-model="restockForm.quantity" :min="1" />
        </el-form-item>
        <el-form-item label="操作人" prop="operator">
          <el-input v-model="restockForm.operator" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="restockForm.notes" type="textarea" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="restockDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleRestockSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import { useAlertStore, useTransactionStore } from '../stores/index.js'

const alertStore = useAlertStore()
const transactionStore = useTransactionStore()

// 预警筛选
const alertFilter = ref('all')

// 补货对话框
const restockDialogVisible = ref(false)
const currentItem = ref({})
const restockForm = ref({
  quantity: 1,
  operator: '',
  notes: ''
})
const restockFormRef = ref()

// 计算属性
const filteredAlerts = computed(() => {
  if (alertFilter.value === 'all') return alertStore.alerts
  if (alertFilter.value === 'unresolved') return alertStore.alerts.filter(a => !a.is_resolved)
  if (alertFilter.value === 'resolved') return alertStore.alerts.filter(a => a.is_resolved)
  return []
})

// 方法
const refreshData = async () => {
  await alertStore.refreshAllAlerts()
  await alertStore.fetchAlerts()
}

const filterAlerts = () => {
  // 筛选逻辑已在computed中处理
}

const getStockTagType = (status) => {
  switch (status) {
    case 'OUT_OF_STOCK': return 'danger'
    case 'LOW_STOCK': return 'warning'
    default: return 'success'
  }
}

const getStockStatusText = (status) => {
  switch (status) {
    case 'OUT_OF_STOCK': return '缺货'
    case 'LOW_STOCK': return '低库存'
    default: return '正常'
  }
}

const handleRestock = (row) => {
  currentItem.value = row
  restockForm.value = {
    quantity: Math.max(1, row.min_stock - row.quantity + 10),
    operator: '',
    notes: `${row.name} 补货操作`
  }
  restockDialogVisible.value = true
}

const handleRestockSubmit = async () => {
  try {
    const data = {
      item_id: currentItem.value.id,
      quantity: restockForm.value.quantity,
      operator: restockForm.value.operator,
      notes: restockForm.value.notes
    }
    
    await transactionStore.stockIn(data)
    await refreshData()
    restockDialogVisible.value = false
  } catch (error) {
    // 错误已在store中处理
  }
}

const resolveAlert = async (id) => {
  try {
    await alertStore.resolveAlert(id)
  } catch (error) {
    // 错误已在store中处理
  }
}

const resolveAlerts = async (item_id) => {
  try {
    await ElMessageBox.confirm('确定要解决该物品的所有预警吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await alertStore.resolveBatchAlerts(item_id)
  } catch (error) {
    // 用户取消或操作失败
  }
}

onMounted(async () => {
  await refreshData()
})
</script>

<style scoped>
.alerts-page {
  .stats-row {
    margin-bottom: 20px;
  }
  
  .stats-card {
    .stats-content {
      text-align: center;
      
      .stats-number {
        font-size: 32px;
        font-weight: bold;
        margin-bottom: 8px;
        
        &.danger { color: #f56c6c; }
        &.warning { color: #e6a23c; }
        &.info { color: #409eff; }
      }
      
      .stats-label {
        color: #909399;
        font-size: 14px;
      }
    }
  }
  
  .list-card {
    margin-bottom: 20px;
    
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
  }
}
</style>
