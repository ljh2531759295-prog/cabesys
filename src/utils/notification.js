// 浏览器通知工具
export class NotificationManager {
  constructor() {
    this.permission = Notification.permission
    this.requestPermission()
  }

  // 请求通知权限
  async requestPermission() {
    if ('Notification' in window && this.permission === 'default') {
      this.permission = await Notification.requestPermission()
    }
  }

  // 发送通知
  sendNotification(title, options = {}) {
    if (!('Notification' in window)) {
      console.warn('此浏览器不支持桌面通知')
      return
    }

    if (this.permission === 'granted') {
      const notification = new Notification(title, {
        icon: '/vite.svg',
        badge: '/vite.svg',
        ...options
      })

      // 点击通知时的处理
      notification.onclick = () => {
        window.focus()
        notification.close()
        if (options.onClick) {
          options.onClick()
        }
      }

      // 自动关闭通知
      setTimeout(() => {
        notification.close()
      }, options.duration || 5000)

      return notification
    }
  }

  // 发送库存预警通知
  sendStockAlert(count, onClick) {
    this.sendNotification('库存预警', {
      body: `发现 ${count} 个库存预警，请及时处理`,
      tag: 'stock-alert',
      onClick
    })
  }
}

export const notificationManager = new NotificationManager()
