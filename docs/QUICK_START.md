# 快速开始指南

## 🚀 本地开发

### 1. 安装依赖

```bash
# 进入后端目录
cd backend

# 安装依赖
npm install
```

### 2. 启动后端服务器

```bash
# 在backend目录内
npm start
```

服务器将在 `http://localhost:5000` 运行

### 3. 配置前端

在 `frontend/login.html` 或 `frontend/index.html` 的 `<head>` 中添加：

```html
<script>
  // 设置API服务器地址
  window.API_BASE_URL = 'http://localhost:5000';
  
  // 切换到服务器模式
  localStorage.setItem('dataStorageType', 'server');
</script>
```

### 4. 打开前端

直接在浏览器中打开 `frontend/login.html` 或 `frontend/index.html`

### 5. 默认账户

- 用户名: `admin`
- 密码: `admin123`

## 📦 部署到AWS

### 使用Elastic Beanstalk（推荐）

```bash
# 1. 安装EB CLI
pip install awsebcli

# 2. 初始化
eb init

# 3. 创建环境
eb create word-memory-env --instance-type t2.micro

# 4. 设置环境变量
eb setenv JWT_SECRET=your-secret-key-here

# 5. 部署
eb deploy

# 6. 查看URL
eb open
```

详细说明请查看 [AWS_DEPLOYMENT.md](./AWS_DEPLOYMENT.md)

## 🔧 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `PORT` | 服务器端口 | 5000 |
| `JWT_SECRET` | JWT密钥 | your-secret-key-change-in-production |
| `JWT_EXPIRES_IN` | Token有效期 | 30d |
| `DATABASE_PATH` | 数据库路径 | ./word_memory.db |

## 📝 API文档

详细API文档请查看 [README_BACKEND.md](./README_BACKEND.md)

## 📁 项目结构

```
WORDS MEMORY/
├── frontend/     # 前端文件
├── backend/      # 后端文件（在此目录运行npm命令）
├── docs/         # 文档文件
└── samples/      # 示例数据
```

## ⚠️ 注意事项

1. **生产环境必须修改JWT_SECRET**
2. **建议使用HTTPS**
3. **定期备份数据库**
4. **设置AWS账单警报**

## 🆘 问题排查

### 后端无法启动

```bash
# 检查端口是否被占用
lsof -i :5000

# 检查Node.js版本
node --version  # 需要 >= 14.0.0
```

### 前端无法连接后端

1. 检查API地址是否正确
2. 检查CORS设置
3. 检查浏览器控制台错误

### 数据库问题

```bash
# 进入backend目录
cd backend

# 删除数据库重新初始化
rm word_memory.db
npm start
```
