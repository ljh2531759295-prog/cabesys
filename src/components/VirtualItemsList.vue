<template>
  <div class="virtual-items-list">
    <!-- 表头 -->
    <div class="table-header">
      <div class="header-row">
        <div class="header-cell selection-cell">
          <el-checkbox 
            :model-value="isAllSelected"
            :indeterminate="isIndeterminate"
            @change="handleSelectAll"
          />
        </div>
        <div class="header-cell name-cell">物品名称</div>
        <div class="header-cell category-cell">分类</div>
        <div class="header-cell stock-cell">库存</div>
        <div class="header-cell min-stock-cell">最低库存</div>
        <div class="header-cell location-cell">位置</div>
        <div class="header-cell time-cell">创建时间</div>
        <div class="header-cell actions-cell">操作</div>
      </div>
    </div>

    <!-- 虚拟列表内容 -->
    <div 
      ref="scrollElementRef" 
      class="virtual-list-body" 
      v-loading="loading"
      :style="{ height: '500px', overflow: 'auto' }"
    >
      <div :style="{ height: `${virtualizer.getTotalSize()}px`, position: 'relative' }">
        <div
          v-for="virtualRow in virtualizer.getVirtualItems()"
          :key="virtualRow.index"
          :style="{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: `${virtualRow.size}px`,
            transform: `translateY(${virtualRow.start}px)`
          }"
        >
          <ItemRow
            :item="items[virtualRow.index]"
            :selected="selectedItems.has(items[virtualRow.index]?.id)"
            @select="handleItemSelect"
            @edit="$emit('edit-item', $event)"
            @delete="$emit('delete-item', $event)"
            @quick-action="$emit('quick-action', $event)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useVirtualizer } from '@tanstack/vue-virtual'
import { ElCheckbox } from 'element-plus'
import ItemRow from './ItemRow.vue'

const props = defineProps({
  items: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['selection-change', 'edit-item', 'delete-item', 'quick-action'])

// 选择状态管理
const selectedItems = ref(new Set())
const scrollElementRef = ref()

const isAllSelected = computed(() => {
  return props.items.length > 0 && selectedItems.value.size === props.items.length
})

const isIndeterminate = computed(() => {
  return selectedItems.value.size > 0 && selectedItems.value.size < props.items.length
})

// 虚拟化配置
const virtualizer = useVirtualizer({
  count: computed(() => props.items.length),
  getScrollElement: () => scrollElementRef.value,
  estimateSize: () => 60,
  overscan: 5
})

// 处理全选
const handleSelectAll = (checked) => {
  if (checked) {
    selectedItems.value = new Set(props.items.map(item => item.id))
  } else {
    selectedItems.value.clear()
  }
  emitSelectionChange()
}

// 处理单项选择
const handleItemSelect = (item, checked) => {
  if (checked) {
    selectedItems.value.add(item.id)
  } else {
    selectedItems.value.delete(item.id)
  }
  emitSelectionChange()
}

// 发送选择变化事件
const emitSelectionChange = () => {
  const selected = Array.from(selectedItems.value).map(id => 
    props.items.find(item => item.id === id)
  ).filter(Boolean)
  emit('selection-change', selected)
}

// 暴露方法
defineExpose({
  clearSelection: () => {
    selectedItems.value.clear()
    emitSelectionChange()
  },
  getSelectedItems: () => {
    return Array.from(selectedItems.value).map(id => 
      props.items.find(item => item.id === id)
    ).filter(Boolean)
  }
})
</script>

<style scoped>
.virtual-items-list {
  border: 1px solid #ebeef5;
  border-radius: 4px;
  overflow: hidden;
}

.table-header {
  background-color: #fafafa;
  border-bottom: 1px solid #ebeef5;
  position: sticky;
  top: 0;
  z-index: 10;
}

.header-row {
  display: flex;
  align-items: center;
  min-height: 60px;
  font-weight: 500;
  color: #909399;
}

.header-cell {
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

.virtual-list-body {
  position: relative;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .header-cell {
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
}
</style>
