const express = require('express')
const router = express.Router()
const db = require('../config/db')
const { logTransactionOperation } = require('../middleware/logMiddleware')

// 获取所有出入库记录
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT t.*, i.name as item_name
      FROM transactions t
      LEFT JOIN items i ON t.item_id = i.id
      ORDER BY t.created_at DESC
    `)
    res.json({ success: true, data: rows })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 入库操作
router.post('/in', logTransactionOperation('CREATE'), async (req, res) => {
  try {
    const { item_id, quantity, operator, notes } = req.body
    console.log('入库请求数据:', { item_id, quantity, operator, notes })

    // 验证必要参数
    if (!item_id || !quantity) {
      return res.status(400).json({ success: false, message: '缺少必要参数' })
    }

    // 插入入库记录
    await db.execute(
      'INSERT INTO transactions (item_id, type, quantity, operator, notes) VALUES (?, ?, ?, ?, ?)',
      [item_id, 'IN', quantity, operator, notes]
    )

    // 更新物品库存
    await db.execute(
      'UPDATE items SET quantity = quantity + ? WHERE id = ?',
      [quantity, item_id]
    )

    // 检查并创建预警
    const alertRoutes = require('./alertRoutes')
    await alertRoutes.checkAndCreateAlert(item_id)

    res.json({ success: true, message: '入库成功' })
  } catch (error) {
    console.error('入库操作错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 出库操作
router.post('/out', logTransactionOperation('CREATE'), async (req, res) => {
  try {
    const { item_id, quantity, operator, notes } = req.body
    console.log('出库请求数据:', { item_id, quantity, operator, notes })

    // 验证必要参数
    if (!item_id || !quantity) {
      return res.status(400).json({ success: false, message: '缺少必要参数' })
    }

    // 检查库存是否足够
    const [items] = await db.execute('SELECT quantity FROM items WHERE id = ?', [item_id])
    if (items.length === 0) {
      return res.status(404).json({ success: false, message: '物品不存在' })
    }

    if (items[0].quantity < quantity) {
      return res.status(400).json({ success: false, message: '库存不足' })
    }

    // 插入出库记录
    await db.execute(
      'INSERT INTO transactions (item_id, type, quantity, operator, notes) VALUES (?, ?, ?, ?, ?)',
      [item_id, 'OUT', quantity, operator, notes]
    )

    // 更新物品库存
    await db.execute(
      'UPDATE items SET quantity = quantity - ? WHERE id = ?',
      [quantity, item_id]
    )

    // 检查并创建预警
    const alertRoutes = require('./alertRoutes')
    await alertRoutes.checkAndCreateAlert(item_id)

    res.json({ success: true, message: '出库成功' })
  } catch (error) {
    console.error('出库操作错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取单个出入库记录
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT t.*, i.name as item_name 
      FROM transactions t 
      LEFT JOIN items i ON t.item_id = i.id 
      WHERE t.id = ?
    `, [req.params.id])
    
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: '记录不存在' })
    }
    
    res.json({ success: true, data: rows[0] })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 更新出入库记录（只能更新备注和操作人）
router.put('/:id', async (req, res) => {
  try {
    const { operator, notes } = req.body
    await db.execute(
      'UPDATE transactions SET operator=?, notes=? WHERE id=?',
      [operator, notes, req.params.id]
    )
    res.json({ success: true, message: '记录更新成功' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 删除出入库记录（需要回滚库存）
router.delete('/:id', async (req, res) => {
  try {
    // 获取记录信息
    const [records] = await db.execute('SELECT * FROM transactions WHERE id = ?', [req.params.id])
    if (records.length === 0) {
      return res.status(404).json({ success: false, message: '记录不存在' })
    }

    const record = records[0]

    // 回滚库存
    if (record.type === 'IN') {
      // 如果是入库记录，删除时要减少库存
      await db.execute(
        'UPDATE items SET quantity = quantity - ? WHERE id = ?',
        [record.quantity, record.item_id]
      )
    } else {
      // 如果是出库记录，删除时要增加库存
      await db.execute(
        'UPDATE items SET quantity = quantity + ? WHERE id = ?',
        [record.quantity, record.item_id]
      )
    }

    // 删除记录
    await db.execute('DELETE FROM transactions WHERE id = ?', [req.params.id])

    res.json({ success: true, message: '记录删除成功，库存已回滚' })
  } catch (error) {
    console.error('删除记录错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

module.exports = router