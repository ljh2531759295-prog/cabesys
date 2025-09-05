const express = require('express')
const router = express.Router()
const db = require('../config/db')

// 获取物品数据用于导出
router.get('/items', async (req, res) => {
  try {
    const { category_id, search, low_stock_only } = req.query
    
    let query = `
      SELECT i.*, c.name as category_name 
      FROM items i 
      LEFT JOIN categories c ON i.category_id = c.id 
      WHERE 1=1
    `
    const params = []
    
    if (category_id) {
      query += ' AND i.category_id = ?'
      params.push(category_id)
    }
    
    if (search) {
      query += ' AND i.name LIKE ?'
      params.push(`%${search}%`)
    }
    
    if (low_stock_only === 'true') {
      query += ' AND i.quantity <= i.min_stock'
    }
    
    query += ' ORDER BY i.created_at DESC'
    
    const [rows] = await db.execute(query, params)
    res.json({ success: true, data: rows })
  } catch (error) {
    console.error('获取导出物品数据错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取出入库记录用于导出
router.get('/transactions', async (req, res) => {
  try {
    const { type, start_date, end_date, item_id } = req.query
    
    let query = `
      SELECT t.*, i.name as item_name
      FROM transactions t
      LEFT JOIN items i ON t.item_id = i.id
      WHERE 1=1
    `
    const params = []
    
    if (type) {
      query += ' AND t.type = ?'
      params.push(type)
    }
    
    if (start_date) {
      query += ' AND DATE(t.created_at) >= ?'
      params.push(start_date)
    }
    
    if (end_date) {
      query += ' AND DATE(t.created_at) <= ?'
      params.push(end_date)
    }
    
    if (item_id) {
      query += ' AND t.item_id = ?'
      params.push(item_id)
    }
    
    query += ' ORDER BY t.created_at DESC'
    
    const [rows] = await db.execute(query, params)
    res.json({ success: true, data: rows })
  } catch (error) {
    console.error('获取导出交易记录错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取库存报表数据
router.get('/stock-report', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT 
        i.*,
        c.name as category_name,
        CASE 
          WHEN i.quantity <= i.min_stock THEN '库存不足'
          WHEN i.quantity <= i.min_stock * 1.5 THEN '库存预警'
          ELSE '库存正常'
        END as stock_status
      FROM items i 
      LEFT JOIN categories c ON i.category_id = c.id 
      ORDER BY i.quantity ASC, i.name
    `)
    
    res.json({ success: true, data: rows })
  } catch (error) {
    console.error('获取库存报表数据错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取完整的统计数据用于导出
router.get('/statistics-report', async (req, res) => {
  try {
    // 获取概览数据
    const [itemCount] = await db.execute('SELECT COUNT(*) as count FROM items')
    const [categoryCount] = await db.execute('SELECT COUNT(*) as count FROM categories')
    const [totalStock] = await db.execute('SELECT SUM(quantity) as total FROM items')
    const [lowStockCount] = await db.execute('SELECT COUNT(*) as count FROM items WHERE quantity <= min_stock')
    
    // 获取分类分布
    const [categoryDistribution] = await db.execute(`
      SELECT 
        c.name as category_name,
        COUNT(i.id) as item_count,
        SUM(i.quantity) as total_quantity,
        ROUND(COUNT(i.id) * 100.0 / (SELECT COUNT(*) FROM items), 2) as percentage
      FROM categories c
      LEFT JOIN items i ON c.id = i.category_id
      GROUP BY c.id, c.name
      ORDER BY item_count DESC
    `)
    
    // 获取热门物品
    const [popularItems] = await db.execute(`
      SELECT 
        i.name as item_name,
        COUNT(t.id) as transaction_count,
        SUM(CASE WHEN t.type = 'IN' THEN t.quantity ELSE 0 END) as total_in,
        SUM(CASE WHEN t.type = 'OUT' THEN t.quantity ELSE 0 END) as total_out,
        i.quantity as current_stock
      FROM items i
      LEFT JOIN transactions t ON i.id = t.item_id
      WHERE t.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY i.id, i.name, i.quantity
      HAVING transaction_count > 0
      ORDER BY transaction_count DESC
      LIMIT 20
    `)
    
    const reportData = {
      overview: {
        totalItems: itemCount[0].count,
        totalCategories: categoryCount[0].count,
        totalStock: totalStock[0].total || 0,
        lowStockItems: lowStockCount[0].count
      },
      categoryDistribution: categoryDistribution,
      popularItems: popularItems
    }
    
    res.json({ success: true, data: reportData })
  } catch (error) {
    console.error('获取统计报表数据错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

module.exports = router
