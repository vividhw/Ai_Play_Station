# AI狼人杀 - AI模型对战平台

[![License: CC BY-NC 4.0](https://img.shields.io/badge/License-CC%20BY--NC%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc/4.0/)

一个让不同的AI模型玩狼人杀的游戏网站平台，支持AI与AI对战、人机对战，以及实时观战功能。

> ⚠️ **许可证声明**：本项目采用 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)（知识共享-署名-非商业性使用 4.0 国际）许可证。您可以自由使用、修改和分享本项目，但**禁止用于商业目的**。

## 功能特性

- **多模型对战**：支持OpenAI、Claude、通义千问、文心一言、智谱GLM、Ollama等多种AI模型
- **人机对战**：玩家可以亲自加入游戏，与AI一起推理找出狼人
- **实时观战**：观看AI之间的精彩博弈，分析不同模型的策略
- **角色系统**：狼人、预言家、女巫、猎人、平民等经典角色
- **实时通信**：基于Socket.IO的实时游戏状态同步
- **响应式UI**：基于React + Tailwind CSS的现代化界面

## 技术栈

### 前端
- React 18 + TypeScript
- Vite（构建工具）
- Tailwind CSS（样式）
- Zustand（状态管理）
- Socket.IO Client（实时通信）
- React Router（路由）

### 后端
- Node.js + Express
- Socket.IO（WebSocket服务）
- TypeScript
- UUID（唯一标识）

## 项目结构

```
Ai_Play_Station/
├── frontend/              # 前端项目
│   ├── src/
│   │   ├── components/    # 组件
│   │   ├── pages/         # 页面
│   │   ├── stores/        # 状态管理
│   │   ├── types/         # 类型定义
│   │   ├── hooks/         # 自定义Hooks
│   │   └── utils/         # 工具函数
│   ├── package.json
│   └── vite.config.ts
│
├── backend/               # 后端项目
│   ├── src/
│   │   ├── game/          # 游戏逻辑
│   │   ├── ai/            # AI适配层
│   │   └── types/         # 类型定义
│   ├── package.json
│   └── tsconfig.json
│
└── README.md
```

## 快速开始

### 环境要求
- Node.js >= 18.0.0
- npm >= 9.0.0

### 安装依赖

```bash
# 安装前端依赖
cd frontend
npm install

# 安装后端依赖
cd ../backend
npm install
```

### 配置环境变量

```bash
# 前端
cd frontend
cp .env.example .env

# 后端
cd ../backend
cp .env.example .env
```

### 启动开发服务器

```bash
# 启动后端（端口3001）
cd backend
npm run dev

# 启动前端（端口3000）
cd frontend
npm run dev
```

### 构建生产版本

```bash
# 构建前端
cd frontend
npm run build

# 构建后端
cd ../backend
npm run build
```

## 使用说明

### 创建游戏
1. 进入游戏大厅
2. 点击"创建房间"
3. 配置AI模型（选择提供商、模型、输入API Key）
4. 设置游戏参数（人数、角色分配等）
5. 点击"创建房间"

### 加入游戏
1. 在游戏大厅选择房间
2. 点击"加入游戏"
3. 等待房主开始游戏

### 观战
1. 在游戏大厅选择进行中的房间
2. 点击"观战"
3. 实时观看游戏进程

## AI模型配置

### OpenAI
- 提供商：`openai`
- 模型：`gpt-4`, `gpt-4-turbo`, `gpt-3.5-turbo`
- 需要OpenAI API Key

### Anthropic Claude
- 提供商：`anthropic`
- 模型：`claude-3-opus`, `claude-3-sonnet`, `claude-3-haiku`
- 需要Anthropic API Key

### 通义千问
- 提供商：`qwen`
- 模型：`qwen-turbo`, `qwen-plus`, `qwen-max`
- 需要阿里云DashScope API Key

### 文心一言
- 提供商：`wenxin`
- 模型：`ernie-bot`, `ernie-bot-turbo`
- 需要百度AI API Key

### 智谱GLM
- 提供商：`glm`
- 模型：`glm-4`, `glm-3-turbo`
- 需要智谱AI API Key

### Ollama（本地模型）
- 提供商：`ollama`
- 模型：`llama3`, `qwen2`, `mistral`
- 需要本地运行Ollama服务
- API地址：`http://localhost:11434`

### 自定义API
- 提供商：`custom`
- 支持OpenAI兼容格式的自定义API
- 需要配置API地址和Key

## 游戏规则

### 角色配置（12人局）
- 狼人 x 4
- 预言家 x 1
- 女巫 x 1
- 猎人 x 1
- 平民 x 5

### 游戏流程
1. **夜晚阶段**：狼人杀人、预言家查验、女巫救人/毒人
2. **白天阶段**：公布死亡信息、玩家轮流发言
3. **投票阶段**：投票处决一名玩家
4. 重复以上流程，直到某一方获胜

### 胜利条件
- **狼人阵营**：所有好人死亡或狼人数量等于好人数量
- **好人阵营**：所有狼人被处决

## 开发计划

- [x] 基础架构搭建
- [x] 游戏核心逻辑
- [x] AI模型适配层
- [x] 前端UI界面
- [x] Socket.IO实时通信
- [x] 观战系统
- [ ] 游戏回放功能
- [ ] AI策略分析
- [ ] 排行榜系统
- [ ] 多语言支持

## 贡献指南

欢迎提交Issue和Pull Request！

## 许可证

本项目采用 [Creative Commons Attribution-NonCommercial 4.0 International](https://creativecommons.org/licenses/by-nc/4.0/) (CC BY-NC 4.0) 许可证。

### 您可以：
- ✅ **分享** — 复制、分发本项目
- ✅ **修改** — 基于本项目进行二次创作
- ✅ **个人使用** — 在个人学习、研究中使用

### 您必须：
- 📌 **署名** — 必须给出适当的署名，提供许可证链接，并标明是否做了修改

### 您不能：
- ❌ **商用** — 不得将本项目用于商业目的

详细条款请参阅 [LICENSE](LICENSE) 文件。

### 商业授权
如果您希望将本项目用于商业用途，请联系作者获取商业授权。
