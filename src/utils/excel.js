import * as XLSX from 'xlsx'

// 读取Excel文件
export const readExcelFile = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        
        // 读取第一个工作表
        const firstSheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[firstSheetName]
        
        // 转换为JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
        
        resolve({
          sheetNames: workbook.SheetNames,
          data: jsonData
        })
      } catch (error) {
        reject(error)
      }
    }
    
    reader.onerror = () => {
      reject(new Error('文件读取失败'))
    }
    
    reader.readAsArrayBuffer(file)
  })
}

// 将数据转换为物品格式
export const convertToItems = (data, categoryMap = {}) => {
  if (!data || data.length < 2) {
    throw new Error('Excel文件数据不足')
  }
  
  const headers = data[0]
  const rows = data.slice(1)
  
  // 查找列索引
  const getColumnIndex = (columnName) => {
    const variations = {
      'name': ['物品名称', '名称', 'name', '物品'],
      'description': ['描述', '说明', 'description', '备注'],
      'category': ['分类', 'category', '分类名称'],
      'category_id': ['分类ID', 'category_id', '分类编号'],
      'quantity': ['数量', '库存', 'quantity', '库存数量'],
      'min_stock': ['最低库存', 'min_stock', '预警库存', '最小库存'],
      'location': ['位置', '存放位置', 'location', '地点']
    }
    
    for (let i = 0; i < headers.length; i++) {
      const header = String(headers[i]).trim()
      if (variations[columnName] && variations[columnName].includes(header)) {
        return i
      }
    }
    return -1
  }
  
  const nameIndex = getColumnIndex('name')
  const descIndex = getColumnIndex('description')
  const categoryIndex = getColumnIndex('category')
  const categoryIdIndex = getColumnIndex('category_id')
  const quantityIndex = getColumnIndex('quantity')
  const minStockIndex = getColumnIndex('min_stock')
  const locationIndex = getColumnIndex('location')
  
  if (nameIndex === -1) {
    throw new Error('未找到物品名称列，请确保Excel中包含"物品名称"或"name"列')
  }
  
  const items = []
  
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    
    // 跳过空行
    if (!row || row.length === 0 || !row[nameIndex]) {
      continue
    }
    
    const item = {
      name: String(row[nameIndex] || '').trim(),
      description: descIndex !== -1 ? String(row[descIndex] || '').trim() : '',
      quantity: quantityIndex !== -1 ? parseInt(row[quantityIndex]) || 0 : 0,
      min_stock: minStockIndex !== -1 ? parseInt(row[minStockIndex]) || 0 : 0,
      location: locationIndex !== -1 ? String(row[locationIndex] || '').trim() : ''
    }
    
    // 处理分类
    if (categoryIdIndex !== -1 && row[categoryIdIndex]) {
      item.category_id = parseInt(row[categoryIdIndex])
    } else if (categoryIndex !== -1 && row[categoryIndex]) {
      const categoryName = String(row[categoryIndex]).trim()
      item.category_id = categoryMap[categoryName] || null
    }
    
    if (item.name) {
      items.push(item)
    }
  }
  
  return items
}

// 导出Excel模板
export const exportTemplate = (categories = []) => {
  const templateData = [
    ['物品名称', '描述', '分类ID', '数量', '最低库存', '存放位置'],
    ['示例物品1', '这是一个示例物品', categories.length > 0 ? categories[0].id : 1, 100, 10, 'A区-01'],
    ['示例物品2', '这是另一个示例物品', categories.length > 1 ? categories[1].id : 2, 50, 5, 'B区-02']
  ]
  
  // 添加分类说明
  if (categories.length > 0) {
    templateData.push([])
    templateData.push(['分类对照表:'])
    categories.forEach(cat => {
      templateData.push([`分类ID: ${cat.id}`, `分类名称: ${cat.name}`])
    })
  }
  
  const worksheet = XLSX.utils.aoa_to_sheet(templateData)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, '物品导入模板')
  
  // 下载文件
  XLSX.writeFile(workbook, '物品导入模板.xlsx')
}

// 导出批量出入库模板
export const exportBatchTransactionTemplate = (items = []) => {
  const templateData = [
    ['物品ID', '物品名称', '数量'],
    ...items.slice(0, 5).map(item => [item.id, item.name, 10])
  ]
  
  // 添加物品说明
  if (items.length > 0) {
    templateData.push([])
    templateData.push(['物品对照表:'])
    items.forEach(item => {
      templateData.push([`物品ID: ${item.id}`, `物品名称: ${item.name}`, `当前库存: ${item.quantity}`])
    })
  }
  
  const worksheet = XLSX.utils.aoa_to_sheet(templateData)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, '批量出入库模板')
  
  XLSX.writeFile(workbook, '批量出入库模板.xlsx')
}

