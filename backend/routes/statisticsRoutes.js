const express = require('express')
const router = express.Router()
const db = require('../config/db')

// 获取仪表盘概览数据
router.get('/dashboard', async (req, res) => {
  try {
    // 获取基础统计数据
    const [itemCount] = await db.execute('SELECT COUNT(*) as count FROM items')
    const [categoryCount] = await db.execute('SELECT COUNT(*) as count FROM categories')
    const [totalStock] = await db.execute('SELECT SUM(quantity) as total FROM items')
    const [lowStockCount] = await db.execute('SELECT COUNT(*) as count FROM items WHERE quantity <= min_stock')
    
    // 获取今日出入库统计
    const [todayTransactions] = await db.execute(`
      SELECT 
        type,
        COUNT(*) as count,
        SUM(quantity) as total_quantity
      FROM transactions 
      WHERE DATE(created_at) = CURDATE()
      GROUP BY type
    `)
    
    // 获取本月出入库统计
    const [monthTransactions] = await db.execute(`
      SELECT 
        type,
        COUNT(*) as count,
        SUM(quantity) as total_quantity
      FROM transactions 
      WHERE YEAR(created_at) = YEAR(CURDATE()) AND MONTH(created_at) = MONTH(CURDATE())
      GROUP BY type
    `)
    
    // 处理今日数据
    const todayIn = todayTransactions.find(t => t.type === 'IN') || { count: 0, total_quantity: 0 }
    const todayOut = todayTransactions.find(t => t.type === 'OUT') || { count: 0, total_quantity: 0 }
    
    // 处理本月数据
    const monthIn = monthTransactions.find(t => t.type === 'IN') || { count: 0, total_quantity: 0 }
    const monthOut = monthTransactions.find(t => t.type === 'OUT') || { count: 0, total_quantity: 0 }
    
    res.json({
      success: true,
      data: {
        overview: {
          totalItems: itemCount[0].count,
          totalCategories: categoryCount[0].count,
          totalStock: totalStock[0].total || 0,
          lowStockItems: lowStockCount[0].count
        },
        today: {
          inCount: todayIn.count,
          inQuantity: todayIn.total_quantity || 0,
          outCount: todayOut.count,
          outQuantity: todayOut.total_quantity || 0
        },
        month: {
          inCount: monthIn.count,
          inQuantity: monthIn.total_quantity || 0,
          outCount: monthOut.count,
          outQuantity: monthOut.total_quantity || 0
        }
      }
    })
  } catch (error) {
    console.error('获取仪表盘数据错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取出入库趋势数据（最近30天）
router.get('/transaction-trend', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT 
        DATE(created_at) as date,
        type,
        COUNT(*) as count,
        SUM(quantity) as total_quantity
      FROM transactions 
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
      GROUP BY DATE(created_at), type
      ORDER BY date ASC
    `)
    
    // 生成最近30天的日期数组
    const dates = []
    for (let i = 29; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      dates.push(date.toISOString().split('T')[0])
    }
    
    // 处理数据
    const inData = []
    const outData = []
    
    dates.forEach(date => {
      const inRecord = rows.find(r => r.date === date && r.type === 'IN')
      const outRecord = rows.find(r => r.date === date && r.type === 'OUT')
      
      inData.push(inRecord ? inRecord.total_quantity : 0)
      outData.push(outRecord ? outRecord.total_quantity : 0)
    })
    
    res.json({
      success: true,
      data: {
        dates,
        inData,
        outData
      }
    })
  } catch (error) {
    console.error('获取出入库趋势错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取分类库存分布
router.get('/category-distribution', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT 
        c.name as category_name,
        COUNT(i.id) as item_count,
        SUM(i.quantity) as total_quantity,
        AVG(i.quantity) as avg_quantity
      FROM categories c
      LEFT JOIN items i ON c.id = i.category_id
      GROUP BY c.id, c.name
      ORDER BY total_quantity DESC
    `)
    
    res.json({
      success: true,
      data: rows
    })
  } catch (error) {
    console.error('获取分类分布错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取库存状态分析
router.get('/stock-status', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT 
        CASE 
          WHEN quantity = 0 THEN '缺货'
          WHEN quantity <= min_stock THEN '低库存'
          WHEN quantity <= min_stock * 2 THEN '正常'
          ELSE '充足'
        END as status,
        COUNT(*) as count
      FROM items
      GROUP BY 
        CASE 
          WHEN quantity = 0 THEN '缺货'
          WHEN quantity <= min_stock THEN '低库存'
          WHEN quantity <= min_stock * 2 THEN '正常'
          ELSE '充足'
        END
    `)
    
    res.json({
      success: true,
      data: rows
    })
  } catch (error) {
    console.error('获取库存状态错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取热门物品（按出入库频次）
router.get('/popular-items', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT 
        i.name as item_name,
        COUNT(t.id) as transaction_count,
        SUM(CASE WHEN t.type = 'IN' THEN t.quantity ELSE 0 END) as total_in,
        SUM(CASE WHEN t.type = 'OUT' THEN t.quantity ELSE 0 END) as total_out,
        i.quantity as current_stock
      FROM items i
      LEFT JOIN transactions t ON i.id = t.item_id
      WHERE t.created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
      GROUP BY i.id, i.name, i.quantity
      ORDER BY transaction_count DESC
      LIMIT 10
    `)
    
    res.json({
      success: true,
      data: rows
    })
  } catch (error) {
    console.error('获取热门物品错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取月度对比数据
router.get('/monthly-comparison', async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT
        YEAR(created_at) as year,
        MONTH(created_at) as month,
        type,
        COUNT(*) as count,
        SUM(quantity) as total_quantity
      FROM transactions
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
      GROUP BY YEAR(created_at), MONTH(created_at), type
      ORDER BY year, month
    `)

    // 生成最近12个月的数据
    const months = []
    const inData = []
    const outData = []

    for (let i = 11; i >= 0; i--) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      const year = date.getFullYear()
      const month = date.getMonth() + 1

      months.push(`${year}-${month.toString().padStart(2, '0')}`)

      const inRecord = rows.find(r => r.year === year && r.month === month && r.type === 'IN')
      const outRecord = rows.find(r => r.year === year && r.month === month && r.type === 'OUT')

      inData.push(inRecord ? inRecord.total_quantity : 0)
      outData.push(outRecord ? outRecord.total_quantity : 0)
    }

    res.json({
      success: true,
      data: {
        months,
        inData,
        outData
      }
    })
  } catch (error) {
    console.error('获取月度对比错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取ABC分类分析
router.get('/abc-analysis', async (req, res) => {
  try {
    // 获取所有物品的出库数据（最近6个月）
    const [rows] = await db.execute(`
      SELECT
        i.id,
        i.name as item_name,
        i.quantity as current_stock,
        COALESCE(SUM(CASE WHEN t.type = 'OUT' THEN t.quantity ELSE 0 END), 0) as total_out,
        COUNT(CASE WHEN t.type = 'OUT' THEN 1 END) as out_frequency
      FROM items i
      LEFT JOIN transactions t ON i.id = t.item_id
        AND t.created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY i.id, i.name, i.quantity
      ORDER BY total_out DESC
    `)

    // 计算累计出库量
    const totalOut = rows.reduce((sum, item) => sum + item.total_out, 0)
    let cumulativeOut = 0

    // ABC分类
    const abcData = rows.map(item => {
      cumulativeOut += item.total_out
      const cumulativePercent = (cumulativeOut / totalOut) * 100

      let category = 'C'
      if (cumulativePercent <= 80) {
        category = 'A'
      } else if (cumulativePercent <= 95) {
        category = 'B'
      }

      return {
        ...item,
        cumulative_percent: cumulativePercent.toFixed(2),
        abc_category: category
      }
    })

    // 统计各分类数量
    const abcSummary = {
      A: abcData.filter(item => item.abc_category === 'A').length,
      B: abcData.filter(item => item.abc_category === 'B').length,
      C: abcData.filter(item => item.abc_category === 'C').length
    }

    res.json({
      success: true,
      data: {
        items: abcData,
        summary: abcSummary
      }
    })
  } catch (error) {
    console.error('获取ABC分析错误:', error)
    res.status(500).json({ success: false, message: error.message })
  }
})

module.exports = router
