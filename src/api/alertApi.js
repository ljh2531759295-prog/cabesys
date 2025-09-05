import request from '../utils/request.js'

// 获取所有预警记录
export const getAllAlerts = () => {
  return request.get('/api/alerts')
}

// 获取未解决的预警记录
export const getUnresolvedAlerts = () => {
  return request.get('/api/alerts/unresolved')
}

// 获取低库存物品列表
export const getLowStockItems = () => {
  return request.get('/api/alerts/low-stock')
}

// 创建预警记录
export const createAlert = (data) => {
  return request.post('/api/alerts', data)
}

// 解决预警
export const resolveAlert = (id) => {
  return request.put(`/api/alerts/${id}/resolve`)
}

// 批量解决预警
export const resolveBatchAlerts = (item_id) => {
  return request.put('/api/alerts/resolve-batch', { item_id })
}
