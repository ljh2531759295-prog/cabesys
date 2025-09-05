import axios from 'axios'
import { ElMessage } from 'element-plus'

const request = axios.create({
  baseURL: 'http://localhost:3000',
  timeout: 10000
})

// 响应拦截器
request.interceptors.response.use(
    response => {
      return response.data
    },
    error => {
      ElMessage.error(error.response?.data?.message || '请求失败')
      return Promise.reject(error)
    }
)

export default request