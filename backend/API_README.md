# 仓库管理系统 API 文档

## 基础信息
- **基础URL**: `http://localhost:3000`
- **数据格式**: JSON
- **字符编码**: UTF-8

## 通用响应格式

### 成功响应
```json
{
  "success": true,
  "data": {...} // 或 []
}
```

### 错误响应
```json
{
  "success": false,
  "message": "错误信息"
}
```

---

## 1. 分类管理 API

### 1.1 获取所有分类
- **URL**: `/api/categories`
- **方法**: `GET`
- **响应示例**:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "电子产品",
      "description": "各种电子设备和配件",
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### 1.2 获取单个分类
- **URL**: `/api/categories/:id`
- **方法**: `GET`
- **参数**: `id` (分类ID)
- **响应示例**:
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "电子产品",
    "description": "各种电子设备和配件",
    "created_at": "2024-01-01T00:00:00.000Z"
  }
}
```

### 1.3 创建分类
- **URL**: `/api/categories`
- **方法**: `POST`
- **请求体**:
```json
{
  "name": "电子产品",
  "description": "各种电子设备和配件"
}
```
- **响应示例**:
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "电子产品",
    "description": "各种电子设备和配件"
  }
}
```

### 1.4 更新分类
- **URL**: `/api/categories/:id`
- **方法**: `PUT`
- **参数**: `id` (分类ID)
- **请求体**:
```json
{
  "name": "更新后的分类名",
  "description": "更新后的描述"
}
```

### 1.5 删除分类
- **URL**: `/api/categories/:id`
- **方法**: `DELETE`
- **参数**: `id` (分类ID)
- **注意**: 如果分类下有物品，无法删除

---

## 2. 物品管理 API

### 2.1 获取所有物品
- **URL**: `/api/items`
- **方法**: `GET`
- **响应示例**:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "iPhone 15",
      "description": "苹果手机",
      "category_id": 1,
      "category_name": "电子产品",
      "quantity": 10,
      "location": "A区-01",
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### 2.2 获取单个物品
- **URL**: `/api/items/:id`
- **方法**: `GET`
- **参数**: `id` (物品ID)

### 2.3 创建物品
- **URL**: `/api/items`
- **方法**: `POST`
- **请求体**:
```json
{
  "name": "iPhone 15",
  "description": "苹果手机",
  "category_id": 1,
  "quantity": 10,
  "location": "A区-01"
}
```

### 2.4 更新物品
- **URL**: `/api/items/:id`
- **方法**: `PUT`
- **参数**: `id` (物品ID)
- **请求体**: 同创建物品

### 2.5 删除物品
- **URL**: `/api/items/:id`
- **方法**: `DELETE`
- **参数**: `id` (物品ID)

---

## 3. 出入库记录 API

### 3.1 获取所有出入库记录
- **URL**: `/api/transactions`
- **方法**: `GET`
- **响应示例**:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "item_id": 1,
      "item_name": "iPhone 15",
      "type": "IN",
      "quantity": 10,
      "operator": "张三",
      "notes": "新到货物品",
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### 3.2 获取单个出入库记录
- **URL**: `/api/transactions/:id`
- **方法**: `GET`
- **参数**: `id` (记录ID)

### 3.3 入库操作
- **URL**: `/api/transactions/in`
- **方法**: `POST`
- **请求体**:
```json
{
  "item_id": 1,
  "quantity": 10,
  "operator": "张三",
  "notes": "新到货物品"
}
```
- **说明**: 自动增加物品库存

### 3.4 出库操作
- **URL**: `/api/transactions/out`
- **方法**: `POST`
- **请求体**:
```json
{
  "item_id": 1,
  "quantity": 3,
  "operator": "李四",
  "notes": "销售出库"
}
```
- **说明**: 自动减少物品库存，库存不足时返回错误

### 3.5 更新出入库记录
- **URL**: `/api/transactions/:id`
- **方法**: `PUT`
- **参数**: `id` (记录ID)
- **请求体**:
```json
{
  "operator": "更新后的操作人",
  "notes": "更新后的备注"
}
```
- **注意**: 只能更新操作人和备注，不能修改数量和类型

### 3.6 删除出入库记录
- **URL**: `/api/transactions/:id`
- **方法**: `DELETE`
- **参数**: `id` (记录ID)
- **说明**: 删除时会自动回滚库存变化

---

## 4. 错误码说明

| 状态码 | 说明 |
|--------|------|
| 200 | 请求成功 |
| 400 | 请求参数错误 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

## 5. 测试示例

### 完整流程测试
1. 创建分类: `POST /api/categories`
2. 创建物品: `POST /api/items`
3. 入库操作: `POST /api/transactions/in`
4. 出库操作: `POST /api/transactions/out`
5. 查看记录: `GET /api/transactions`

### Postman 测试集合
建议按以下顺序测试：
1. 分类管理 → 物品管理 → 出入库操作
2. 先创建数据，再测试查询、更新、删除功能
3. 测试边界情况（库存不足、删除有关联的分类等）