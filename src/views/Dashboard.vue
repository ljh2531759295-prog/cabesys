<template>
  <div class="dashboard">
    <!-- 操作栏 -->
    <el-row class="dashboard-header" :gutter="20">
      <el-col :span="18">
        <h2>仓库管理系统 - 数据概览</h2>
      </el-col>
      <el-col :span="6" class="text-right">
        <el-dropdown @command="handleExportCommand">
          <el-button type="primary">
            数据导出<el-icon class="el-icon--right"><ArrowDown /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="statistics">
                <el-icon><Document /></el-icon>
                导出统计报表
              </el-dropdown-item>
              <el-dropdown-item command="abc">
                <el-icon><TrendCharts /></el-icon>
                导出ABC分析
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </el-col>
    </el-row>

    <!-- 概览卡片 -->
    <el-row :gutter="20" class="overview-cards">
      <el-col :xs="12" :sm="12" :md="6" :lg="6" :xl="6">
        <el-card class="overview-card">
          <div class="card-content">
            <div class="card-icon total-items">
              <el-icon :size="iconSize"><Box /></el-icon>
            </div>
            <div class="card-info">
              <div class="card-number">{{ dashboardData.overview?.totalItems || 0 }}</div>
              <div class="card-label">物品总数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="12" :md="6" :lg="6" :xl="6">
        <el-card class="overview-card">
          <div class="card-content">
            <div class="card-icon total-stock">
              <el-icon :size="iconSize"><Goods /></el-icon>
            </div>
            <div class="card-info">
              <div class="card-number">{{ dashboardData.overview?.totalStock || 0 }}</div>
              <div class="card-label">库存总量</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="12" :md="6" :lg="6" :xl="6">
        <el-card class="overview-card">
          <div class="card-content">
            <div class="card-icon low-stock">
              <el-icon :size="iconSize"><Warning /></el-icon>
            </div>
            <div class="card-info">
              <div class="card-number">{{ dashboardData.overview?.lowStockItems || 0 }}</div>
              <div class="card-label">低库存预警</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="12" :md="6" :lg="6" :xl="6">
        <el-card class="overview-card">
          <div class="card-content">
            <div class="card-icon categories">
              <el-icon :size="iconSize"><Menu /></el-icon>
            </div>
            <div class="card-info">
              <div class="card-number">{{ dashboardData.overview?.totalCategories || 0 }}</div>
              <div class="card-label">分类总数</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 今日数据 -->
    <el-row :gutter="20" class="today-stats">
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>今日出入库</span>
              <el-tag type="info">{{ new Date().toLocaleDateString() }}</el-tag>
            </div>
          </template>
          <div class="today-data">
            <div class="data-item in">
              <div class="data-icon">
                <el-icon size="24"><Plus /></el-icon>
              </div>
              <div class="data-info">
                <div class="data-number">{{ dashboardData.today?.inQuantity || 0 }}</div>
                <div class="data-label">入库数量</div>
                <div class="data-count">{{ dashboardData.today?.inCount || 0 }} 笔</div>
              </div>
            </div>
            <div class="data-item out">
              <div class="data-icon">
                <el-icon size="24"><Minus /></el-icon>
              </div>
              <div class="data-info">
                <div class="data-number">{{ dashboardData.today?.outQuantity || 0 }}</div>
                <div class="data-label">出库数量</div>
                <div class="data-count">{{ dashboardData.today?.outCount || 0 }} 笔</div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>本月出入库</span>
              <el-tag type="success">{{ getCurrentMonth() }}</el-tag>
            </div>
          </template>
          <div class="today-data">
            <div class="data-item in">
              <div class="data-icon">
                <el-icon size="24"><Plus /></el-icon>
              </div>
              <div class="data-info">
                <div class="data-number">{{ dashboardData.month?.inQuantity || 0 }}</div>
                <div class="data-label">入库数量</div>
                <div class="data-count">{{ dashboardData.month?.inCount || 0 }} 笔</div>
              </div>
            </div>
            <div class="data-item out">
              <div class="data-icon">
                <el-icon size="24"><Minus /></el-icon>
              </div>
              <div class="data-info">
                <div class="data-number">{{ dashboardData.month?.outQuantity || 0 }}</div>
                <div class="data-label">出库数量</div>
                <div class="data-count">{{ dashboardData.month?.outCount || 0 }} 笔</div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" class="charts-row">
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
        <el-card>
          <template #header>
            <span>出入库趋势（最近30天）</span>
          </template>
          <v-chart
            class="chart"
            :option="trendChartOption"
            :loading="loading"
            autoresize
          />
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="24" :md="12" :lg="12" :xl="12">
        <el-card>
          <template #header>
            <span>库存状态分布</span>
          </template>
          <v-chart
            class="chart"
            :option="stockStatusChartOption"
            :loading="loading"
            autoresize
          />
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="charts-row">
      <el-col :xs="24" :sm="24" :md="8" :lg="8" :xl="8">
        <el-card>
          <template #header>
            <span>分类库存分布</span>
          </template>
          <v-chart
            class="chart"
            :option="categoryChartOption"
            :loading="loading"
            autoresize
          />
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="24" :md="8" :lg="8" :xl="8">
        <el-card>
          <template #header>
            <span>ABC分类分析</span>
          </template>
          <v-chart
            class="chart"
            :option="abcChartOption"
            :loading="loading"
            autoresize
          />
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="24" :md="8" :lg="8" :xl="8">
        <el-card>
          <template #header>
            <span>月度出入库对比</span>
          </template>
          <v-chart
            class="chart"
            :option="monthlyChartOption"
            :loading="loading"
            autoresize
          />
        </el-card>
      </el-col>
    </el-row>

    <!-- 热门物品表格 -->
    <el-row class="popular-items-row">
      <el-col :span="24">
        <el-card>
          <template #header>
            <span>热门物品（最近30天）</span>
          </template>
          <el-table :data="popularItems" v-loading="loading">
            <el-table-column prop="item_name" label="物品名称" />
            <el-table-column prop="transaction_count" label="交易次数" />
            <el-table-column prop="total_in" label="入库总量" />
            <el-table-column prop="total_out" label="出库总量" />
            <el-table-column prop="current_stock" label="当前库存" />
            <el-table-column label="周转率">
              <template #default="{ row }">
                <el-tag :type="getTurnoverType(row)">
                  {{ calculateTurnover(row) }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Box, Goods, Warning, Menu, Plus, Minus, ArrowDown, Document, TrendCharts } from '@element-plus/icons-vue'
