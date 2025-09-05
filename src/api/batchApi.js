import request from '../utils/request.js'

// 批量导入物品
export const batchImportItems = (items) => {
  return request.post('/api/batch/import-items', { items })
}

// 批量出入库
export const batchTransaction = (data) => {
  return request.post('/api/batch/batch-transaction', data)
}

// 批量修改分类
export const batchUpdateCategory = (item_ids, category_id) => {
  return request.put('/api/batch/update-category', { item_ids, category_id })
}

// 获取导入模板
export const getImportTemplate = () => {
  return request.get('/api/batch/import-template')
}