// 将批量出入库数据转换为标准格式
export const convertToBatchTransaction = (data) => {
  if (!data || data.length < 2) {
    throw new Error('Excel文件数据不足')
  }

  const headers = data[0]
  const rows = data.slice(1)

  // 查找列索引
  const getColumnIndex = (columnName) => {
    const variations = {
      'item_id': ['物品ID', 'item_id', 'ID', '编号'],
      'quantity': ['数量', 'quantity', '出入库数量']
    }

    for (let i = 0; i < headers.length; i++) {
      const header = String(headers[i]).trim()
      if (variations[columnName] && variations[columnName].includes(header)) {
        return i
      }
    }
    return -1
  }

  const itemIdIndex = getColumnIndex('item_id')
  const quantityIndex = getColumnIndex('quantity')

  if (itemIdIndex === -1 || quantityIndex === -1) {
    throw new Error('未找到必要的列，请确保Excel中包含"物品ID"和"数量"列')
  }

  const items = []

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]

    // 跳过空行
    if (!row || row.length === 0 || !row[itemIdIndex] || !row[quantityIndex]) {
      continue
    }

    const item = {
      item_id: parseInt(row[itemIdIndex]),
      quantity: parseInt(row[quantityIndex])
    }

    if (item.item_id && item.quantity > 0) {
      items.push(item)
    }
  }

  return items
}

// ==================== 数据导出功能 ====================

// 导出物品数据
export const exportItems = (items = [], filename = '物品清单') => {
  if (!items || items.length === 0) {
    throw new Error('没有可导出的数据')
  }

  const headers = ['物品ID', '物品名称', '描述', '分类', '当前库存', '最低库存', '存放位置', '创建时间', '更新时间']

  const data = [
    headers,
    ...items.map(item => [
      item.id || '',
      item.name || '',
      item.description || '',
      item.category_name || '',
      item.quantity || 0,
      item.min_stock || 0,
      item.location || '',
      item.created_at ? new Date(item.created_at).toLocaleString() : '',
      item.updated_at ? new Date(item.updated_at).toLocaleString() : ''
    ])
  ]

  const worksheet = XLSX.utils.aoa_to_sheet(data)

  // 设置列宽
  const colWidths = [
    { wch: 8 },   // 物品ID
    { wch: 20 },  // 物品名称
    { wch: 30 },  // 描述
    { wch: 15 },  // 分类
    { wch: 10 },  // 当前库存
    { wch: 10 },  // 最低库存
    { wch: 15 },  // 存放位置
    { wch: 20 },  // 创建时间
    { wch: 20 }   // 更新时间
  ]
  worksheet['!cols'] = colWidths

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, '物品清单')

  XLSX.writeFile(workbook, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`)
}

// 导出出入库记录
export const exportTransactions = (transactions = [], filename = '出入库记录') => {
  if (!transactions || transactions.length === 0) {
    throw new Error('没有可导出的数据')
  }

  const headers = ['记录ID', '物品名称', '操作类型', '数量', '操作人', '备注', '操作时间']

  const data = [
    headers,
    ...transactions.map(transaction => [
      transaction.id || '',
      transaction.item_name || '',
      transaction.type === 'IN' ? '入库' : '出库',
      transaction.quantity || 0,
      transaction.operator || '',
      transaction.notes || '',
      transaction.created_at ? new Date(transaction.created_at).toLocaleString() : ''
    ])
  ]

  const worksheet = XLSX.utils.aoa_to_sheet(data)

  // 设置列宽
  const colWidths = [
    { wch: 8 },   // 记录ID
    { wch: 20 },  // 物品名称
    { wch: 10 },  // 操作类型
    { wch: 8 },   // 数量
    { wch: 15 },  // 操作人
    { wch: 30 },  // 备注
    { wch: 20 }   // 操作时间
  ]
  worksheet['!cols'] = colWidths

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, '出入库记录')

  XLSX.writeFile(workbook, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`)
}

