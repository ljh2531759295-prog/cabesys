import request from '../utils/request.js'

// 获取所有出入库记录
export const getAllTransactions = () => {
  return request.get('/api/transactions')
}

// 获取单个出入库记录
export const getTransactionById = (id) => {
  return request.get(`/api/transactions/${id}`)
}

// 入库操作
export const stockIn = (data) => {
  return request.post('/api/transactions/in', data)
}

// 出库操作
export const stockOut = (data) => {
  return request.post('/api/transactions/out', data)
}

// 更新出入库记录
export const updateTransaction = (id, data) => {
  return request.put(`/api/transactions/${id}`, data)
}

// 删除出入库记录
export const deleteTransaction = (id) => {
  return request.delete(`/api/transactions/${id}`)
}