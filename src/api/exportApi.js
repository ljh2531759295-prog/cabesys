import request from '../utils/request.js'

// 获取导出用的物品数据
export const getItemsForExport = (params = {}) => {
  return request.get('/api/items', { params })
}

// 获取导出用的出入库记录数据
export const getTransactionsForExport = (params = {}) => {
  return request.get('/api/transactions', { params })
}

// 获取导出用的统计数据
export const getStatisticsForExport = () => {
  return Promise.all([
    request.get('/api/statistics/dashboard'),
    request.get('/api/statistics/category-distribution'),
    request.get('/api/statistics/popular-items')
  ]).then(([dashboard, category, popular]) => ({
    overview: dashboard.data,
    categoryDistribution: category.data,
    popularItems: popular.data
  }))
}

// 获取ABC分析数据用于导出
export const getAbcAnalysisForExport = () => {
  return request.get('/api/statistics/abc-analysis')
}
