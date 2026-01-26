# 路径引用更新说明

## ✅ 已更新的文件

### 文档文件

1. **README.md** (根目录)
   - ✅ 更新了快速开始中的路径：`frontend/login.html`, `frontend/index.html`
   - ✅ 更新了项目结构说明，反映新的目录结构
   - ✅ 更新了文档链接：`./docs/AWS_DEPLOYMENT.md` 等
   - ✅ 更新了部署命令：`cd backend` 然后运行命令

2. **docs/QUICK_START.md**
   - ✅ 更新了安装依赖路径：`cd backend` 然后 `npm install`
   - ✅ 更新了前端文件路径：`frontend/login.html`
   - ✅ 更新了数据库路径说明

3. **docs/AWS_DEPLOYMENT.md**
   - ✅ 更新了所有部署命令，添加 `cd backend`
   - ✅ 更新了EC2部署路径
   - ✅ 更新了数据库路径：`backend/word_memory.db`
   - ✅ 更新了快速部署脚本

4. **README_BACKEND.md** (根目录)
   - ✅ 更新了本地开发命令：`cd backend` 然后运行
   - ✅ 更新了前端配置路径：`frontend/login.html`
   - ✅ 更新了故障排除命令

## 📁 当前目录结构

```
WORDS MEMORY/
├── frontend/          # 前端文件（所有HTML/CSS/JS）
│   ├── index.html
│   ├── login.html
│   ├── admin.html
│   ├── excel-converter.html
│   ├── styles.css
│   ├── login.css
│   ├── converter-styles.css
│   ├── script.js
│   ├── login.js
│   ├── admin.js
│   ├── converter-script.js
│   └── data.js
│
├── backend/           # 后端文件
│   ├── server.js
│   ├── package.json
│   └── Procfile
│
├── docs/              # 文档文件
│   ├── README.md (旧版本，可删除)
│   ├── README_EN.md
│   ├── README_BACKEND.md (如果存在)
│   ├── AWS_DEPLOYMENT.md
│   ├── QUICK_START.md
│   └── converter-README.md
│
├── samples/           # 示例数据
│   ├── sample_words.json
│   ├── sample_words.csv
│   ├── sample_words.txt
│   └── sample_excel_words.csv
│
├── README.md          # 主文档（GitHub显示）
├── README_BACKEND.md  # 后端API文档
├── .gitignore
└── data.json
```

## ✅ 前端文件引用检查

前端文件都在 `frontend/` 目录内，使用相对路径引用：
- ✅ `styles.css` → 同目录，路径正确
- ✅ `data.js` → 同目录，路径正确
- ✅ `script.js` → 同目录，路径正确
- ✅ `login.html` → `index.html` 中的跳转使用相对路径，正确

**无需修改前端文件中的引用！**

## 📝 使用说明更新

### 启动后端

```bash
cd backend
npm install
npm start
```

### 打开前端

直接在浏览器中打开：
- `frontend/login.html`
- `frontend/index.html`

### 部署到AWS

```bash
cd backend
eb init
eb create word-memory-env --instance-type t2.micro
eb deploy
```

## ⚠️ 注意事项

1. **README.md** 必须在根目录（GitHub要求）
2. **README_BACKEND.md** 可以在根目录或docs目录
3. 所有前端文件引用都是相对路径，无需修改
4. 后端命令需要在 `backend/` 目录内运行

## 🔄 如果文件移动失败

如果某些文件仍在根目录，可以：
1. 手动移动到对应目录
2. 或保持当前结构（所有文件在根目录）

两种方式都可以正常工作！