import {
  getDashboardData,
  getTransactionTrend,
  getCategoryDistribution,
  getStockStatus,
  getPopularItems,
  getMonthlyComparison,
  getAbcAnalysis
} from '../api/statisticsApi.js'
import { exportStatisticsReport, exportAbcAnalysis } from '../utils/excel.js'

// 状态
const loading = ref(false)
const dashboardData = ref({})
const trendData = ref({})
const categoryData = ref([])
const stockStatusData = ref([])

// 响应式图标大小
const iconSize = computed(() => {
  if (typeof window !== 'undefined') {
    return window.innerWidth <= 768 ? 30 : 40
  }
  return 40
})
const popularItems = ref([])
const monthlyData = ref({})
const abcData = ref({})

// 图表配置
const trendChartOption = computed(() => ({
  title: {
    text: '出入库趋势',
    left: 'center',
    textStyle: {
      fontSize: 14
    }
  },
  tooltip: {
    trigger: 'axis'
  },
  legend: {
    data: ['入库', '出库'],
    bottom: 0
  },
  xAxis: {
    type: 'category',
    data: trendData.value.dates || []
  },
  yAxis: {
    type: 'value'
  },
  series: [
    {
      name: '入库',
      type: 'line',
      data: trendData.value.inData || [],
      smooth: true,
      itemStyle: {
        color: '#67c23a'
      }
    },
    {
      name: '出库',
      type: 'line',
      data: trendData.value.outData || [],
      smooth: true,
      itemStyle: {
        color: '#e6a23c'
      }
    }
  ]
}))

const stockStatusChartOption = computed(() => ({
  title: {
    text: '库存状态',
    left: 'center',
    textStyle: {
      fontSize: 14
    }
  },
  tooltip: {
    trigger: 'item'
  },
  series: [
    {
      type: 'pie',
      radius: '60%',
      data: stockStatusData.value.map(item => ({
        value: item.count,
        name: item.status
      })),
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }
  ]
}))

