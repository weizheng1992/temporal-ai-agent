# Temporal AI Agent

这是一个基于 **Next.js 16 + Temporal TypeScript SDK** 的 AI Agent 示例项目。项目实现了一个可在 Web 页面中对话的 HR 助手，并通过 Temporal Workflow 管理会话状态、LLM 调用、工具执行和用户确认流程。

## 功能特性

- Web 聊天界面：支持用户输入、Agent 回复、加载状态和错误提示。
- Goal 选择：前端可选择不同 Agent 目标，例如预约 PTO、查询 PTO、检查工资卡集成状态。
- Temporal Workflow：使用 Temporal 管理 Agent 会话、Signal、Query 和 Activity。
- LLM 调用：统一通过 `prompt_llm` Activity 调用 OpenAI 兼容接口，方便在 Temporal Web UI 中查看执行历史。
- Tool Confirm：当 Agent 准备执行工具时，Web 端会显示确认按钮，用户确认后才执行工具。
- Mock 工具：内置 `CurrentPTO`、`FuturePTOCalc`、`BookPTO`、`CheckPayBankStatus` 等示例工具。
- 会话查询：前端通过 API 查询 Workflow 中的 conversation history。

## 技术栈

- Next.js 16
- React 19
- TypeScript
- Bun
- Temporal TypeScript SDK
- TanStack Query
- Zustand
- shadcn/ui
- Tailwind CSS
- AI SDK + OpenAI Compatible Provider

## 环境要求

- Node.js 18+
- Bun
- Temporal CLI / Temporal Server
- OpenAI 兼容的 LLM API

## 环境变量

在项目根目录创建 `.env` 文件：

```bash
OPENAI_API_KEY=your_api_key
LLM_MODEL=gpt-4o
LLM_BASE_URL=https://api.openai.com/v1

TEMPORAL_ADDRESS=localhost:7233
TEMPORAL_NAMESPACE=default
TEMPORAL_TASK_QUEUE=ai-agent-task-queue

NEXT_PUBLIC_API_URL=/api
NEXT_PUBLIC_API_TIMEOUT_MS=30000
```

如果你使用本地 OpenAI 兼容网关，可以把 `LLM_BASE_URL` 改为对应地址，例如：

```bash
LLM_BASE_URL=http://localhost:11211/api/openai/v1
LLM_MODEL=your-model-name
```

## 安装依赖

```bash
bun install
```

## 启动方式

需要分别启动 Temporal Server、Temporal Worker 和 Next.js Web 应用。

### 1. 启动 Temporal Server

```bash
temporal server start-dev
```

Temporal Web UI 默认地址：

```text
http://localhost:8233
```

### 2. 启动 Temporal Worker

```bash
bun run worker
```

Worker 会注册 Workflow 和 Activities，包括：

- `prompt_llm`
- `execute_native_tool`
- `agent_validatePrompt`
- `agent_toolPlanner`

其中新的 Agent 主流程会直接使用 `prompt_llm`，因此在 Temporal Web UI 的 Workflow History 中可以看到绿色的 `prompt_llm` Activity 记录。

### 3. 启动 Web 应用

```bash
bun run dev
```

Web 应用默认地址：

```text
http://localhost:3000
```

## 使用流程

1. 打开 `http://localhost:3000`。
2. 在底部选择一个 Goal，例如 `Schedule PTO`。
3. 点击 `Start New Chat` 或直接输入消息开始对话。
4. 示例输入：

```text
My email is wei@example.com. I want to schedule PTO from June 10, 2026 to June 14, 2026.
```

5. 当 Agent 准备执行工具时，页面会显示 `Confirm Tool` 按钮。
6. 点击确认后，Workflow 会收到 confirm signal，并执行对应工具 Activity。
7. 可以在 Temporal Web UI 中查看 `prompt_llm` 和 `execute_native_tool` 的执行历史。

## 主要 API

- `GET /api/goals`：获取可选 Goal 列表。
- `POST /api/start-workflow`：启动新的 Agent Workflow，可传入 `goalId`。
- `POST /api/send-prompt`：向 Workflow 发送用户消息，可传入 `goalId`。
- `POST /api/confirm`：发送用户确认 Signal。
- `POST /api/end-chat`：结束当前会话。
- `GET /api/get-conversation-history`：查询当前会话历史。
- `GET /api/get-latest-tool-data`：查询最近一次工具相关数据。
- `GET /api/agent-goal`：查询当前 Workflow 的 Agent Goal。

## 项目结构

```text
src/app/api/                 Next.js API Routes
src/app/page.tsx             主聊天页面
src/components/chat/         聊天 UI 组件
src/components/ui/           shadcn/ui 基础组件
src/lib/api.ts               前端 API 客户端
src/store/chatStore.ts       聊天输入和错误状态
src/temporal/activities/     Temporal Activities
src/temporal/goals/          Agent Goal 定义和注册表
src/temporal/prompts/        LLM Prompt 生成器
src/temporal/tools/          Mock 工具实现
src/temporal/worker/         Temporal Worker 入口
src/temporal/workflows/      Temporal Workflow
```

## 测试和检查

项目目前使用轻量的 source-level regression checks，可通过 `bunx tsx` 直接运行。

常用检查：

```bash
bunx tsc --noEmit
bunx tsx src/temporal/activities/prompt-llm-activity-name.test.ts
bunx tsx src/temporal/activities/record-agent-message.test.ts
bunx tsx src/components/chat/LLMResponse.confirm-ui.test.ts
bunx tsx src/app/page.confirm-action.test.ts
bunx tsx src/app/page.polling.test.ts
bunx tsx src/app/page.disabled-state.test.ts
bunx tsx src/temporal/goals/goal-selection.test.ts
```

## 注意事项

- 修改 Workflow 或 Activity 后，需要重启 `bun run worker`，否则 Temporal Worker 仍会使用旧代码。
- Temporal Web UI 显示的是 Workflow Event History，不会自动展示 React Web 页面中的完整聊天 UI。
- 新的 workflow run 才会体现最新代码行为；旧 run 的 history 不会被补写。
- 如果看不到 Confirm UI，请先确认 conversation history 中最后一条 Agent 回复是否为：

```json
{
  "next": "confirm",
  "tool": "CurrentPTO"
}
```

## GitHub

仓库地址：

```text
https://github.com/weizheng1992/temporal-ai-agent.git
```
