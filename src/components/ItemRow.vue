<template>
  <div class="item-row" @click="handleRowClick">
    <!-- 选择框 -->
    <div class="item-cell selection-cell">
      <el-checkbox 
        :model-value="selected"
        @change="handleSelect"
        @click.stop
      />
    </div>
    
    <!-- 物品名称 -->
    <div class="item-cell name-cell">{{ item.name }}</div>
    
    <!-- 分类 -->
    <div class="item-cell category-cell">{{ item.category_name || '' }}</div>
    
    <!-- 库存 -->
    <div class="item-cell stock-cell">
      <el-tag :type="getStockStatusType(item)" size="small">
        {{ item.quantity }}
      </el-tag>
    </div>
    
    <!-- 最低库存 -->
    <div class="item-cell min-stock-cell">{{ item.min_stock }}</div>
    
    <!-- 位置 -->
    <div class="item-cell location-cell">{{ item.location || '' }}</div>
    
    <!-- 创建时间 -->
    <div class="item-cell time-cell">{{ formatTime(item.created_at) }}</div>
    
    <!-- 操作按钮 -->
    <div class="item-cell actions-cell">
      <div class="table-actions">
        <el-button size="small" @click.stop="handleEdit">编辑</el-button>
        <el-dropdown @command="handleQuickAction" @click.stop>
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
    </div>
  </div>
</template>

<script setup>
import { ElCheckbox, ElTag, ElButton, ElDropdown, ElDropdownMenu, ElDropdownItem, ElIcon } from 'element-plus'
import { ArrowDown, Plus, Minus, Delete } from '@element-plus/icons-vue'

const props = defineProps({
  item: {
    type: Object,
    required: true
  },
  selected: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['select', 'edit', 'delete', 'quick-action'])

// 获取库存状态类型
const getStockStatusType = (item) => {
  if (item.quantity <= 0) return 'danger'
  if (item.quantity <= item.min_stock) return 'warning'
  return 'success'
}

// 格式化时间
const formatTime = (timeStr) => {
  if (!timeStr) return ''
  return new Date(timeStr).toLocaleDateString()
}

// 处理选择
const handleSelect = (checked) => {
  emit('select', props.item, checked)
}

// 处理编辑
const handleEdit = () => {
  emit('edit', props.item)
}

// 处理行点击
const handleRowClick = () => {
  // 可以在这里添加行点击逻辑
}

// 处理快速操作
const handleQuickAction = (command) => {
  if (command === 'delete') {
    emit('delete', props.item)
  } else {
    emit('quick-action', command, props.item)
  }
}
</script>

<style scoped>
.item-row {
  display: flex;
  align-items: center;
  min-height: 60px;
  border-bottom: 1px solid #f0f0f0;
  transition: background-color 0.2s;
  cursor: pointer;
}

.item-row:hover {
  background-color: #f5f7fa;
}

.item-cell {
  padding: 12px;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  border-right: 1px solid #f0f0f0;
}

.selection-cell { width: 60px; flex-shrink: 0; }
.name-cell { min-width: 120px; flex: 1; }
.category-cell { width: 100px; flex-shrink: 0; }
.stock-cell { width: 80px; flex-shrink: 0; }
.min-stock-cell { width: 90px; flex-shrink: 0; }
.location-cell { width: 100px; flex-shrink: 0; }
.time-cell { width: 100px; flex-shrink: 0; }
.actions-cell { width: 150px; flex-shrink: 0; }

.table-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .item-cell {
    padding: 8px 4px;
    font-size: 12px;
  }
  
  .name-cell { min-width: 80px; }
  .category-cell { width: 60px; }
  .stock-cell { width: 50px; }
  .min-stock-cell { width: 60px; }
  .location-cell { width: 60px; }
  .time-cell { display: none; }
  .actions-cell { width: 100px; }
  
  .item-row {
    min-height: 50px;
  }
  
  .table-actions {
    flex-direction: column;
    gap: 4px;
  }
  
  .table-actions .el-button {
    width: 100%;
    margin: 0;
  }
  
  .table-actions .el-dropdown {
    width: 100%;
  }
  
  .table-actions .el-dropdown .el-button {
    width: 100%;
  }
}
</style>