// 导出库存报表
export const exportStockReport = (items = [], filename = '库存报表') => {
  if (!items || items.length === 0) {
    throw new Error('没有可导出的数据')
  }

  const headers = ['物品名称', '分类', '当前库存', '最低库存', '库存状态', '存放位置', '库存价值预估']

  const data = [
    headers,
    ...items.map(item => {
      const stockStatus = item.quantity <= item.min_stock ? '库存不足' :
                         item.quantity <= item.min_stock * 1.5 ? '库存预警' : '库存正常'

      return [
        item.name || '',
        item.category_name || '',
        item.quantity || 0,
        item.min_stock || 0,
        stockStatus,
        item.location || '',
        '' // 库存价值预估，可以后续添加价格字段后计算
      ]
    })
  ]

  const worksheet = XLSX.utils.aoa_to_sheet(data)

  // 设置列宽
  const colWidths = [
    { wch: 20 },  // 物品名称
    { wch: 15 },  // 分类
    { wch: 10 },  // 当前库存
    { wch: 10 },  // 最低库存
    { wch: 12 },  // 库存状态
    { wch: 15 },  // 存放位置
    { wch: 15 }   // 库存价值预估
  ]
  worksheet['!cols'] = colWidths

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, '库存报表')

  XLSX.writeFile(workbook, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`)
}

// 导出统计分析报表
export const exportStatisticsReport = (data = {}, filename = '统计分析报表') => {
  const workbook = XLSX.utils.book_new()

  // 概览数据工作表
  if (data.overview) {
    const overviewData = [
      ['统计项目', '数值'],
      ['物品总数', data.overview.totalItems || 0],
      ['分类总数', data.overview.totalCategories || 0],
      ['库存总量', data.overview.totalStock || 0],
      ['库存不足物品数', data.overview.lowStockItems || 0]
    ]

    const overviewSheet = XLSX.utils.aoa_to_sheet(overviewData)
    overviewSheet['!cols'] = [{ wch: 20 }, { wch: 15 }]
    XLSX.utils.book_append_sheet(workbook, overviewSheet, '概览统计')
  }

  // 分类分布工作表
  if (data.categoryDistribution && data.categoryDistribution.length > 0) {
    const categoryHeaders = ['分类名称', '物品数量', '库存总量', '占比']
    const categoryData = [
      categoryHeaders,
      ...data.categoryDistribution.map(item => [
        item.category_name || '',
        item.item_count || 0,
        item.total_quantity || 0,
        item.percentage ? `${item.percentage}%` : ''
      ])
    ]

    const categorySheet = XLSX.utils.aoa_to_sheet(categoryData)
    categorySheet['!cols'] = [{ wch: 15 }, { wch: 10 }, { wch: 10 }, { wch: 10 }]
    XLSX.utils.book_append_sheet(workbook, categorySheet, '分类分布')
  }

  // 热门物品工作表
  if (data.popularItems && data.popularItems.length > 0) {
    const popularHeaders = ['物品名称', '交易次数', '入库总量', '出库总量', '当前库存', '周转率']
    const popularData = [
      popularHeaders,
      ...data.popularItems.map(item => [
        item.item_name || '',
        item.transaction_count || 0,
        item.total_in || 0,
        item.total_out || 0,
        item.current_stock || 0,
        item.turnover_rate || ''
      ])
    ]

    const popularSheet = XLSX.utils.aoa_to_sheet(popularData)
    popularSheet['!cols'] = [{ wch: 20 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }]
    XLSX.utils.book_append_sheet(workbook, popularSheet, '热门物品')
  }

  XLSX.writeFile(workbook, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`)
}

// 导出ABC分析报表
export const exportAbcAnalysis = (abcData = [], filename = 'ABC分析报表') => {
  if (!abcData || abcData.length === 0) {
    throw new Error('没有可导出的数据')
  }

  const headers = ['物品名称', '出库总量', '累计占比', 'ABC分类', '当前库存', '建议策略']

  const data = [
    headers,
    ...abcData.map(item => {
      let strategy = ''
      switch (item.abc_category) {
        case 'A':
          strategy = '重点管理，严格控制库存'
          break
        case 'B':
          strategy = '一般管理，定期检查'
          break
        case 'C':
          strategy = '简单管理，批量处理'
          break
      }

      return [
        item.item_name || '',
        item.total_out || 0,
        item.cumulative_percent ? `${item.cumulative_percent}%` : '',
        item.abc_category || '',
        item.current_stock || 0,
        strategy
      ]
    })
  ]

  const worksheet = XLSX.utils.aoa_to_sheet(data)

  // 设置列宽
  const colWidths = [
    { wch: 20 },  // 物品名称
    { wch: 10 },  // 出库总量
    { wch: 10 },  // 累计占比
    { wch: 10 },  // ABC分类
    { wch: 10 },  // 当前库存
    { wch: 25 }   // 建议策略
  ]
  worksheet['!cols'] = colWidths

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'ABC分析')

  XLSX.writeFile(workbook, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`)
}
