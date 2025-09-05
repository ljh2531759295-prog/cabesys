<template>
  <div class="batch-import">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>批量导入物品</span>
          <el-button type="primary" @click="downloadTemplate">
            <el-icon><Download /></el-icon>
            下载模板
          </el-button>
        </div>
      </template>
      
      <el-steps :active="currentStep" finish-status="success">
        <el-step title="上传文件" />
        <el-step title="数据预览" />
        <el-step title="导入结果" />
      </el-steps>
      
      <!-- 步骤1: 上传文件 -->
      <div v-if="currentStep === 0" class="step-content">
        <el-upload
          ref="uploadRef"
          :auto-upload="false"
          :on-change="handleFileChange"
          :before-remove="handleFileRemove"
          accept=".xlsx,.xls"
          drag
        >
          <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
          <div class="el-upload__text">
            将Excel文件拖到此处，或<em>点击上传</em>
          </div>
          <template #tip>
            <div class="el-upload__tip">
              只能上传 .xlsx/.xls 文件，请先下载模板填写数据
            </div>
          </template>
        </el-upload>
        
        <div class="step-actions">
          <el-button type="primary" @click="parseFile" :disabled="!selectedFile">
            解析文件
          </el-button>
        </div>
      </div>
      
      <!-- 步骤2: 数据预览 -->
      <div v-if="currentStep === 1" class="step-content">
        <div class="preview-info">
          <el-alert
            :title="`共解析到 ${previewData.length} 条数据`"
            type="info"
            :closable="false"
          />
        </div>
        
        <el-table :data="previewData.slice(0, 10)" max-height="400">
          <el-table-column prop="name" label="物品名称" />
          <el-table-column prop="description" label="描述" />
          <el-table-column prop="category_id" label="分类ID" />
          <el-table-column prop="quantity" label="数量" />
          <el-table-column prop="min_stock" label="最低库存" />
          <el-table-column prop="location" label="存放位置" />
        </el-table>
        
        <div v-if="previewData.length > 10" class="preview-tip">
          <el-text type="info">仅显示前10条数据，实际将导入 {{ previewData.length }} 条</el-text>
        </div>
        
        <div class="step-actions">
          <el-button @click="currentStep = 0">上一步</el-button>
          <el-button type="primary" @click="importData" :loading="importing">
            开始导入
          </el-button>
        </div>
      </div>
      
      <!-- 步骤3: 导入结果 -->
      <div v-if="currentStep === 2" class="step-content">
        <div class="result-summary">
          <el-result
            :icon="importResult.failed === 0 ? 'success' : 'warning'"
            :title="importResult.failed === 0 ? '导入成功' : '导入完成'"
            :sub-title="`成功: ${importResult.success} 条，失败: ${importResult.failed} 条`"
          />
        </div>
        
        <div v-if="importResult.errors.length > 0" class="error-list">
          <el-collapse>
            <el-collapse-item title="查看错误详情" name="errors">
              <div v-for="(error, index) in importResult.errors" :key="index" class="error-item">
                <el-text type="danger">{{ error }}</el-text>
              </div>
            </el-collapse-item>
          </el-collapse>
        </div>
        
        <div class="step-actions">
          <el-button @click="resetImport">重新导入</el-button>
          <el-button type="primary" @click="$emit('success')">完成</el-button>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Download, UploadFilled } from '@element-plus/icons-vue'
import { readExcelFile, convertToItems, exportTemplate } from '../utils/excel.js'
import { batchImportItems } from '../api/batchApi.js'
import { useCategoryStore } from '../stores/index.js'

const emit = defineEmits(['success'])

const categoryStore = useCategoryStore()

// 状态
const currentStep = ref(0)
const selectedFile = ref(null)
const previewData = ref([])
const importing = ref(false)
const importResult = ref({
  success: 0,
  failed: 0,
  errors: []
})

// 上传相关
const uploadRef = ref()

// 处理文件选择
const handleFileChange = (file) => {
  selectedFile.value = file.raw
}

// 处理文件移除
const handleFileRemove = () => {
  selectedFile.value = null
  previewData.value = []
  currentStep.value = 0
}

// 下载模板
const downloadTemplate = () => {
  exportTemplate(categoryStore.categories)
}

// 解析文件
const parseFile = async () => {
  if (!selectedFile.value) {
    ElMessage.error('请先选择文件')
    return
  }
  
  try {
    const result = await readExcelFile(selectedFile.value)
    
    // 创建分类映射
    const categoryMap = {}
    categoryStore.categories.forEach(cat => {
      categoryMap[cat.name] = cat.id
    })
    
    const items = convertToItems(result.data, categoryMap)
    
    if (items.length === 0) {
      ElMessage.error('未解析到有效数据')
      return
    }
    
    previewData.value = items
    currentStep.value = 1
    ElMessage.success(`成功解析 ${items.length} 条数据`)
  } catch (error) {
    ElMessage.error(`文件解析失败: ${error.message}`)
  }
}

// 导入数据
const importData = async () => {
  importing.value = true
  try {
    const result = await batchImportItems(previewData.value)
    importResult.value = result.data
    currentStep.value = 2
    
    if (result.data.failed === 0) {
      ElMessage.success('导入成功')
    } else {
      ElMessage.warning(`导入完成，但有 ${result.data.failed} 条失败`)
    }
  } catch (error) {
    ElMessage.error(`导入失败: ${error.message}`)
  } finally {
    importing.value = false
  }
}

// 重置导入
const resetImport = () => {
  currentStep.value = 0
  selectedFile.value = null
  previewData.value = []
  importResult.value = { success: 0, failed: 0, errors: [] }
  uploadRef.value?.clearFiles()
}

onMounted(() => {
  categoryStore.fetchCategories()
})
</script>

<style scoped>
.batch-import {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  
  .step-content {
    margin-top: 30px;
    
    .step-actions {
      margin-top: 30px;
      text-align: center;
    }
  }
  
  .preview-info {
    margin-bottom: 20px;
  }
  
  .preview-tip {
    margin-top: 10px;
    text-align: center;
  }
  
  .result-summary {
    text-align: center;
  }
  
  .error-list {
    margin-top: 20px;
    
    .error-item {
      margin-bottom: 5px;
    }
  }
}
</style>
