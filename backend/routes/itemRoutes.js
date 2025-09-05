const express = require('express')
const router = express.Router()
const db = require('../config/db')
const { logItemOperation } = require('../middleware/logMiddleware')

// 获取所有物品
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT i.*, c.name as category_name 
      FROM items i 
      LEFT JOIN categories c ON i.category_id = c.id 
      ORDER BY i.created_at DESC
    `)
    res.json({ success: true, data: rows })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取单个物品
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT i.*, c.name as category_name 
      FROM items i 
      LEFT JOIN categories c ON i.category_id = c.id 
      WHERE i.id = ?
    `, [req.params.id])
    
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: '物品不存在' })
    }
    
    res.json({ success: true, data: rows[0] })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 创建新物品
router.post('/', logItemOperation('CREATE'), async (req, res) => {
  try {
    const { name, description, category_id, quantity, min_stock, location } = req.body
    const [result] = await db.execute(
      'INSERT INTO items (name, description, category_id, quantity, min_stock, location) VALUES (?, ?, ?, ?, ?, ?)',
      [name, description, category_id, quantity || 0, min_stock || 0, location]
    )
    res.json({ success: true, data: { id: result.insertId, ...req.body } })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 更新物品
router.put('/:id', logItemOperation('UPDATE'), async (req, res) => {
  try {
    const { name, description, category_id, quantity, min_stock, location } = req.body
    await db.execute(
      'UPDATE items SET name=?, description=?, category_id=?, quantity=?, min_stock=?, location=? WHERE id=?',
      [name, description, category_id, quantity, min_stock || 0, location, req.params.id]
    )

    // 检查并创建预警
    const alertRoutes = require('./alertRoutes')
    await alertRoutes.checkAndCreateAlert(req.params.id)

    res.json({ success: true, data: { id: req.params.id, ...req.body } })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 删除物品（检查是否有相关交易记录）
router.delete('/:id', logItemOperation('DELETE'), async (req, res) => {
  try {
    // 检查是否有相关的交易记录
    const [transactions] = await db.execute('SELECT COUNT(*) as count FROM transactions WHERE item_id = ?', [req.params.id])
    if (transactions[0].count > 0) {
      return res.status(400).json({ success: false, message: '该物品有相关交易记录，无法删除' })
    }

    await db.execute('DELETE FROM items WHERE id = ?', [req.params.id])
    res.json({ success: true, message: '物品删除成功' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

module.exports = router