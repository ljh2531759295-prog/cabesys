const express = require('express')
const router = express.Router()
const db = require('../config/db')
const { logBatchOperation, logTransactionOperation } = require('../middleware/logMiddleware')

// 批量导入物品
router.post('/import-items', logBatchOperation('BATCH_IMPORT'), async (req, res) => {
  try {
    const { items } = req.body
    console.log('批量导入物品:', items.length, '个')
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: '没有有效的物品数据' })
    }

    const results = {
      success: 0,
      failed: 0,
      errors: []
    }

    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      try {
        // 验证必要字段
        if (!item.name) {
          results.failed++
          results.errors.push(`第${i + 1}行: 物品名称不能为空`)
          continue
        }

        // 插入物品
        await db.execute(
          'INSERT INTO items (name, description, category_id, quantity, min_stock, location) VALUES (?, ?, ?, ?, ?, ?)',
          [
            item.name,
            item.description || '',
            item.category_id || null,
            parseInt(item.quantity) || 0,
            parseInt(item.min_stock) || 0,
            item.location || ''
          ]
        )
        results.success++
      } catch (error) {
        results.failed++
        results.errors.push(`第${i + 1}行: ${error.message}`)
      }
    }

    res.json({
      success: true,
      message: `导入完成: 成功${results.success}个，失败${results.failed}个`,
      data: results
    })
  } catch (error) {
    console.error('批量导入错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 批量出入库
router.post('/batch-transaction', logTransactionOperation('BATCH_TRANSACTION'), async (req, res) => {
  try {
    const { type, items, operator, notes } = req.body
    console.log('批量出入库:', type, items.length, '个物品')
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: '没有有效的物品数据' })
    }

    if (!['IN', 'OUT'].includes(type)) {
      return res.status(400).json({ success: false, message: '无效的操作类型' })
    }

    const results = {
      success: 0,
      failed: 0,
      errors: []
    }

    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      try {
        const { item_id, quantity } = item
        
        if (!item_id || !quantity || quantity <= 0) {
          results.failed++
          results.errors.push(`第${i + 1}行: 物品ID和数量不能为空且必须大于0`)
          continue
        }

        // 如果是出库，检查库存
        if (type === 'OUT') {
          const [stockCheck] = await db.execute('SELECT quantity FROM items WHERE id = ?', [item_id])
          if (stockCheck.length === 0) {
            results.failed++
            results.errors.push(`第${i + 1}行: 物品不存在`)
            continue
          }
          if (stockCheck[0].quantity < quantity) {
            results.failed++
            results.errors.push(`第${i + 1}行: 库存不足，当前库存${stockCheck[0].quantity}`)
            continue
          }
        }

        // 插入交易记录
        await db.execute(
          'INSERT INTO transactions (item_id, type, quantity, operator, notes) VALUES (?, ?, ?, ?, ?)',
          [item_id, type, quantity, operator, notes || `批量${type === 'IN' ? '入库' : '出库'}`]
        )

        // 更新库存
        if (type === 'IN') {
          await db.execute(
            'UPDATE items SET quantity = quantity + ? WHERE id = ?',
            [quantity, item_id]
          )
        } else {
          await db.execute(
            'UPDATE items SET quantity = quantity - ? WHERE id = ?',
            [quantity, item_id]
          )
        }

        // 检查并创建预警
        const alertRoutes = require('./alertRoutes')
        await alertRoutes.checkAndCreateAlert(item_id)

        results.success++
      } catch (error) {
        results.failed++
        results.errors.push(`第${i + 1}行: ${error.message}`)
      }
    }

    res.json({
      success: true,
      message: `批量${type === 'IN' ? '入库' : '出库'}完成: 成功${results.success}个，失败${results.failed}个`,
      data: results
    })
  } catch (error) {
    console.error('批量出入库错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 批量修改分类
router.put('/update-category', async (req, res) => {
  try {
    const { item_ids, category_id } = req.body
    console.log('批量修改分类:', item_ids.length, '个物品到分类', category_id)
    
    if (!item_ids || !Array.isArray(item_ids) || item_ids.length === 0) {
      return res.status(400).json({ success: false, message: '没有选择物品' })
    }

    // 验证分类是否存在
    if (category_id) {
      const [categoryCheck] = await db.execute('SELECT id FROM categories WHERE id = ?', [category_id])
      if (categoryCheck.length === 0) {
        return res.status(400).json({ success: false, message: '分类不存在' })
      }
    }

    const results = {
      success: 0,
      failed: 0,
      errors: []
    }

    for (let i = 0; i < item_ids.length; i++) {
      const item_id = item_ids[i]
      try {
        // 检查物品是否存在
        const [itemCheck] = await db.execute('SELECT id FROM items WHERE id = ?', [item_id])
        if (itemCheck.length === 0) {
          results.failed++
          results.errors.push(`物品ID ${item_id}: 物品不存在`)
          continue
        }

        // 更新分类
        await db.execute(
          'UPDATE items SET category_id = ? WHERE id = ?',
          [category_id || null, item_id]
        )
        results.success++
      } catch (error) {
        results.failed++
        results.errors.push(`物品ID ${item_id}: ${error.message}`)
      }
    }

    res.json({
      success: true,
      message: `批量修改分类完成: 成功${results.success}个，失败${results.failed}个`,
      data: results
    })
  } catch (error) {
    console.error('批量修改分类错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取导入模板
router.get('/import-template', (req, res) => {
  const template = [
    {
      name: '示例物品1',
      description: '物品描述',
      category_id: 1,
      quantity: 100,
      min_stock: 10,
      location: 'A区-01'
    },
    {
      name: '示例物品2',
      description: '物品描述',
      category_id: 2,
      quantity: 50,
      min_stock: 5,
      location: 'B区-02'
    }
  ]
  
  res.json({
    success: true,
    data: template,
    message: '导入模板获取成功'
  })
})

module.exports = router
