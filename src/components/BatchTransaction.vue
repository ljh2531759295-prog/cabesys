<template>
  <div class="batch-transaction">
    <el-tabs v-model="activeTab">
      <!-- 手动添加 -->
      <el-tab-pane label="手动添加" name="manual">
        <div class="manual-section">
          <div class="add-item-form">
            <el-row :gutter="20">
              <el-col :span="8">
                <el-select
                  v-model="newItem.item_id"
                  placeholder="选择物品"
                  filterable
                  @change="handleItemSelect"
                >
                  <el-option
                    v-for="item in availableItems"
                    :key="item.id"
                    :label="`${item.name} (库存: ${item.quantity})`"
                    :value="item.id"
                  />
                </el-select>
              </el-col>
              <el-col :span="6">
                <el-input-number
                  v-model="newItem.quantity"
                  :min="1"
                  :max="type === 'OUT' ? selectedItemStock : undefined"
                  placeholder="数量"
                />
              </el-col>
              <el-col :span="4">
                <el-button type="primary" @click="addItem" :disabled="!canAddItem">
                  添加
                </el-button>
              </el-col>
            </el-row>
          </div>
          
          <div class="item-list">
            <el-table :data="transactionItems" max-height="300">
              <el-table-column prop="item_name" label="物品名称" />
              <el-table-column prop="current_stock" label="当前库存" v-if="type === 'OUT'" />
              <el-table-column prop="quantity" label="数量">
                <template #default="{ row, $index }">
                  <el-input-number
                    v-model="row.quantity"
                    :min="1"
                    :max="type === 'OUT' ? row.current_stock : undefined"
                    size="small"
                    @change="validateQuantity(row, $index)"
                  />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="80">
                <template #default="{ $index }">
                  <el-button type="danger" size="small" @click="removeItem($index)">
                    删除
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-tab-pane>
      
      <!-- Excel导入 -->
      <el-tab-pane label="Excel导入" name="excel">
        <div class="excel-section">
          <div class="template-download">
            <el-button type="primary" @click="downloadTemplate">
              <el-icon><Download /></el-icon>
              下载模板
            </el-button>
          </div>
          
          <el-upload
            ref="uploadRef"
            :auto-upload="false"
            :on-change="handleFileChange"
            accept=".xlsx,.xls"
            drag
          >
            <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
            <div class="el-upload__text">
              将Excel文件拖到此处，或<em>点击上传</em>
            </div>
            <template #tip>
              <div class="el-upload__tip">
                只能上传 .xlsx/.xls 文件，请使用下载的模板格式
              </div>
            </template>
          </el-upload>
        </div>
      </el-tab-pane>
    </el-tabs>
    
    <!-- 操作信息 -->
    <div class="operation-info">
      <el-form :model="operationForm" label-width="80px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="操作人" required>
              <el-input v-model="operationForm.operator" placeholder="请输入操作人" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="备注">
              <el-input v-model="operationForm.notes" placeholder="请输入备注" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>
    
    <!-- 操作按钮 -->
    <div class="actions">
      <el-button @click="$emit('cancel')">取消</el-button>
      <el-button 
        type="primary" 
        @click="submitTransaction" 
        :loading="submitting"
        :disabled="transactionItems.length === 0 || !operationForm.operator"
      >
        确定{{ type === 'IN' ? '入库' : '出库' }}
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Download, UploadFilled } from '@element-plus/icons-vue'
import { useItemStore } from '../stores/index.js'
import { batchTransaction } from '../api/batchApi.js'
import { readExcelFile, convertToBatchTransaction, exportBatchTransactionTemplate } from '../utils/excel.js'

const props = defineProps({
  type: {
    type: String,
    required: true,
    validator: (value) => ['IN', 'OUT'].includes(value)
  }
})

const emit = defineEmits(['success', 'cancel'])

const itemStore = useItemStore()

// 状态
const activeTab = ref('manual')
const submitting = ref(false)

// 手动添加相关
const newItem = ref({
  item_id: null,
  quantity: 1
})

