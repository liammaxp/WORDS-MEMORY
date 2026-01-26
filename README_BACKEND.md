# 后端API文档

## 快速开始

### 本地开发

```bash
# 进入backend目录
cd backend

# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 或直接启动
npm start
```

服务器将在 `http://localhost:5000` 运行

### 环境变量

创建 `.env` 文件（可选）：

```
PORT=5000
JWT_SECRET=your-secret-key-here
JWT_EXPIRES_IN=30d
DATABASE_PATH=./word_memory.db
NODE_ENV=development
```

## API端点

### 认证API

#### 1. 用户注册
```
POST /api/auth/register
Content-Type: application/json

{
  "username": "testuser",
  "email": "test@example.com",
  "password": "password123",
  "securityQuestions": [
    {
      "question": "您第一只宠物的名字是什么？",
      "answer": "mypet"
    }
  ]
}
```

响应：
```json
{
  "message": "注册成功",
  "access_token": "jwt-token-here",
  "user": {
    "id": 1,
    "username": "testuser",
    "email": "test@example.com"
  }
}
```

#### 2. 用户登录
```
POST /api/auth/login
Content-Type: application/json

{
  "username": "testuser",
  "password": "password123"
}
```

响应：
```json
{
  "message": "登录成功",
  "access_token": "jwt-token-here",
  "user": {
    "id": 1,
    "username": "testuser",
    "email": "test@example.com"
  }
}
```

#### 3. 忘记密码
```
POST /api/auth/forgot-password
Content-Type: application/json

# 第一步：验证密保答案
{
  "email": "test@example.com",
  "securityAnswer": "mypet",
  "questionIndex": 0
}

# 第二步：重置密码
{
  "email": "test@example.com",
  "securityAnswer": "mypet",
  "questionIndex": 0,
  "newPassword": "newpassword123"
}
```

#### 4. 获取当前用户信息
```
GET /api/auth/me
Authorization: Bearer {token}
```

### 单词API

#### 1. 获取单词列表
```
GET /api/words?language=英语
Authorization: Bearer {token}
```

响应：
```json
{
  "words": [
    {
      "id": 1,
      "word": "hello",
      "translation": "你好",
      "language": "英语",
      "difficulty": "easy",
      "example": "Hello, how are you?",
      "notes": "常用问候语",
      "studyCount": 0,
      "correctCount": 0,
      "userId": 1,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

#### 2. 保存单词（批量）
```
POST /api/words
Authorization: Bearer {token}
Content-Type: application/json

{
  "words": [
    {
      "word": "hello",
      "translation": "你好",
      "language": "英语",
      "difficulty": "easy",
      "example": "Hello, how are you?",
      "notes": "常用问候语",
      "studyCount": 0,
      "correctCount": 0
    }
  ]
}
```

响应：
```json
{
  "message": "保存成功",
  "saved": 1,
  "updated": 0
}
```

#### 3. 删除单词
```
DELETE /api/words/:id
Authorization: Bearer {token}
```

### 管理员API

#### 获取所有用户（仅管理员）
```
GET /api/users
Authorization: Bearer {admin-token}
```

### 健康检查

```
GET /api/health
```

响应：
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## 前端配置

### 切换到服务器模式

在浏览器控制台或前端代码中：

```javascript
// 设置API基础URL
dataManager.setApiBaseUrl('http://your-server-url:5000');

// 切换到服务器模式
dataManager.setStorageType('server');
localStorage.setItem('dataStorageType', 'server');
```

### 在HTML中配置

在 `frontend/index.html` 或 `frontend/login.html` 的 `<head>` 中添加：

```html
<script>
  // 设置API基础URL
  window.API_BASE_URL = 'http://your-server-url:5000';
  
  // 自动切换到服务器模式
  localStorage.setItem('dataStorageType', 'server');
</script>
```

## 默认账户

- 用户名: `admin`
- 密码: `admin123`

首次启动时会自动创建。

## 数据库

使用SQLite数据库，文件名为 `word_memory.db`。

### 数据库结构

**users表**:
- id (INTEGER PRIMARY KEY)
- username (TEXT UNIQUE)
- email (TEXT UNIQUE)
- password (TEXT) - bcrypt加密
- security_questions (TEXT) - JSON格式
- created_at (TEXT)
- last_login (TEXT)

**words表**:
- id (INTEGER PRIMARY KEY)
- user_id (INTEGER)
- word (TEXT)
- translation (TEXT)
- language (TEXT)
- difficulty (TEXT)
- example (TEXT)
- notes (TEXT)
- study_count (INTEGER)
- correct_count (INTEGER)
- created_at (TEXT)
- updated_at (TEXT)

## 安全注意事项

1. **JWT密钥**: 生产环境必须修改 `JWT_SECRET`
2. **HTTPS**: 生产环境应使用HTTPS
3. **密码加密**: 使用bcrypt加密存储
4. **CORS**: 根据需要配置CORS策略
5. **速率限制**: 建议添加API速率限制

## 故障排除

### 端口被占用

```bash
# 进入backend目录
cd backend

# 修改端口
export PORT=3000
npm start
```

### 数据库错误

```bash
# 进入backend目录
cd backend

# 删除数据库文件重新初始化
rm word_memory.db
npm start
```

### 依赖安装失败

```bash
# 进入backend目录
cd backend

# 清除缓存
npm cache clean --force

# 删除node_modules重新安装
rm -rf node_modules
npm install
```
