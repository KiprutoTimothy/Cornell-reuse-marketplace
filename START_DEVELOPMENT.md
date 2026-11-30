# 快速启动指南 - Cornell Reuse Marketplace

## 🚀 一步启动

### 准备工作（首次运行）

```bash
# 进入后端目录
cd /workspaces/Cornell-reuse-marketplace/backend

# 创建 .env 文件
cp .env.example .env

# 安装依赖
npm install

# 初始化数据库
npm run db:push

# 添加示例数据
npm run db:seed

# 返回前端目录
cd ../frontend

# 安装依赖
npm install
```

### 运行开发环境

在**两个不同的终端**分别运行：

**终端 1 - 启动后端**
```bash
cd /workspaces/Cornell-reuse-marketplace/backend
npm run dev
```

**终端 2 - 启动前端**
```bash
cd /workspaces/Cornell-reuse-marketplace/frontend
npm run dev
```

## 📱 访问网页

打开浏览器访问：**http://localhost:5174**

## 🔐 演示账户

- **邮箱 1**: alice@cornell.edu
- **邮箱 2**: bob@cornell.edu
- **密码**: demo1234

## 📋 可用命令

### 后端
```bash
npm run dev              # 开发模式（带自动重启）
npm start               # 生产模式
npm test                # 运行测试
npm run db:push         # 同步数据库架构
npm run db:seed         # 添加示例数据
npm run db:reset        # 重置数据库
```

### 前端
```bash
npm run dev             # 开发服务器
npm run build           # 生产构建
npm run lint            # 代码检查
npm run preview         # 预览生产构建
```

## 🔗 API 端点

后端运行在 **http://localhost:3000**

- `GET /api/health` - 健康检查
- `GET /api/listings` - 获取商品列表
- `GET /api/listings/:id` - 获取商品详情
- `POST /api/auth/register` - 注册
- `POST /api/auth/login` - 登录

## ✅ 验证清单

运行后，检查以下是否工作正常：

- [ ] 访问 http://localhost:5174 能加载网页
- [ ] 能看到 3 个示例商品
- [ ] 能点击商品查看详情
- [ ] 能用演示账户登录
- [ ] 登录后能发布新商品
- [ ] 能在消息页面看到对话

## 🐛 常见问题

**Q: 前端加载不了，显示"Cannot GET /"**
A: 确保后端正在运行，并且前端的 vite.config.js 中代理设置正确

**Q: 数据库错误**
A: 运行 `npm run db:reset` 重置数据库

**Q: 看不到示例数据**
A: 运行 `npm run db:seed` 添加示例数据

**Q: 端口被占用**
A: 修改 .env 文件中的 PORT，或关闭占用该端口的程序

## 📚 项目结构

```
Cornell-reuse-marketplace/
├── backend/           # Express.js API 服务器
│   ├── src/
│   ├── prisma/        # 数据库架构和种子数据
│   └── tests/
├── frontend/          # React + Vite 前端应用
│   ├── src/
│   │   ├── pages/     # 页面组件
│   │   ├── components/ # 可复用组件
│   │   ├── api/       # API 调用函数
│   │   └── styles/    # CSS 样式
│   └── vite.config.js # 前端配置
└── docs/              # 文档
```

