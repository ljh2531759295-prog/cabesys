const express = require('express')
const router = express.Router()
const db = require('../config/db')

// 获取所有分类
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT * FROM categories ORDER BY created_at DESC')
    res.json({ success: true, data: rows })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 创建新分类
router.post('/', async (req, res) => {
  try {
    const { name, description } = req.body
    const [result] = await db.execute(
      'INSERT INTO categories (name, description) VALUES (?, ?)',
      [name, description]
    )
    res.json({ success: true, data: { id: result.insertId, name, description } })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 获取单个分类
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT * FROM categories WHERE id = ?', [req.params.id])
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: '分类不存在' })
    }
    res.json({ success: true, data: rows[0] })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 更新分类
router.put('/:id', async (req, res) => {
  try {
    const { name, description } = req.body
    await db.execute(
      'UPDATE categories SET name=?, description=? WHERE id=?',
      [name, description, req.params.id]
    )
    res.json({ success: true, message: '分类更新成功' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

// 删除分类（检查是否有物品使用）
router.delete('/:id', async (req, res) => {
  try {
    // 检查是否有物品属于该分类
    const [items] = await db.execute('SELECT COUNT(*) as count FROM items WHERE category_id = ?', [req.params.id])
    if (items[0].count > 0) {
      return res.status(400).json({ success: false, message: '该分类下还有物品，无法删除' })
    }
    
    await db.execute('DELETE FROM categories WHERE id = ?', [req.params.id])
    res.json({ success: true, message: '分类删除成功' })
  } catch (error) {
    res.status(500).json({ success: false, message: error.message })
  }
})

module.exports = router