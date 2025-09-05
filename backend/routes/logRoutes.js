const express = require('express')
const router = express.Router()
const db = require('../config/db')

// 获取操作日志列表
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      user_name, 
      operation_type, 
      module, 
      start_date, 
      end_date 
    } = req.query
    
    let whereClause = '1=1'
    const params = []
    
    // 构建查询条件
    if (user_name) {
      whereClause += ' AND user_name LIKE ?'
      params.push(`%${user_name}%`)
    }
    
    if (operation_type) {
      whereClause += ' AND operation_type = ?'
      params.push(operation_type)
    }
    
    if (module) {
      whereClause += ' AND module = ?'
      params.push(module)
    }
    
    if (start_date) {
      whereClause += ' AND DATE(created_at) >= ?'
      params.push(start_date)
    }
    
    if (end_date) {
      whereClause += ' AND DATE(created_at) <= ?'
      params.push(end_date)
    }
    
    // 计算偏移量
    const offset = (page - 1) * limit
    
    // 获取总数
    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total FROM operation_logs WHERE ${whereClause}`,
      params
    )
    const total = countResult[0].total
    
    // 获取日志列表
    // 注意：MySQL的LIMIT和OFFSET不能使用参数绑定，需要直接拼接
    const limitValue = parseInt(limit)
    const offsetValue = parseInt(offset)

    const [rows] = await db.execute(
      `SELECT * FROM operation_logs WHERE ${whereClause} ORDER BY created_at DESC LIMIT ${limitValue} OFFSET ${offsetValue}`,
      params
    )
    
    res.json({
      success: true,
      data: {
        logs: rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    })
  } catch (error) {
    console.error('获取操作日志错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取操作统计
router.get('/statistics', async (req, res) => {
  try {
    // 今日操作统计
    const [todayStats] = await db.execute(`
      SELECT 
        operation_type,
        COUNT(*) as count
      FROM operation_logs 
      WHERE DATE(created_at) = CURDATE()
      GROUP BY operation_type
    `)
    
    // 最近7天操作趋势
    const [weeklyTrend] = await db.execute(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM operation_logs 
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `)
    
    // 用户操作排行
    const [userRanking] = await db.execute(`
      SELECT 
        user_name,
        COUNT(*) as operation_count
      FROM operation_logs 
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
      GROUP BY user_name
      ORDER BY operation_count DESC
      LIMIT 10
    `)
    
    // 模块操作统计
    const [moduleStats] = await db.execute(`
      SELECT 
        module,
        COUNT(*) as count
      FROM operation_logs 
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
      GROUP BY module
      ORDER BY count DESC
    `)
    
    res.json({
      success: true,
      data: {
        todayStats,
        weeklyTrend,
        userRanking,
        moduleStats
      }
    })
  } catch (error) {
    console.error('获取操作统计错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 记录操作日志
router.post('/', async (req, res) => {
  try {
    const {
      user_name,
      operation_type,
      module,
      target_id,
      target_name,
      old_data,
      new_data,
      description,
      ip_address,
      user_agent
    } = req.body
    
    await db.execute(`
      INSERT INTO operation_logs 
      (user_name, operation_type, module, target_id, target_name, old_data, new_data, description, ip_address, user_agent)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      user_name,
      operation_type,
      module,
      target_id || null,
      target_name || null,
      old_data ? JSON.stringify(old_data) : null,
      new_data ? JSON.stringify(new_data) : null,
      description || null,
      ip_address || null,
      user_agent || null
    ])
    
    res.json({ success: true, message: '日志记录成功' })
  } catch (error) {
    console.error('记录操作日志错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取单个日志详情
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM operation_logs WHERE id = ?',
      [req.params.id]
    )
    
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: '日志不存在' })
    }
    
    const log = rows[0]
    
    // 解析JSON数据
    if (log.old_data) {
      try {
        log.old_data = JSON.parse(log.old_data)
      } catch (e) {
        log.old_data = null
      }
    }
    
    if (log.new_data) {
      try {
        log.new_data = JSON.parse(log.new_data)
      } catch (e) {
        log.new_data = null
      }
    }
    
    res.json({ success: true, data: log })
  } catch (error) {
    console.error('获取日志详情错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 批量删除日志（清理旧日志）
router.delete('/cleanup', async (req, res) => {
  try {
    const { days = 90 } = req.body
    
    const [result] = await db.execute(
      'DELETE FROM operation_logs WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)',
      [days]
    )
    
    res.json({
      success: true,
      message: `清理完成，删除了 ${result.affectedRows} 条日志记录`
    })
  } catch (error) {
    console.error('清理日志错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

module.exports = router