const categoryChartOption = computed(() => ({
  title: {
    text: '分类库存分布',
    left: 'center',
    textStyle: {
      fontSize: 14
    }
  },
  tooltip: {
    trigger: 'item',
    formatter: '{a} <br/>{b}: {c} ({d}%)'
  },
  legend: {
    orient: 'vertical',
    left: 'left',
    data: categoryData.value.map(item => item.category_name)
  },
  series: [
    {
      name: '分类库存',
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: false,
      label: {
        show: false,
        position: 'center'
      },
      emphasis: {
        label: {
          show: true,
          fontSize: '18',
          fontWeight: 'bold'
        }
      },
      labelLine: {
        show: false
      },
      data: categoryData.value.map((item, index) => ({
        value: item.total_quantity,
        name: item.category_name,
        itemStyle: {
          color: getColorByIndex(index)
        }
      }))
    }
  ]
}))

const abcChartOption = computed(() => ({
  title: {
    text: 'ABC分类分析',
    left: 'center',
    textStyle: {
      fontSize: 14
    }
  },
  tooltip: {
    trigger: 'item',
    formatter: '{a} <br/>{b}: {c} 个物品 ({d}%)'
  },
  legend: {
    orient: 'vertical',
    left: 'left',
    data: ['A类物品', 'B类物品', 'C类物品']
  },
  series: [
    {
      name: 'ABC分类',
      type: 'pie',
      radius: '60%',
      data: [
        {
          value: abcData.value.summary?.A || 0,
          name: 'A类物品',
          itemStyle: { color: '#ff4757' }
        },
        {
          value: abcData.value.summary?.B || 0,
          name: 'B类物品',
          itemStyle: { color: '#ffa502' }
        },
        {
          value: abcData.value.summary?.C || 0,
          name: 'C类物品',
          itemStyle: { color: '#2ed573' }
        }
      ],
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }
  ]
}))

const monthlyChartOption = computed(() => ({
  title: {
    text: '月度对比',
    left: 'center',
    textStyle: {
      fontSize: 14
    }
  },
  tooltip: {
    trigger: 'axis'
  },
  legend: {
    data: ['入库', '出库'],
    bottom: 0
  },
  xAxis: {
    type: 'category',
    data: monthlyData.value.months || []
  },
  yAxis: {
    type: 'value'
  },
  series: [
    {
      name: '入库',
      type: 'bar',
      data: monthlyData.value.inData || [],
      itemStyle: {
        color: '#67c23a'
      }
    },
    {
      name: '出库',
      type: 'bar',
      data: monthlyData.value.outData || [],
      itemStyle: {
        color: '#e6a23c'
      }
    }
  ]
}))

// 方法
const getCurrentMonth = () => {
  const now = new Date()
  return `${now.getFullYear()}年${now.getMonth() + 1}月`
}

const getColorByIndex = (index) => {
  const colors = [
    '#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de',
    '#3ba272', '#fc8452', '#9a60b4', '#ea7ccc', '#ff9f7f',
    '#87ceeb', '#dda0dd', '#98fb98', '#f0e68c', '#ff6347'
  ]
  return colors[index % colors.length]
}

const calculateTurnover = (row) => {
  if (row.current_stock === 0) return '无库存'
  const turnover = (row.total_out / row.current_stock * 100).toFixed(1)
  return `${turnover}%`
}

const getTurnoverType = (row) => {
  if (row.current_stock === 0) return 'danger'
  const turnover = row.total_out / row.current_stock
  if (turnover > 0.8) return 'success'
  if (turnover > 0.5) return 'warning'
  return 'info'
}

// 加载数据
const loadDashboardData = async () => {
  loading.value = true
  try {
    const [dashboard, trend, category, stockStatus, popular, monthly, abc] = await Promise.all([
      getDashboardData(),
      getTransactionTrend(),
      getCategoryDistribution(),
      getStockStatus(),
      getPopularItems(),
      getMonthlyComparison(),
      getAbcAnalysis()
    ])

    dashboardData.value = dashboard.data
    trendData.value = trend.data
    categoryData.value = category.data
    stockStatusData.value = stockStatus.data
    popularItems.value = popular.data
    monthlyData.value = monthly.data
    abcData.value = abc.data
  } catch (error) {
    console.error('加载仪表盘数据失败:', error)
  } finally {
    loading.value = false
  }
}