const transactionItems = ref([])

const operationForm = ref({
  operator: '',
  notes: ''
})

// 计算属性
const availableItems = computed(() => {
  return itemStore.items.filter(item => 
    !transactionItems.value.some(ti => ti.item_id === item.id)
  )
})

const selectedItemStock = computed(() => {
  if (!newItem.value.item_id) return 0
  const item = itemStore.items.find(i => i.id === newItem.value.item_id)
  return item ? item.quantity : 0
})

const canAddItem = computed(() => {
  return newItem.value.item_id && newItem.value.quantity > 0
})

// 方法
const handleItemSelect = () => {
  const item = itemStore.items.find(i => i.id === newItem.value.item_id)
  if (item && props.type === 'OUT') {
    newItem.value.quantity = Math.min(newItem.value.quantity, item.quantity)
  }
}

const addItem = () => {
  if (!canAddItem.value) return
  
  const item = itemStore.items.find(i => i.id === newItem.value.item_id)
  if (!item) return
  
  transactionItems.value.push({
    item_id: item.id,
    item_name: item.name,
    quantity: newItem.value.quantity,
    current_stock: item.quantity
  })
  
  // 重置表单
  newItem.value = {
    item_id: null,
    quantity: 1
  }
}

const removeItem = (index) => {
  transactionItems.value.splice(index, 1)
}

const validateQuantity = (row, index) => {
  if (props.type === 'OUT' && row.quantity > row.current_stock) {
    ElMessage.warning(`${row.item_name} 库存不足，当前库存: ${row.current_stock}`)
    row.quantity = row.current_stock
  }
}

const downloadTemplate = () => {
  exportBatchTransactionTemplate(itemStore.items)
}

const handleFileChange = async (file) => {
  try {
    const result = await readExcelFile(file.raw)
    const items = convertToBatchTransaction(result.data)
    
    // 验证物品是否存在并获取详细信息
    const validItems = []
    for (const item of items) {
      const itemInfo = itemStore.items.find(i => i.id === item.item_id)
      if (itemInfo) {
        validItems.push({
          item_id: item.item_id,
          item_name: itemInfo.name,
          quantity: item.quantity,
          current_stock: itemInfo.quantity
        })
      }
    }
    
    transactionItems.value = validItems
    activeTab.value = 'manual' // 切换到手动添加标签页查看结果
    ElMessage.success(`成功导入 ${validItems.length} 条数据`)
  } catch (error) {
    ElMessage.error(`文件解析失败: ${error.message}`)
  }
}

const submitTransaction = async () => {
  if (transactionItems.value.length === 0) {
    ElMessage.warning('请添加要操作的物品')
    return
  }
  
  if (!operationForm.value.operator) {
    ElMessage.warning('请输入操作人')
    return
  }
  
  submitting.value = true
  try {
    const data = {
      type: props.type,
      items: transactionItems.value.map(item => ({
        item_id: item.item_id,
        quantity: item.quantity
      })),
      operator: operationForm.value.operator,
      notes: operationForm.value.notes
    }
    
    await batchTransaction(data)
    ElMessage.success(`批量${props.type === 'IN' ? '入库' : '出库'}成功`)
    emit('success')
  } catch (error) {
    ElMessage.error(`批量${props.type === 'IN' ? '入库' : '出库'}失败`)
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  itemStore.fetchItems()
})
</script>

<style scoped>
.batch-transaction {
  .manual-section {
    .add-item-form {
      margin-bottom: 20px;
      padding: 20px;
      background-color: #f5f7fa;
      border-radius: 4px;
    }
    
    .item-list {
      margin-bottom: 20px;
    }
  }
  
  .excel-section {
    .template-download {
      margin-bottom: 20px;
      text-align: center;
    }
  }
  
  .operation-info {
    margin: 20px 0;
    padding: 20px;
    background-color: #f5f7fa;
    border-radius: 4px;
  }
  
  .actions {
    text-align: center;
    margin-top: 20px;
  }
}
</style>
