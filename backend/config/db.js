const mysql = require('mysql2')

// 创建数据库连接池
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '2531759295', // 改成你的MySQL密码
    database: 'warehouse_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
})

// 使用Promise版本
const promisePool = pool.promise()

module.exports = promisePool