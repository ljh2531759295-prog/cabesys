<template>
  <div class="items-page">
    <!-- 操作栏 -->
    <el-card class="operation-card">
      <el-row :gutter="20">
        <el-col :xs="24" :sm="24" :md="8" :lg="8" :xl="8">
          <el-input
            v-model="searchText"
            placeholder="搜索物品名称"
            clearable
            @input="handleSearch"
            class="mobile-input"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </el-col>
        <el-col :xs="24" :sm="12" :md="6" :lg="6" :xl="6">
          <el-select
            v-model="selectedCategory"
            placeholder="选择分类"
            clearable
            @change="handleSearch"
            class="mobile-select"
          >
            <el-option
              v-for="item in categoryStore.categoryOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-col>
        <el-col :xs="24" :sm="12" :md="10" :lg="10" :xl="10" class="text-right mobile-buttons">
          <el-button-group>
            <el-button type="primary" @click="showAddDialog">
              <el-icon><Plus /></el-icon>
              添加物品
            </el-button>
            <el-button @click="toggleVirtualList" :type="useVirtualList ? 'primary' : 'default'">
              虚拟列表
            </el-button>
            <el-dropdown @command="handleBatchCommand">
              <el-button type="primary">
                批量操作<el-icon class="el-icon--right"><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="import">
                    <el-icon><Upload /></el-icon>
                    批量导入
                  </el-dropdown-item>
                  <el-dropdown-item command="batchIn">
                    <el-icon><Plus /></el-icon>
                    批量入库
                  </el-dropdown-item>
                  <el-dropdown-item command="batchOut">
                    <el-icon><Minus /></el-icon>
                    批量出库
                  </el-dropdown-item>
                  <el-dropdown-item command="batchCategory" :disabled="selectedItems.length === 0">
                    <el-icon><Edit /></el-icon>
                    批量修改分类
                  </el-dropdown-item>
                  <el-dropdown-item divided command="exportItems">
                    <el-icon><Download /></el-icon>
                    导出物品清单
                  </el-dropdown-item>
                  <el-dropdown-item command="exportStock">
                    <el-icon><Document /></el-icon>
                    导出库存报表
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </el-button-group>
        </el-col>
      </el-row>
    </el-card>

    <!-- 物品列表 -->
    <el-card>
      <!-- 传统表格 -->
      <el-table
        v-if="!useVirtualList"
        :data="filteredItems"
        v-loading="itemStore.loading"
        @selection-change="handleSelectionChange"
        class="mobile-table"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="name" label="物品名称" min-width="120" />
        <el-table-column prop="category_name" label="分类" width="100" />
        <el-table-column prop="quantity" label="库存" width="80">
          <template #default="{ row }">
            <el-tag :type="getStockStatusType(row)" size="small">
              {{ row.quantity }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="min_stock" label="最低库存" width="90" />
        <el-table-column prop="location" label="位置" width="100" />
        <el-table-column prop="created_at" label="创建时间" width="100">
          <template #default="{ row }">
            {{ new Date(row.created_at).toLocaleDateString() }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <div class="table-actions">
              <el-button size="small" @click="showEditDialog(row)">编辑</el-button>
              <el-dropdown @command="(command) => handleQuickAction(command, row)">
                <el-button size="small" type="primary">
                  更多<el-icon class="el-icon--right"><ArrowDown /></el-icon>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="in">
                      <el-icon><Plus /></el-icon>入库
                    </el-dropdown-item>
                    <el-dropdown-item command="out">
                      <el-icon><Minus /></el-icon>出库
                    </el-dropdown-item>
                    <el-dropdown-item command="delete" divided>
                      <el-icon><Delete /></el-icon>删除
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <!-- 虚拟列表 -->
      <VirtualItemsList
        v-if="useVirtualList"
        :items="filteredItems"
        :loading="itemStore.loading"
        @selection-change="handleSelectionChange"
        @edit-item="showEditDialog"
        @delete-item="handleDeleteItem"
        @quick-action="handleQuickAction"
        ref="virtualListRef"
      />
    </el-card>

    <!-- 添加/编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px">
      <el-form :model="formData" :rules="rules" ref="formRef" label-width="80px">
        <el-form-item label="物品名称" prop="name">
          <el-input v-model="formData.name" />
        </el-form-item>
        <el-form-item label="分类" prop="category_id">
          <el-select v-model="formData.category_id" placeholder="选择分类">
            <el-option
              v-for="item in categoryStore.categoryOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="初始库存" prop="quantity" v-if="!isEdit">
          <el-input-number v-model="formData.quantity" :min="0" />
        </el-form-item>
        <el-form-item label="最低库存" prop="min_stock">
          <el-input-number v-model="formData.min_stock" :min="0" />
        </el-form-item>
        <el-form-item label="存放位置" prop="location">
          <el-input v-model="formData.location" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="formData.description" type="textarea" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 出入库对话框 -->
    <el-dialog v-model="stockDialogVisible" :title="stockTitle" width="400px">
      <el-form :model="stockForm" ref="stockFormRef" label-width="80px">
        <el-form-item label="物品名称">
          <el-input v-model="currentItem.name" disabled />
        </el-form-item>
        <el-form-item label="当前库存">
          <el-input v-model="currentItem.quantity" disabled />
        </el-form-item>
        <el-form-item label="操作数量" prop="quantity">
          <el-input-number v-model="stockForm.quantity" :min="1" />
        </el-form-item>
        <el-form-item label="操作人" prop="operator">
          <el-input v-model="stockForm.operator" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="stockForm.notes" type="textarea" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="stockDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleStock">确定</el-button>
      </template>
    </el-dialog>

    <!-- 批量导入对话框 -->
    <el-dialog v-model="batchImportVisible" title="批量导入物品" width="80%" :close-on-click-modal="false">
      <BatchImport @success="handleBatchImportSuccess" />
    </el-dialog>

    <!-- 批量出入库对话框 -->
    <el-dialog v-model="batchTransactionVisible" :title="batchTransactionTitle" width="60%">
      <BatchTransaction
        :type="batchTransactionType"
        @success="handleBatchTransactionSuccess"
      />
    </el-dialog>

    <!-- 批量修改分类对话框 -->
    <el-dialog v-model="batchCategoryVisible" title="批量修改分类" width="400px">
      <el-form :model="batchCategoryForm" label-width="80px">
        <el-form-item label="选中物品">
          <el-text>已选择 {{ selectedItems.length }} 个物品</el-text>
        </el-form-item>
        <el-form-item label="新分类">
          <el-select v-model="batchCategoryForm.category_id" placeholder="选择分类">
            <el-option label="无分类" :value="null" />
            <el-option
              v-for="item in categoryStore.categoryOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="batchCategoryVisible = false">取消</el-button>
        <el-button type="primary" @click="handleBatchCategorySubmit" :loading="batchCategoryLoading">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Plus, ArrowDown, Upload, Minus, Edit, Download, Document, Delete } from '@element-plus/icons-vue'
import { useItemStore, useCategoryStore, useTransactionStore } from '../stores/index.js'
import { batchUpdateCategory } from '../api/batchApi.js'
import { exportItems, exportStockReport } from '../utils/excel.js'
import BatchImport from '../components/BatchImport.vue'
import BatchTransaction from '../components/BatchTransaction.vue'
import VirtualItemsList from '../components/VirtualItemsList.vue'

const itemStore = useItemStore()
const categoryStore = useCategoryStore()
const transactionStore = useTransactionStore()

// 搜索和筛选
const searchText = ref('')
const selectedCategory = ref('')

// 虚拟列表控制
const useVirtualList = ref(false)
const virtualListRef = ref()

const filteredItems = computed(() => {
  let items = itemStore.items
  
  if (searchText.value) {
    items = items.filter(item => 
      item.name.toLowerCase().includes(searchText.value.toLowerCase())
    )
  }
  
  if (selectedCategory.value) {
    items = items.filter(item => item.category_id === selectedCategory.value)
  }
  
  return items
})

// 对话框控制
const dialogVisible = ref(false)
const isEdit = ref(false)
const dialogTitle = computed(() => isEdit.value ? '编辑物品' : '添加物品')

// 表单数据
const formData = ref({
  name: '',
  category_id: '',
  quantity: 0,
  location: '',
  description: ''
})

const rules = {
  name: [{ required: true, message: '请输入物品名称', trigger: 'blur' }],
  category_id: [{ required: true, message: '请选择分类', trigger: 'change' }],
  quantity: [{ required: true, message: '请输入初始库存', trigger: 'blur' }],
  location: [{ required: true, message: '请输入存放位置', trigger: 'blur' }]
}

const formRef = ref()

// 切换虚拟列表
const toggleVirtualList = () => {
  useVirtualList.value = !useVirtualList.value
  ElMessage.success(`已切换到${useVirtualList.value ? '虚拟列表' : '传统表格'}模式`)
}



// 处理删除物品
const handleDeleteItem = async (item) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除物品 "${item.name}" 吗？`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      }
    )

    await itemStore.deleteItem(item.id)
    ElMessage.success('删除成功')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

// 出入库对话框
const stockDialogVisible = ref(false)
const stockType = ref('IN')
const currentItem = ref({})
const stockTitle = computed(() => stockType.value === 'IN' ? '入库操作' : '出库操作')

const stockForm = ref({
  quantity: 1,
  operator: '',
  notes: ''
})

const stockFormRef = ref()

// 批量操作相关
const selectedItems = ref([])
const batchImportVisible = ref(false)
const batchTransactionVisible = ref(false)
const batchTransactionType = ref('IN')
const batchTransactionTitle = computed(() =>
  batchTransactionType.value === 'IN' ? '批量入库' : '批量出库'
)
const batchCategoryVisible = ref(false)
const batchCategoryForm = ref({
  category_id: null
})
const batchCategoryLoading = ref(false)

// 方法
const handleSearch = () => {
  // 搜索逻辑已在computed中处理
}

const showAddDialog = () => {
  isEdit.value = false
  formData.value = {
    name: '',
    category_id: '',
    quantity: 0,
    min_stock: 0,
    location: '',
    description: ''
  }
  dialogVisible.value = true
}

const showEditDialog = (row) => {
  isEdit.value = true
  formData.value = { ...row }
  dialogVisible.value = true
}

const showStockDialog = (row, type) => {
  currentItem.value = row
  stockType.value = type
  stockForm.value = {
    quantity: 1,
    operator: '',
    notes: ''
  }
  stockDialogVisible.value = true
}

const handleSubmit = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (isEdit.value) {
          await itemStore.updateItem(formData.value.id, formData.value)
        } else {
          await itemStore.createItem(formData.value)
        }
        dialogVisible.value = false
      } catch (error) {
        // 错误已在store中处理
      }
    }
  })
}

const handleStock = async () => {
  try {
    const data = {
      item_id: currentItem.value.id,
      quantity: stockForm.value.quantity,
      operator: stockForm.value.operator,
      notes: stockForm.value.notes
    }
    
    if (stockType.value === 'IN') {
      await transactionStore.stockIn(data)
    } else {
      await transactionStore.stockOut(data)
    }
    
    await itemStore.fetchItems()
    stockDialogVisible.value = false
  } catch (error) {
    // 错误已在store中处理
  }
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除这个物品吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await itemStore.deleteItem(row.id)
  } catch (error) {
    // 用户取消或删除失败
  }
}

// 获取库存状态类型
const getStockStatusType = (row) => {
  if (row.quantity === 0) return 'danger'
  if (row.quantity <= row.min_stock) return 'warning'
  return 'success'
}

// 处理表格选择变化
const handleSelectionChange = (selection) => {
  selectedItems.value = selection
}

// 处理批量操作命令
const handleBatchCommand = (command) => {
  switch (command) {
    case 'import':
      batchImportVisible.value = true
      break
    case 'batchIn':
      batchTransactionType.value = 'IN'
      batchTransactionVisible.value = true
      break
    case 'batchOut':
      batchTransactionType.value = 'OUT'
      batchTransactionVisible.value = true
      break
    case 'batchCategory':
      if (selectedItems.value.length === 0) {
        ElMessage.warning('请先选择要修改的物品')
        return
      }
      batchCategoryForm.value.category_id = null
      batchCategoryVisible.value = true
      break
    case 'exportItems':
      handleExportItems()
      break
    case 'exportStock':
      handleExportStock()
      break
  }
}

// 批量导入成功回调
const handleBatchImportSuccess = () => {
  batchImportVisible.value = false
  itemStore.fetchItems()
  ElMessage.success('批量导入完成')
}

// 批量出入库成功回调
const handleBatchTransactionSuccess = () => {
  batchTransactionVisible.value = false
  itemStore.fetchItems()
  ElMessage.success('批量操作完成')
}

// 批量修改分类提交
const handleBatchCategorySubmit = async () => {
  if (selectedItems.value.length === 0) {
    ElMessage.warning('请先选择要修改的物品')
    return
  }

  batchCategoryLoading.value = true
  try {
    const itemIds = selectedItems.value.map(item => item.id)
    await batchUpdateCategory(itemIds, batchCategoryForm.value.category_id)

    ElMessage.success('批量修改分类成功')
    batchCategoryVisible.value = false
    await itemStore.fetchItems()
    selectedItems.value = []
  } catch (error) {
    ElMessage.error('批量修改分类失败')
  } finally {
    batchCategoryLoading.value = false
  }
}

// 导出物品清单
const handleExportItems = () => {
  try {
    if (!filteredItems.value || filteredItems.value.length === 0) {
      ElMessage.warning('没有可导出的数据')
      return
    }

    exportItems(filteredItems.value, '物品清单')
    ElMessage.success('物品清单导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败: ' + error.message)
  }
}

// 导出库存报表
const handleExportStock = () => {
  try {
    if (!filteredItems.value || filteredItems.value.length === 0) {
      ElMessage.warning('没有可导出的数据')
      return
    }

    exportStockReport(filteredItems.value, '库存报表')
    ElMessage.success('库存报表导出成功')
  } catch (error) {
    console.error('导出失败:', error)
    ElMessage.error('导出失败: ' + error.message)
  }
}

// 处理快速操作
const handleQuickAction = (command, row) => {
  switch (command) {
    case 'in':
      showStockDialog(row, 'IN')
      break
    case 'out':
      showStockDialog(row, 'OUT')
      break
    case 'delete':
      handleDelete(row)
      break
  }
}

onMounted(async () => {
  await Promise.all([
    itemStore.fetchItems(),
    categoryStore.fetchCategories()
  ])
})
</script>

<style scoped>
.items-page .operation-card {
  margin-bottom: 20px;
}

.items-page .text-right {
  text-align: right;
}

.table-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

/* 响应式样式 */
@media (max-width: 768px) {
  .items-page .operation-card {
    margin-bottom: 16px;
  }

  .mobile-input,
  .mobile-select {
    margin-bottom: 12px;
  }

  .mobile-buttons {
    text-align: left !important;
    margin-top: 12px;
  }

  .mobile-buttons .el-button-group {
    width: 100%;
  }

  .mobile-buttons .el-button-group .el-button {
    flex: 1;
  }

  .mobile-buttons .el-dropdown {
    width: 100%;
  }

  .mobile-buttons .el-dropdown .el-button {
    width: 100%;
  }

  .mobile-table .el-table__body-wrapper {
    overflow-x: auto;
  }

  .mobile-table .table-actions {
    flex-direction: column;
    gap: 4px;
  }

  .mobile-table .table-actions .el-button {
    width: 100%;
    margin: 0;
  }

  .mobile-table .table-actions .el-dropdown {
    width: 100%;
  }

  .mobile-table .table-actions .el-dropdown .el-button {
    width: 100%;
  }
}

@media (max-width: 480px) {
  .mobile-buttons .el-button-group {
    flex-direction: column;
  }

  .mobile-buttons .el-button-group .el-button {
    margin-bottom: 8px;
    border-radius: 4px !important;
  }

  .mobile-table {
    font-size: 12px;
  }

  .mobile-table .el-table__cell {
    padding: 8px 4px;
  }
}
</style>