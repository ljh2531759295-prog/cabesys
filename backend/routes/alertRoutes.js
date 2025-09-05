const express = require('express')
const router = express.Router()
const db = require('../config/db')

// 获取所有预警记录
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT a.*, i.name as item_name, i.location, c.name as category_name
      FROM stock_alerts a
      LEFT JOIN items i ON a.item_id = i.id
      LEFT JOIN categories c ON i.category_id = c.id
      ORDER BY a.created_at DESC
    `)
    res.json({ success: true, data: rows })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取未解决的预警记录
router.get('/unresolved', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT a.*, i.name as item_name, i.location, c.name as category_name
      FROM stock_alerts a
      LEFT JOIN items i ON a.item_id = i.id
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE a.is_resolved = FALSE
      ORDER BY a.created_at DESC
    `)
    res.json({ success: true, data: rows })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取低库存物品列表
router.get('/low-stock', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT i.*, c.name as category_name,
             CASE 
               WHEN i.quantity = 0 THEN 'OUT_OF_STOCK'
               WHEN i.quantity <= i.min_stock THEN 'LOW_STOCK'
               ELSE 'NORMAL'
             END as stock_status
      FROM items i
      LEFT JOIN categories c ON i.category_id = c.id
      WHERE i.quantity <= i.min_stock
      ORDER BY i.quantity ASC
    `)
    res.json({ success: true, data: rows })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 创建预警记录
router.post('/', async (req, res) => {
  try {
    const { item_id, alert_type, current_quantity, min_stock } = req.body
    
    // 检查是否已存在未解决的相同预警
    const [existing] = await db.execute(
      'SELECT id FROM stock_alerts WHERE item_id = ? AND alert_type = ? AND is_resolved = FALSE',
      [item_id, alert_type]
    )
    
    if (existing.length > 0) {
      return res.json({ success: true, message: '预警已存在' })
    }
    
    const [result] = await db.execute(
      'INSERT INTO stock_alerts (item_id, alert_type, current_quantity, min_stock) VALUES (?, ?, ?, ?)',
      [item_id, alert_type, current_quantity, min_stock]
    )
    
    res.json({ success: true, data: { id: result.insertId } })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 解决预警
router.put('/:id/resolve', async (req, res) => {
  try {
    await db.execute(
      'UPDATE stock_alerts SET is_resolved = TRUE, resolved_at = NOW() WHERE id = ?',
      [req.params.id]
    )
    res.json({ success: true, message: '预警已解决' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 批量解决预警
router.put('/resolve-batch', async (req, res) => {
  try {
    const { item_id } = req.body
    await db.execute(
      'UPDATE stock_alerts SET is_resolved = TRUE, resolved_at = NOW() WHERE item_id = ? AND is_resolved = FALSE',
      [item_id]
    )
    res.json({ success: true, message: '相关预警已解决' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 检查并创建预警的工具函数
const checkAndCreateAlert = async (item_id) => {
  try {
    // 获取物品信息
    const [items] = await db.execute('SELECT * FROM items WHERE id = ?', [item_id])
    if (items.length === 0) return
    
    const item = items[0]
    let alertType = null
    
    if (item.quantity === 0) {
      alertType = 'OUT_OF_STOCK'
    } else if (item.quantity <= item.min_stock) {
      alertType = 'LOW_STOCK'
    }
    
    if (alertType) {
      // 检查是否已存在未解决的预警
      const [existing] = await db.execute(
        'SELECT id FROM stock_alerts WHERE item_id = ? AND alert_type = ? AND is_resolved = FALSE',
        [item_id, alertType]
      )
      
      if (existing.length === 0) {
        await db.execute(
          'INSERT INTO stock_alerts (item_id, alert_type, current_quantity, min_stock) VALUES (?, ?, ?, ?)',
          [item_id, alertType, item.quantity, item.min_stock]
        )
      }
    } else {
      // 如果库存恢复正常，解决相关预警
      await db.execute(
        'UPDATE stock_alerts SET is_resolved = TRUE, resolved_at = NOW() WHERE item_id = ? AND is_resolved = FALSE',
        [item_id]
      )
    }
  } catch (error) {
    console.error('检查预警失败:', error)
  }
}

// 导出工具函数供其他路由使用
router.checkAndCreateAlert = checkAndCreateAlert

module.exports = router
