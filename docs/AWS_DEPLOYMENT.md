# AWS部署指南 - Node.js后端

本指南将帮助您将Node.js Express后端部署到AWS免费层。

## 📋 部署选项

### 选项1: AWS Elastic Beanstalk（推荐，最简单）

#### 步骤1: 准备部署文件

确保 `backend/` 目录包含以下文件：
- `server.js` - Express应用
- `package.json` - Node.js依赖和配置
- `Procfile` - 进程文件（用于Elastic Beanstalk）

#### 步骤2: 安装AWS CLI和EB CLI

```bash
# 安装AWS CLI
npm install -g awscli
# 或使用pip
pip install awscli

# 安装Elastic Beanstalk CLI
pip install awsebcli
```

#### 步骤3: 配置AWS凭证

```bash
aws configure
# 输入您的AWS Access Key ID和Secret Access Key
# 选择区域（如 us-east-1）
```

#### 步骤4: 初始化Elastic Beanstalk

```bash
# 进入backend目录
cd backend

# 初始化
eb init

# 选择：
# - 区域：选择最近的区域（如 us-east-1）
# - 平台：Node.js
# - 平台版本：Node.js 18（或最新版本）
# - 应用名称：word-memory-system
# - 使用CodeCommit：No（除非您使用）
```

#### 步骤5: 创建环境并部署

```bash
# 确保在backend目录内
# 创建环境（使用免费层t2.micro）
eb create word-memory-env --instance-type t2.micro

# 或者手动配置
eb create word-memory-env \
  --instance-type t2.micro \
  --envvars JWT_SECRET=your-secret-key-here
```

#### 步骤6: 设置环境变量

```bash
# 设置JWT密钥（重要！）
eb setenv JWT_SECRET=your-very-secure-secret-key-here

# 设置数据库路径（可选）
eb setenv DATABASE_PATH=/var/app/current/word_memory.db

# 设置端口（可选，Elastic Beanstalk会自动处理）
eb setenv PORT=8080
```

#### 步骤7: 部署更新

```bash
# 每次更新代码后
eb deploy
```

#### 步骤8: 查看应用URL

```bash
eb status
# 或
eb open
```

#### 步骤9: 查看日志

```bash
# 查看日志
eb logs

# 实时日志
eb logs --stream
```

---

### 选项2: AWS EC2（更多控制）

#### 步骤1: 启动EC2实例

1. 登录AWS控制台
2. 进入EC2服务
3. 启动实例：
   - **AMI**: Amazon Linux 2023 或 Ubuntu 22.04 LTS
   - **实例类型**: t2.micro（免费层）
   - **存储**: 8GB gp3（免费层）
   - **安全组**: 开放端口22（SSH）和5000（Node.js）

#### 步骤2: 连接到EC2实例

```bash
ssh -i your-key.pem ec2-user@your-ec2-ip
# 或 Ubuntu
ssh -i your-key.pem ubuntu@your-ec2-ip
```

#### 步骤3: 安装Node.js

```bash
# Amazon Linux 2023
sudo yum update -y
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18

# Ubuntu
sudo apt update
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 验证安装
node --version
npm --version
```

#### 步骤4: 安装PM2（进程管理器）

```bash
sudo npm install -g pm2
```

#### 步骤5: 上传项目文件

```bash
# 在本地使用scp上传整个项目
scp -i your-key.pem -r . ec2-user@your-ec2-ip:/home/ec2-user/word-memory
```

#### 步骤6: 在EC2上设置应用

```bash
# 进入项目目录
cd /home/ec2-user/word-memory

# 进入backend目录
cd backend

# 安装依赖
npm install --production

# 设置环境变量
export JWT_SECRET=your-secret-key-here
export DATABASE_PATH=/home/ec2-user/word-memory/backend/word_memory.db
export PORT=5000
export NODE_ENV=production
```

#### 步骤7: 使用PM2运行应用

```bash
# 确保在backend目录内
# 启动应用
pm2 start server.js --name word-memory

# 设置开机自启
pm2 startup
pm2 save

# 查看状态
pm2 status
pm2 logs word-memory
```

#### 步骤8: 配置Nginx反向代理

```bash
# 安装Nginx
sudo yum install nginx -y  # Amazon Linux
# 或
sudo apt install nginx -y  # Ubuntu

# 创建配置文件
sudo nano /etc/nginx/conf.d/word-memory.conf
```

内容：

