import request from '../utils/request.js'

// 获取操作日志列表
export const getOperationLogs = (params) => {
  return request.get('/api/logs', { params })
}

// 获取操作统计
export const getLogStatistics = () => {
  return request.get('/api/logs/statistics')
}

// 获取单个日志详情
export const getLogDetail = (id) => {
  return request.get(`/api/logs/${id}`)
}

// 记录操作日志
export const createOperationLog = (data) => {
  return request.post('/api/logs', data)
}

// 清理旧日志
export const cleanupLogs = (days) => {
  return request.delete('/api/logs/cleanup', { data: { days } })
}
