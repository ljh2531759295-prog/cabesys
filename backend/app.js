const express = require('express')
const cors = require('cors')
const app = express()

// 中间件
app.use(cors())
app.use(express.json())

// 路由
const categoryRoutes = require('./routes/categoryRoutes')
const itemRoutes = require('./routes/itemRoutes')
const transactionRoutes = require('./routes/transactionRoutes')
const alertRoutes = require('./routes/alertRoutes')
const batchRoutes = require('./routes/batchRoutes')
const statisticsRoutes = require('./routes/statisticsRoutes')
const logRoutes = require('./routes/logRoutes')
const exportRoutes = require('./routes/exportRoutes')

app.use('/api/categories', categoryRoutes)
app.use('/api/items', itemRoutes)
app.use('/api/transactions', transactionRoutes)
app.use('/api/alerts', alertRoutes)
app.use('/api/batch', batchRoutes)
app.use('/api/statistics', statisticsRoutes)
app.use('/api/logs', logRoutes)
app.use('/api/export', exportRoutes)

// 基础路由
app.get('/', (req, res) => {
    res.json({ message: '仓库管理系统API' })
})

const PORT = 3000
app.listen(PORT, () => {
    console.log(`服务器运行在端口 ${PORT}`)
})