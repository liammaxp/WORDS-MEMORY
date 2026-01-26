# 多语言单词背诵系统 / Multi-Language Word Memory System

[English](#english) | [中文](#中文)

---

<a name="english"></a>
## 🌍 English

A comprehensive multi-language word memory system with multi-user support, multi-device synchronization, modern minimalist interface, and various learning modes.

### ✨ Key Features

#### 🔐 User System
- **Multi-user Support**: Each user has an independent data space
- **Secure Authentication**: JWT Token authentication with 30-day validity
- **Multi-device Sync**: Login and sync data across different devices
- **Password Recovery**: Recover password through security questions

#### 📚 Word Management
- Add, edit, and delete words
- Support for multiple languages (English, Japanese, Korean, French, German, Spanish, Italian, Russian, Arabic, etc.)
- Difficulty levels (Easy, Medium, Hard)
- Example sentences and notes support
- Real-time search and filtering
- Filter by language and difficulty

#### 📥 Data Import/Export
- Import support for JSON, CSV, TXT formats
- Excel file converter (supports .xlsx, .xls, .csv)
- One-click export of all data
- Sample data files provided

#### 🎯 Multiple Learning Modes
- **Flashcard Mode**: Flip cards to learn
- **Test Mode**: Multiple choice testing with score display
- **Typing Practice**: Input practice mode with score display

#### 💾 Data Storage
- **Local Mode**: Uses LocalStorage, no server required
- **Server Mode**: Node.js + Express + SQLite backend
- **Data Isolation**: Each user's data is completely isolated
- **Auto Backup**: Supports data export backup

#### 🎨 Modern Interface
- Clean white design
- Straight borders, modern style
- Responsive design, supports various devices
- Smooth interaction experience

### 🚀 Quick Start

#### Option 1: Frontend Only Mode (No Server Required)

1. Simply open `frontend/login.html` or `frontend/index.html` in your browser
2. Login with default account: `admin` / `admin123`
3. Start using!

#### Option 2: Server Mode (Multi-device Sync)

##### 1. Start Backend Server

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Start server
npm start
```

Server will run on `http://localhost:5000`

##### 2. Configure Frontend

Add to the `<head>` section of `frontend/login.html`:

```html
<script>
  // Set API server URL
  window.API_BASE_URL = 'http://localhost:5000';
  
  // Switch to server mode
  localStorage.setItem('dataStorageType', 'server');
</script>
```

##### 3. Open Frontend

Open `frontend/login.html` in your browser, register a new account or login with the default account.

### 📖 Usage Guide

#### Adding Words

1. Fill in word information in the form on the right
2. Select language and difficulty
3. Optionally fill in example sentences and notes
4. Click "Save Word"

#### Importing Data

1. Click "Import Data" button
2. Select supported file format (JSON, CSV, TXT)
3. System will automatically parse and import words

#### Excel File Conversion

1. Click "Format Converter" button
2. Upload Excel file
3. Configure column mapping
4. Convert and import to system

#### Learning Modes

**Flashcard Mode**
- Click "Flashcard Mode" to start
- Click "Flip" to see the answer
- Click "Next" to continue learning

**Test Mode**
- Click "Test Mode" to start
- Select the correct answer
- System will display score and accuracy

**Typing Practice**
- Click "Typing Practice" to start
- Enter translation based on prompt
- Press Enter or click "Check" to submit answer

### 🌐 Deploy to AWS

The system supports deployment to AWS free tier. For detailed deployment guide, see:

- [AWS Deployment Guide](./docs/AWS_DEPLOYMENT.md)
- [Quick Start Guide](./docs/QUICK_START.md)
- [Backend API Documentation](./README_BACKEND.md)

#### Quick Deployment

```bash
# Navigate to backend directory
cd backend

# Using Elastic Beanstalk
eb init
eb create word-memory-env --instance-type t2.micro
eb setenv JWT_SECRET=your-secret-key-here
eb deploy
```

### 📁 Project Structure

```
WORDS MEMORY/
├── frontend/              # Frontend Files
│   ├── index.html         # Main page
│   ├── login.html         # Login page
│   ├── admin.html         # Admin page
│   ├── excel-converter.html  # Excel converter page
│   ├── styles.css         # Main styles
│   ├── login.css          # Login page styles
│   ├── converter-styles.css  # Converter styles
│   ├── script.js          # Main logic
│   ├── login.js          # Login logic
│   ├── admin.js          # Admin logic
│   ├── converter-script.js  # Converter logic
│   └── data.js           # Data management
│
├── backend/               # Backend Files
│   ├── server.js          # Express server
│   ├── package.json       # Node.js dependencies
│   └── Procfile           # Deployment config
│
├── docs/                  # Documentation
│   ├── AWS_DEPLOYMENT.md  # AWS deployment guide
│   ├── QUICK_START.md     # Quick start guide
│   └── converter-README.md  # Converter docs
│
├── samples/               # Sample Data Files
│   ├── sample_words.json  # JSON format example
│   ├── sample_words.csv   # CSV format example
│   ├── sample_words.txt   # TXT format example
│   └── sample_excel_words.csv  # Excel example
│
├── README.md              # This file (main documentation)
├── README_BACKEND.md      # Backend API documentation
├── .gitignore             # Git ignore file
└── data.json              # Data config file (optional)
```

### 🔧 Tech Stack

#### Frontend
- Pure HTML/CSS/JavaScript
- No framework dependencies
- LocalStorage / Server API

#### Backend
- Node.js + Express
- SQLite database
- JWT authentication
- bcrypt password encryption

### 📝 Supported File Formats

#### JSON Format

```json
[
  {
    "word": "hello",
    "translation": "你好",
    "language": "英语",
    "difficulty": "easy",
    "example": "Hello, how are you?",
    "notes": "Most common greeting"
  }
]
```

#### CSV Format

```csv
word,translation,language,difficulty,example,notes
hello,你好,英语,easy,"Hello, how are you?",Most common greeting
```

#### TXT Format (separated by |)

```
hello|你好|英语|easy|Hello, how are you?|Most common greeting
```

### 🔒 Security Features

- Passwords encrypted with bcrypt
- JWT Token authentication
- Complete user data isolation
- HTTPS support (production environment)

### 🌍 Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

### 📊 Version History

#### v2.0.0 (Current)
- ✨ Added multi-user support
- ✨ Added Node.js backend server
- ✨ Multi-device data synchronization
- ✨ Modern minimalist interface design
- ✨ Excel file conversion feature
- 🔒 Enhanced security and data isolation

#### v1.0.0
- Initial version release
- Multi-language word management
- Three learning modes implemented
- Data import/export support
- Responsive design

### 📄 License

MIT License - Free to use and modify

### 🤝 Contributing

Welcome to submit Issues and Pull Requests to improve this project!

### 📞 Support

For issues, please check:
- [Backend API Documentation](./README_BACKEND.md)
- [AWS Deployment Guide](./docs/AWS_DEPLOYMENT.md)
- [Quick Start Guide](./docs/QUICK_START.md)

---

<a name="中文"></a>
## 🇨🇳 中文

一个功能完整的多语言单词背诵系统，支持多用户、多设备数据同步，提供现代化的简洁界面和多种学习模式。

### ✨ 主要特性

#### 🔐 用户系统
- **多用户支持**：每个用户拥有独立的数据空间
- **安全认证**：JWT Token 认证，支持30天有效期
- **多设备同步**：登录后可在不同设备上同步数据
- **密码找回**：通过密保问题找回密码

#### 📚 单词管理
- 添加、编辑、删除单词
- 支持多种语言（英语、日语、韩语、法语、德语、西班牙语、意大利语、俄语、阿拉伯语等）
- 难度分级（简单、中等、困难）
- 例句和备注支持
- 实时搜索和过滤
- 按语言和难度筛选

#### 📥 数据导入导出
- 支持 JSON、CSV、TXT 格式导入
- Excel 文件转换器（支持 .xlsx, .xls, .csv）
- 一键导出所有数据
- 示例数据文件提供

#### 🎯 多种学习模式
- **闪卡模式**：翻转卡片学习
- **测试模式**：选择题形式测试，显示得分
- **打字练习**：输入练习模式，显示得分

#### 💾 数据存储
- **本地模式**：使用 LocalStorage，无需服务器
- **服务器模式**：Node.js + Express + SQLite 后端
- **数据隔离**：每个用户的数据完全隔离
- **自动备份**：支持数据导出备份

#### 🎨 现代化界面
- 简洁的白色设计
- 直线边框，现代化风格
- 响应式设计，支持各种设备
- 流畅的交互体验

### 🚀 快速开始

#### 方式一：纯前端模式（无需服务器）

1. 直接在浏览器中打开 `frontend/login.html` 或 `frontend/index.html`
2. 使用默认账户登录：`admin` / `admin123`
3. 开始使用！

#### 方式二：服务器模式（支持多设备同步）

##### 1. 启动后端服务器

```bash
# 进入后端目录
cd backend

# 安装依赖
npm install

# 启动服务器
npm start
```

服务器将在 `http://localhost:5000` 运行

##### 2. 配置前端

在 `frontend/login.html` 的 `<head>` 部分添加：

```html
<script>
  // 设置API服务器地址
  window.API_BASE_URL = 'http://localhost:5000';
  
  // 切换到服务器模式
  localStorage.setItem('dataStorageType', 'server');
</script>
```

##### 3. 打开前端

在浏览器中打开 `frontend/login.html`，注册新账户或使用默认账户登录。

### 📖 使用指南

#### 添加单词

1. 在右侧表单中填写单词信息
2. 选择语言和难度
3. 可选填写例句和备注
4. 点击"保存单词"

#### 导入数据

1. 点击"导入数据"按钮
2. 选择支持的文件格式（JSON、CSV、TXT）
3. 系统会自动解析并导入单词

#### Excel 文件转换

1. 点击"格式转换"按钮
2. 上传 Excel 文件
3. 配置列映射
4. 转换并导入系统

#### 学习模式

**闪卡模式**
- 点击"闪卡模式"开始
- 点击"翻转"查看答案
- 点击"下一个"继续学习

**测试模式**
- 点击"测试模式"开始
- 选择正确答案
- 系统会显示得分和正确率

**打字练习**
- 点击"打字练习"开始
- 根据提示输入翻译
- 按回车键或点击"检查"提交答案

### 🌐 部署到 AWS

系统支持部署到 AWS 免费层，详细部署指南请查看：

- [AWS 部署指南](./docs/AWS_DEPLOYMENT.md)
- [快速开始指南](./docs/QUICK_START.md)
- [后端 API 文档](./README_BACKEND.md)

#### 快速部署

```bash
# 进入后端目录
cd backend

# 使用 Elastic Beanstalk
eb init
eb create word-memory-env --instance-type t2.micro
eb setenv JWT_SECRET=your-secret-key-here
eb deploy
```

### 📁 项目结构

```
WORDS MEMORY/
├── frontend/              # 前端文件
│   ├── index.html         # 主页面
│   ├── login.html         # 登录页面
│   ├── admin.html         # 管理页面
│   ├── excel-converter.html  # Excel转换器页面
│   ├── styles.css         # 主样式
│   ├── login.css          # 登录页面样式
│   ├── converter-styles.css  # 转换器样式
│   ├── script.js          # 主逻辑
│   ├── login.js           # 登录逻辑
│   ├── admin.js           # 管理逻辑
│   ├── converter-script.js  # 转换器逻辑
│   └── data.js            # 数据管理
│
├── backend/               # 后端文件
│   ├── server.js          # Express 服务器
│   ├── package.json       # Node.js 依赖
│   └── Procfile           # 部署配置
│
├── docs/                  # 文档
│   ├── README_EN.md       # 英文文档
│   ├── README_BACKEND.md  # 后端 API 文档
│   ├── AWS_DEPLOYMENT.md  # AWS 部署指南
│   ├── QUICK_START.md     # 快速开始
│   └── converter-README.md  # 转换器文档
│
├── samples/               # 示例数据文件
│   ├── sample_words.json  # JSON格式示例
│   ├── sample_words.csv   # CSV格式示例
│   ├── sample_words.txt   # TXT格式示例
│   └── sample_excel_words.csv  # Excel示例
│
├── README.md              # 本文件（主文档）
├── README_BACKEND.md      # 后端 API 文档
├── .gitignore             # Git忽略文件
└── data.json              # 数据配置文件（可选）
```

### 🔧 技术栈

#### 前端
- 纯 HTML/CSS/JavaScript
- 无框架依赖
- LocalStorage / 服务器 API

#### 后端
- Node.js + Express
- SQLite 数据库
- JWT 认证
- bcrypt 密码加密

### 📝 支持的文件格式

#### JSON 格式

```json
[
  {
    "word": "hello",
    "translation": "你好",
    "language": "英语",
    "difficulty": "easy",
    "example": "Hello, how are you?",
    "notes": "最常用的问候语"
  }
]
```

#### CSV 格式

```csv
word,translation,language,difficulty,example,notes
hello,你好,英语,easy,"Hello, how are you?",最常用的问候语
```

#### TXT 格式（用 | 分隔）

```
hello|你好|英语|easy|Hello, how are you?|最常用的问候语
```

### 🔒 安全特性

- 密码使用 bcrypt 加密存储
- JWT Token 认证
- 用户数据完全隔离
- 支持 HTTPS（生产环境）

### 🌍 浏览器兼容性

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

### 📊 版本历史

#### v2.0.0 (当前版本)
- ✨ 新增多用户支持
- ✨ 新增 Node.js 后端服务器
- ✨ 支持多设备数据同步
- ✨ 现代化简洁界面设计
- ✨ Excel 文件转换功能
- 🔒 增强安全性和数据隔离

#### v1.0.0
- 初始版本发布
- 支持多语言单词管理
- 实现三种学习模式
- 支持数据导入导出
- 响应式设计

### 📄 许可证

MIT License - 可自由使用和修改

### 🤝 贡献

欢迎提交 Issue 和 Pull Request 来改进这个项目！

### 📞 支持

如有问题，请查看：
- [后端 API 文档](./README_BACKEND.md)
- [AWS 部署指南](./docs/AWS_DEPLOYMENT.md)
- [快速开始指南](./docs/QUICK_START.md)

---

**开始您的多语言学习之旅吧！** 🌍📚

**Start your multi-language learning journey!** 🌍📚
