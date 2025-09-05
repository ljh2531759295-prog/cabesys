const db = require('../config/db')

// 操作日志记录中间件
const logOperation = async (logData) => {
  try {
    await db.execute(`
      INSERT INTO operation_logs 
      (user_name, operation_type, module, target_id, target_name, old_data, new_data, description, ip_address, user_agent)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      logData.user_name || 'system',
      logData.operation_type,
      logData.module,
      logData.target_id || null,
      logData.target_name || null,
      logData.old_data ? JSON.stringify(logData.old_data) : null,
      logData.new_data ? JSON.stringify(logData.new_data) : null,
      logData.description || null,
      logData.ip_address || null,
      logData.user_agent || null
    ])
  } catch (error) {
    console.error('记录操作日志失败:', error)
  }
}

// 获取客户端IP地址
const getClientIP = (req) => {
  return req.headers['x-forwarded-for'] || 
         req.connection.remoteAddress || 
         req.socket.remoteAddress ||
         (req.connection.socket ? req.connection.socket.remoteAddress : null)
}

// 创建日志记录函数
const createLog = (req, operation_type, module, options = {}) => {
  const logData = {
    user_name: req.body.operator || req.query.operator || 'anonymous',
    operation_type,
    module,
    target_id: options.target_id,
    target_name: options.target_name,
    old_data: options.old_data,
    new_data: options.new_data,
    description: options.description,
    ip_address: getClientIP(req),
    user_agent: req.headers['user-agent']
  }
  
  // 异步记录日志，不阻塞主流程
  setImmediate(() => {
    logOperation(logData)
  })
}

// 物品操作日志中间件
const logItemOperation = (operation_type) => {
  return async (req, res, next) => {
    const originalSend = res.send
    
    res.send = function(data) {
      try {
        const responseData = typeof data === 'string' ? JSON.parse(data) : data
        
        if (responseData.success) {
          let logOptions = {}
          
          switch (operation_type) {
            case 'CREATE':
              logOptions = {
                target_id: responseData.data?.id,
                target_name: req.body.name,
                new_data: req.body,
                description: `创建物品: ${req.body.name}`
              }
              break
              
            case 'UPDATE':
              logOptions = {
                target_id: req.params.id,
                target_name: req.body.name,
                new_data: req.body,
                description: `更新物品: ${req.body.name}`
              }
              break
              
            case 'DELETE':
              logOptions = {
                target_id: req.params.id,
                description: `删除物品 ID: ${req.params.id}`
              }
              break
          }
          
          createLog(req, operation_type, 'items', logOptions)
        }
      } catch (error) {
        console.error('日志记录中间件错误:', error)
      }
      
      originalSend.call(this, data)
    }
    
    next()
  }
}

// 交易操作日志中间件
const logTransactionOperation = (operation_type) => {
  return async (req, res, next) => {
    const originalSend = res.send
    
    res.send = function(data) {
      try {
        const responseData = typeof data === 'string' ? JSON.parse(data) : data
        
        if (responseData.success) {
          let logOptions = {}
          
          switch (operation_type) {
            case 'CREATE':
              const transactionType = req.path.includes('/in') ? '入库' : '出库'
              logOptions = {
                target_id: req.body.item_id,
                new_data: req.body,
                description: `${transactionType}操作: 物品ID ${req.body.item_id}, 数量 ${req.body.quantity}`
              }
              break
              
            case 'BATCH_TRANSACTION':
              const batchType = req.body.type === 'IN' ? '批量入库' : '批量出库'
              logOptions = {
                new_data: {
                  type: req.body.type,
                  items_count: req.body.items?.length || 0,
                  operator: req.body.operator
                },
                description: `${batchType}: ${req.body.items?.length || 0} 个物品`
              }
              break
              
            case 'DELETE':
              logOptions = {
                target_id: req.params.id,
                description: `删除交易记录 ID: ${req.params.id}`
              }
              break
          }
          
          createLog(req, operation_type, 'transactions', logOptions)
        }
      } catch (error) {
        console.error('交易日志记录错误:', error)
      }
      
      originalSend.call(this, data)
    }
    
    next()
  }
}

// 分类操作日志中间件
const logCategoryOperation = (operation_type) => {
  return async (req, res, next) => {
    const originalSend = res.send
    
    res.send = function(data) {
      try {
        const responseData = typeof data === 'string' ? JSON.parse(data) : data
        
        if (responseData.success) {
          let logOptions = {}
          
          switch (operation_type) {
            case 'CREATE':
              logOptions = {
                target_id: responseData.data?.id,
                target_name: req.body.name,
                new_data: req.body,
                description: `创建分类: ${req.body.name}`
              }
              break
              
            case 'UPDATE':
              logOptions = {
                target_id: req.params.id,
                target_name: req.body.name,
                new_data: req.body,
                description: `更新分类: ${req.body.name}`
              }
              break
              
            case 'DELETE':
              logOptions = {
                target_id: req.params.id,
                description: `删除分类 ID: ${req.params.id}`
              }
              break
          }
          
          createLog(req, operation_type, 'categories', logOptions)
        }
      } catch (error) {
        console.error('分类日志记录错误:', error)
      }
      
      originalSend.call(this, data)
    }
    
    next()
  }
}

// 批量操作日志中间件
const logBatchOperation = (operation_type) => {
  return async (req, res, next) => {
    const originalSend = res.send
    
    res.send = function(data) {
      try {
        const responseData = typeof data === 'string' ? JSON.parse(data) : data
        
        if (responseData.success) {
          let logOptions = {}
          
          switch (operation_type) {
            case 'BATCH_IMPORT':
              logOptions = {
                new_data: {
                  items_count: req.body.items?.length || 0,
                  success_count: responseData.data?.success || 0,
                  failed_count: responseData.data?.failed || 0
                },
                description: `批量导入物品: 总数 ${req.body.items?.length || 0}, 成功 ${responseData.data?.success || 0}, 失败 ${responseData.data?.failed || 0}`
              }
              break
          }
          
          createLog(req, operation_type, 'batch', logOptions)
        }
      } catch (error) {
        console.error('批量操作日志记录错误:', error)
      }
      
      originalSend.call(this, data)
    }
    
    next()
  }
}

module.exports = {
  logOperation,
  createLog,
  logItemOperation,
  logTransactionOperation,
  logCategoryOperation,
  logBatchOperation
}
