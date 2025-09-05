import request from '../utils/request.js'

// 获取所有物品
export const getAllItems = () => {
  return request.get('/api/items')
}

// 获取单个物品
export const getItemById = (id) => {
  return request.get(`/api/items/${id}`)
}

// 创建物品
export const createItem = (data) => {
  return request.post('/api/items', data)
}

// 更新物品
export const updateItem = (id, data) => {
  return request.put(`/api/items/${id}`, data)
}

// 删除物品
export const deleteItem = (id) => {
  return request.delete(`/api/items/${id}`)
}