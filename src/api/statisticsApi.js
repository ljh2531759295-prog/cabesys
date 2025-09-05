import request from '../utils/request.js'

// 获取仪表盘概览数据
export const getDashboardData = () => {
  return request.get('/api/statistics/dashboard')
}

// 获取出入库趋势数据
export const getTransactionTrend = () => {
  return request.get('/api/statistics/transaction-trend')
}

// 获取分类库存分布
export const getCategoryDistribution = () => {
  return request.get('/api/statistics/category-distribution')
}

// 获取库存状态分析
export const getStockStatus = () => {
  return request.get('/api/statistics/stock-status')
}

// 获取热门物品
export const getPopularItems = () => {
  return request.get('/api/statistics/popular-items')
}

// 获取月度对比数据
export const getMonthlyComparison = () => {
  return request.get('/api/statistics/monthly-comparison')
}

// 获取ABC分类分析
export const getAbcAnalysis = () => {
  return request.get('/api/statistics/abc-analysis')
}
