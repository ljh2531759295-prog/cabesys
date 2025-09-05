import {createRouter, createWebHistory} from 'vue-router'

const routes = [
    {
        path: '/',
        component: () => import('../views/Layout.vue'),
        redirect: '/dashboard',
        children: [
            {
                path: 'dashboard',
                name: 'Dashboard',
                component: () => import('../views/Dashboard.vue'),
                meta: { title: '仪表盘' }
            },
            {
                path: 'items',
                name: 'Items',
                component: () => import('../views/Items.vue'),
                meta: { title: '物品管理' }
            },
            {
                path: 'categories',
                name: 'Categories',
                component: () => import('../views/Categories.vue'),
                meta: { title: '分类管理' }
            },
            {
                path: 'transactions',
                name: 'Transactions',
                component: () => import('../views/Transactions.vue'),
                meta: { title: '出入库记录' }
            },
            {
                path: 'alerts',
                name: 'Alerts',
                component: () => import('../views/Alerts.vue'),
                meta: { title: '库存预警' }
            },
            {
                path: 'logs',
                name: 'OperationLogs',
                component: () => import('../views/OperationLogs.vue'),
                meta: { title: '操作日志' }
            },
            {
                path: 'export',
                name: 'Export',
                component: () => import('../views/Export.vue'),
                meta: { title: '数据导出' }
            }
        ]
    }
]

const router = createRouter({
    history: createWebHistory(),
    routes
})

export default router

router.beforeEach((to, from, next) => {
    // 1. 获取用户登录状态（示例）
    const isAuthenticated = localStorage.getItem('token')

    // 2. 检查目标路由是否需要登录
    const requiresAuth = to.matched.some(record => record.meta.requiresAuth)

    // 3. 路由守卫逻辑
    if (requiresAuth && !isAuthenticated) {
        // 需要登录但未登录 -> 跳转到登录页
        next({name: 'Login'})
    } else if (to.path === '/login' && isAuthenticated) {
        // 已登录时访问登录页 -> 重定向到首页
        next({path: '/'})
    } else {
        // 正常放行
        next()
    }
})