// 处理导出命令
const handleExportCommand = async (command) => {
  try {
    switch (command) {
      case 'statistics':
        await handleExportStatistics()
        break
      case 'abc':
        await handleExportAbc()
        break
    }
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败: ' + error.message)
  }
}

// 导出统计报表
const handleExportStatistics = async () => {
  const exportData = {
    overview: dashboardData.value.overview,
    categoryDistribution: categoryData.value,
    popularItems: popularItems.value
  }

  exportStatisticsReport(exportData, '统计分析报表')
  ElMessage.success('统计报表导出成功')
}

// 导出ABC分析
const handleExportAbc = async () => {
  if (!abcData.value || abcData.value.length === 0) {
    ElMessage.warning('没有ABC分析数据可导出')
    return
  }

  exportAbcAnalysis(abcData.value, 'ABC分析报表')
  ElMessage.success('ABC分析报表导出成功')
}

onMounted(() => {
  loadDashboardData()
})
</script>

<style scoped>
.dashboard {
  padding: 20px;

  .dashboard-header {
    margin-bottom: 20px;

    h2 {
      margin: 0;
      color: #303133;
      font-weight: 600;
    }
  }
}

.overview-cards {
  margin-bottom: 20px;
}

.overview-card {
  .card-content {
    display: flex;
    align-items: center;
    padding: 20px;

    .card-icon {
      margin-right: 20px;
      padding: 15px;
      border-radius: 8px;

      &.total-items {
        background-color: #e3f2fd;
        color: #1976d2;
      }

      &.total-stock {
        background-color: #e8f5e8;
        color: #388e3c;
      }

      &.low-stock {
        background-color: #fff3e0;
        color: #f57c00;
      }

      &.categories {
        background-color: #f3e5f5;
        color: #7b1fa2;
      }
    }

    .card-info {
      flex: 1;

      .card-number {
        font-size: 28px;
        font-weight: bold;
        margin-bottom: 5px;
      }

      .card-label {
        font-size: 14px;
        color: #666;
      }
    }
  }
}

.today-stats {
  margin-bottom: 20px;

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .today-data {
    display: flex;
    justify-content: space-around;
    padding: 20px 0;

    .data-item {
      display: flex;
      align-items: center;

      .data-icon {
        margin-right: 15px;
        padding: 12px;
        border-radius: 50%;

        &.in {
          background-color: #e8f5e8;
          color: #67c23a;
        }

        &.out {
          background-color: #fdf6ec;
          color: #e6a23c;
        }
      }

      .data-info {
        .data-number {
          font-size: 24px;
          font-weight: bold;
          margin-bottom: 5px;
        }

        .data-label {
          font-size: 14px;
          color: #666;
          margin-bottom: 3px;
        }

        .data-count {
          font-size: 12px;
          color: #999;
        }
      }

      &.in .data-number {
        color: #67c23a;
      }

      &.out .data-number {
        color: #e6a23c;
      }
    }
  }
}

.charts-row {
  margin-bottom: 20px;

  .chart {
    height: 300px;
  }
}

.popular-items-row {
  margin-bottom: 20px;
}

/* 响应式样式 */
@media (max-width: 768px) {
  .dashboard {
    padding: 16px;

    .dashboard-header {
      margin-bottom: 16px;

      h2 {
        font-size: 18px;
      }
    }
  }

  .overview-cards {
    .overview-card {
      margin-bottom: 16px;

      .card-content {
        padding: 16px;

        .card-icon {
          width: 50px;
          height: 50px;
        }

        .card-number {
          font-size: 20px;
        }

        .card-label {
          font-size: 12px;
        }
      }
    }
  }

  .today-stats {
    .today-data {
      .data-item {
        margin-bottom: 12px;
        padding: 12px;

        .data-number {
          font-size: 18px;
        }

        .data-label {
          font-size: 12px;
        }
      }
    }
  }

  .charts-row {
    .chart {
      height: 250px;
    }
  }

  .popular-items-row {
    .el-table {
      font-size: 12px;
    }
  }
}

@media (max-width: 480px) {
  .dashboard {
    padding: 12px;
  }

  .overview-cards {
    .overview-card {
      .card-content {
        .card-number {
          font-size: 18px;
        }

        .card-label {
          font-size: 11px;
        }
      }
    }
  }

  .charts-row {
    .chart {
      height: 200px;
    }
  }
}
</style>