```nginx
server {
    listen 80;
    server_name your-domain.com;  # 或使用EC2的公共IP

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

重启Nginx：

```bash
sudo systemctl restart nginx
sudo systemctl enable nginx
```

---

### 选项3: AWS Lambda + API Gateway（无服务器）

> 注意：Lambda适合API，但需要修改代码结构。可以使用Serverless Framework。

#### 使用Serverless Framework

```bash
# 安装Serverless Framework
npm install -g serverless

# 初始化
serverless create --template aws-nodejs

# 部署
serverless deploy
```

---

## 🔐 安全配置

### 1. 设置强密钥

```bash
# 生成随机密钥
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 设置为环境变量
export JWT_SECRET=生成的密钥
```

### 2. 配置HTTPS（使用AWS Certificate Manager）

1. 在ACM中申请SSL证书
2. 在Elastic Beanstalk或Load Balancer中配置HTTPS
3. 或使用CloudFront作为CDN

### 3. 数据库备份

```bash
# 定期备份SQLite数据库
cp word_memory.db backups/word_memory_$(date +%Y%m%d).db

# 或使用AWS S3自动备份
aws s3 cp word_memory.db s3://your-bucket/backups/
```

---

## 📊 监控和日志

### Elastic Beanstalk日志

```bash
# 查看日志
eb logs

# 实时日志
eb logs --stream
```

### PM2监控

```bash
# 查看进程状态
pm2 status

# 查看日志
pm2 logs

# 监控面板
pm2 monit
```

### CloudWatch监控

- 在AWS控制台启用CloudWatch
- 监控CPU、内存、请求数等指标

---

## 💰 AWS免费层限制

### EC2免费层
- **750小时/月** t2.micro实例
- **30GB** EBS存储
- **2GB** 数据传输

### Elastic Beanstalk
- 使用EC2免费层
- 无额外费用（仅EC2和存储费用）

### 注意事项
- 免费层仅限新用户12个月
- 超出免费层后会产生费用
- 建议设置账单警报

---

## 🚀 快速部署脚本

创建 `deploy.sh`:

```bash
#!/bin/bash

# 设置变量
APP_NAME="word-memory-system"
ENV_NAME="word-memory-env"
REGION="us-east-1"

# 生成JWT密钥
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")

# 进入backend目录
cd backend

# 初始化EB
eb init -p node-18 $APP_NAME --region $REGION

# 创建环境
eb create $ENV_NAME \
  --instance-type t2.micro \
  --envvars JWT_SECRET=$JWT_SECRET

# 部署
eb deploy

# 打开应用
eb open

echo "部署完成！JWT密钥: $JWT_SECRET"
echo "请保存此密钥，用于后续配置"
```

使用：

```bash
chmod +x deploy.sh
./deploy.sh
```

---

## 🔧 故障排除

### 应用无法启动

```bash
# 查看日志
eb logs

# SSH到实例
eb ssh

# 检查Node.js版本
node --version

# 检查进程
pm2 list
```

### 数据库问题

```bash
# 进入backend目录
cd backend

# 检查数据库文件权限
ls -la word_memory.db

# 重新初始化数据库（在服务器上）
node -e "require('./server.js')"
```

### 端口问题

确保安全组开放了正确的端口：
- Elastic Beanstalk: 自动配置
- EC2: 需要手动开放80和5000端口

### 依赖安装失败

```bash
# 清除缓存
npm cache clean --force

# 删除node_modules重新安装
rm -rf node_modules
npm install
```

---

## 📝 环境变量说明

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `PORT` | 服务器端口 | 5000 |
| `JWT_SECRET` | JWT密钥（必须修改） | your-secret-key-change-in-production |
| `JWT_EXPIRES_IN` | Token有效期 | 30d |
| `DATABASE_PATH` | 数据库文件路径 | ./word_memory.db |
| `NODE_ENV` | 环境模式 | development |

---

## 📝 后续优化

1. **使用RDS PostgreSQL**（超出免费层后）
2. **添加Redis缓存**
3. **使用S3存储静态文件**
4. **配置CDN加速**
5. **设置自动备份**
6. **使用Docker容器化部署**

---

## 📞 支持

如有问题，请查看：
- [AWS文档](https://docs.aws.amazon.com/)
- [Express文档](https://expressjs.com/)
- [Elastic Beanstalk文档](https://docs.aws.amazon.com/elasticbeanstalk/)
- [Node.js文档](https://nodejs.org/)
