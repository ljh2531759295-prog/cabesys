<template>
  <div class="operation-logs">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-number">{{ todayOperations }}</div>
            <div class="stat-label">今日操作</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-number">{{ totalLogs }}</div>
            <div class="stat-label">总操作数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-number">{{ activeUsers }}</div>
            <div class="stat-label">活跃用户</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-number">{{ errorOperations }}</div>
            <div class="stat-label">异常操作</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 搜索筛选 -->
    <el-card class="search-card">
      <el-form :model="searchForm" :inline="true">
        <el-form-item label="用户名">
          <el-input v-model="searchForm.user_name" placeholder="请输入用户名" clearable />
        </el-form-item>
        <el-form-item label="操作类型">
          <el-select v-model="searchForm.operation_type" placeholder="选择操作类型" clearable>
            <el-option label="创建" value="CREATE" />
            <el-option label="更新" value="UPDATE" />
            <el-option label="删除" value="DELETE" />
            <el-option label="批量导入" value="BATCH_IMPORT" />
            <el-option label="批量操作" value="BATCH_TRANSACTION" />
          </el-select>
        </el-form-item>
        <el-form-item label="模块">
          <el-select v-model="searchForm.module" placeholder="选择模块" clearable>
            <el-option label="物品管理" value="items" />
            <el-option label="分类管理" value="categories" />
            <el-option label="出入库" value="transactions" />
            <el-option label="批量操作" value="batch" />
          </el-select>
        </el-form-item>
        <el-form-item label="日期范围">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="searchLogs">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetSearch">重置</el-button>
          <el-button type="danger" @click="showCleanupDialog">
            <el-icon><Delete /></el-icon>
            清理日志
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 日志列表 -->
    <el-card>
      <el-table :data="logs" v-loading="loading" @row-click="showLogDetail">
        <el-table-column prop="user_name" label="用户" width="120" />
        <el-table-column prop="operation_type" label="操作类型" width="120">
          <template #default="{ row }">
            <el-tag :type="getOperationTypeTag(row.operation_type)">
              {{ getOperationTypeText(row.operation_type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="module" label="模块" width="120">
          <template #default="{ row }">
            <el-tag type="info">{{ getModuleText(row.module) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="target_name" label="目标对象" width="150" />
        <el-table-column prop="description" label="操作描述" min-width="200" />
        <el-table-column prop="ip_address" label="IP地址" width="130" />
        <el-table-column prop="created_at" label="操作时间" width="180">
          <template #default="{ row }">
            {{ new Date(row.created_at).toLocaleString() }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click.stop="showLogDetail(row)">
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.limit"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 日志详情对话框 -->
    <el-dialog v-model="detailVisible" title="操作日志详情" width="60%">
      <div v-if="currentLog" class="log-detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="用户名">{{ currentLog.user_name }}</el-descriptions-item>
          <el-descriptions-item label="操作类型">
            <el-tag :type="getOperationTypeTag(currentLog.operation_type)">
              {{ getOperationTypeText(currentLog.operation_type) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="模块">{{ getModuleText(currentLog.module) }}</el-descriptions-item>
          <el-descriptions-item label="目标对象">{{ currentLog.target_name || '-' }}</el-descriptions-item>
          <el-descriptions-item label="IP地址">{{ currentLog.ip_address || '-' }}</el-descriptions-item>
          <el-descriptions-item label="操作时间">{{ new Date(currentLog.created_at).toLocaleString() }}</el-descriptions-item>
          <el-descriptions-item label="操作描述" :span="2">{{ currentLog.description || '-' }}</el-descriptions-item>
        </el-descriptions>

        <!-- 数据变更对比 -->
        <div v-if="currentLog.old_data || currentLog.new_data" class="data-comparison">
          <h4>数据变更</h4>
          <el-row :gutter="20">
            <el-col :span="12" v-if="currentLog.old_data">
              <h5>变更前</h5>
              <pre class="json-data">{{ JSON.stringify(currentLog.old_data, null, 2) }}</pre>
            </el-col>
            <el-col :span="12" v-if="currentLog.new_data">
              <h5>变更后</h5>
              <pre class="json-data">{{ JSON.stringify(currentLog.new_data, null, 2) }}</pre>
            </el-col>
          </el-row>
        </div>

        <!-- 用户代理信息 -->
        <div v-if="currentLog.user_agent" class="user-agent">
          <h4>用户代理</h4>
          <p>{{ currentLog.user_agent }}</p>
        </div>
      </div>
    </el-dialog>

    <!-- 清理日志对话框 -->
    <el-dialog v-model="cleanupVisible" title="清理操作日志" width="400px">
      <el-form :model="cleanupForm" label-width="120px">
        <el-form-item label="保留天数">
          <el-input-number v-model="cleanupForm.days" :min="1" :max="365" />
        </el-form-item>
        <el-form-item>
          <el-text type="warning">
            将删除 {{ cleanupForm.days }} 天前的所有操作日志，此操作不可恢复！
          </el-text>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="cleanupVisible = false">取消</el-button>
        <el-button type="danger" @click="handleCleanup" :loading="cleanupLoading">
          确定清理
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Delete } from '@element-plus/icons-vue'
import { getOperationLogs, getLogStatistics, getLogDetail, cleanupLogs } from '../api/logApi.js'

// 状态
const loading = ref(false)
const logs = ref([])
const statistics = ref({})
const searchForm = ref({
  user_name: '',
  operation_type: '',
  module: '',
})
const dateRange = ref([])
const pagination = ref({
  page: 1,
  limit: 20,
  total: 0
})

// 日志详情
const detailVisible = ref(false)
const currentLog = ref(null)

// 清理日志
const cleanupVisible = ref(false)
const cleanupLoading = ref(false)
const cleanupForm = ref({
  days: 90
})

// 计算属性
const todayOperations = computed(() => {
  const todayStats = statistics.value.todayStats || []
  return todayStats.reduce((sum, item) => sum + item.count, 0)
})

const totalLogs = computed(() => pagination.value.total)
const activeUsers = computed(() => (statistics.value.userRanking || []).length)
const errorOperations = computed(() => 0) // 可以根据需要实现错误统计

// 方法
const getOperationTypeText = (type) => {
  const typeMap = {
    'CREATE': '创建',
    'UPDATE': '更新',
    'DELETE': '删除',
    'BATCH_IMPORT': '批量导入',
    'BATCH_TRANSACTION': '批量操作'
  }
  return typeMap[type] || type
}

const getOperationTypeTag = (type) => {
  const tagMap = {
    'CREATE': 'success',
    'UPDATE': 'warning',
    'DELETE': 'danger',
    'BATCH_IMPORT': 'info',
    'BATCH_TRANSACTION': 'primary'
  }
  return tagMap[type] || 'info'
}

const getModuleText = (module) => {
  const moduleMap = {
    'items': '物品管理',
    'categories': '分类管理',
    'transactions': '出入库',
    'batch': '批量操作'
  }
  return moduleMap[module] || module
}

const fetchLogs = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      limit: pagination.value.limit,
      ...searchForm.value
    }
    
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    
    const response = await getOperationLogs(params)
    logs.value = response.data.logs
    pagination.value = response.data.pagination
  } catch (error) {
    ElMessage.error('获取操作日志失败')
  } finally {
    loading.value = false
  }
}

const fetchStatistics = async () => {
  try {
    const response = await getLogStatistics()
    statistics.value = response.data
  } catch (error) {
    console.error('获取统计数据失败:', error)
  }
}

const searchLogs = () => {
  pagination.value.page = 1
  fetchLogs()
}

const resetSearch = () => {
  searchForm.value = {
    user_name: '',
    operation_type: '',
    module: '',
  }
  dateRange.value = []
  pagination.value.page = 1
  fetchLogs()
}

const handleSizeChange = (size) => {
  pagination.value.limit = size
  pagination.value.page = 1
  fetchLogs()
}

const handleCurrentChange = (page) => {
  pagination.value.page = page
  fetchLogs()
}

const showLogDetail = async (row) => {
  try {
    const response = await getLogDetail(row.id)
    currentLog.value = response.data
    detailVisible.value = true
  } catch (error) {
    ElMessage.error('获取日志详情失败')
  }
}

const showCleanupDialog = () => {
  cleanupVisible.value = true
}

const handleCleanup = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要清理 ${cleanupForm.value.days} 天前的操作日志吗？此操作不可恢复！`,
      '警告',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    cleanupLoading.value = true
    await cleanupLogs(cleanupForm.value.days)
    ElMessage.success('日志清理成功')
    cleanupVisible.value = false
    fetchLogs()
    fetchStatistics()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('日志清理失败')
    }
  } finally {
    cleanupLoading.value = false
  }
}

onMounted(() => {
  fetchLogs()
  fetchStatistics()
})
</script>

<style scoped>
.operation-logs {
  padding: 20px;
}

.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  text-align: center;
}

.stat-content {
  padding: 20px;
}

.stat-number {
  font-size: 32px;
  font-weight: bold;
  color: #409eff;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.search-card {
  margin-bottom: 20px;
}

.pagination-wrapper {
  margin-top: 20px;
  text-align: center;
}

.log-detail {
  .data-comparison {
    margin-top: 20px;
    
    h4, h5 {
      margin: 10px 0;
      color: #303133;
    }
    
    .json-data {
      background-color: #f5f7fa;
      padding: 15px;
      border-radius: 4px;
      font-size: 12px;
      max-height: 300px;
      overflow-y: auto;
    }
  }
  
  .user-agent {
    margin-top: 20px;
    
    h4 {
      margin: 10px 0;
      color: #303133;
    }
    
    p {
      background-color: #f5f7fa;
      padding: 10px;
      border-radius: 4px;
      font-size: 12px;
      word-break: break-all;
    }
  }
}
</style>
