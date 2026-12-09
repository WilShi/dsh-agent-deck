# Agent Deck 详解

## 它是什么

Agent Deck 是 DSH 里的"coding agent 控制面"：你本机已经装好、登录好的 CLI agent
（Claude Code、Codex、Kimi……）各自很强，但分散在终端里，上下文割裂、审批分散、
改动难审阅。Deck 给它们一个统一界面：线程、worktree、审批、diff、交付，一处搞定。

它**不是**新的 agent，也**不卖 token**：每个线程背后是你自己的 agent 进程、
你自己的订阅。这正是 T3 Code 的核心思路，本插件将其移植进 DSH 并做了 DSH 原生增强。

## 工作原理

```
DSH GUI（Agent Deck 页面）
   │  同源 HTTP + SSE（/agent-deck/api）
Deck Host（cordis 插件）
   │  线程存储（~/.dsh/agent-deck/）
   │  git / gh（DSH subprocess，凭据清洗）
   │  ACP（JSON-RPC over stdio，@agentclientprotocol/sdk）
   ▼
agent 子进程（每线程一个，长驻）
   claude → claude-agent-acp 适配器 → Claude Code（你的登录态）
   codex  → codex-acp 适配器 → Codex CLI（你的登录态）
   kimi   → kimi acp 原生（需 Kimi 账号登录）
   自定义 → 任意 ACP server 命令
```

- **线程生命周期**：创建（可选 worktree）→ 启动 agent 进程 → ACP initialize →
  session/new（或重启后 session/load 恢复）→ 每轮 session/prompt，流式 session/update
  全量落盘（事件日志）并推送 SSE → 归档/删除（进程 EOF→terminate 兜底）。
- **审批**：agent 发 session/request_permission → 按线程策略自动答复，或挂起为
  审批卡片等你点击；取消回合/归档/关停时所有待审批一律答复 cancelled（协议要求）。
- **模式**：session/new 返回的 modes 目录存进线程元数据；会话建立后按线程 mode
  调 session/set_mode（如 default=手动确认，编辑/命令都会发权限请求）；运行中可在
  底部下拉切换；current_mode_update 通知同步回元数据。auto 模式经分类器自动放行，
  想看到真实审批卡请切 default。
- **交付**：diff = 工作树 vs worktree 基线（merge-base），含未跟踪文件清单；
  commit = add -A + commit；push = origin 分支；PR = gh pr create（复用 gh 登录态）。
- **交接**：同一 worktree 换 agent：旧进程退出，新 agent 以"交接备注 + 前任输出摘要"
  开场，文件与 git 状态原样保留。

## 与 T3 Code 的对照

| T3 Code | Agent Deck |
|---|---|
| 桌面/Web/手机 App | DSH GUI 页面（桌面 + 浏览器 + 手机浏览器） |
| SQLite 事件溯源 | JSON 元数据 + 每线程 JSONL 事件日志（可审计、可手改） |
| 隐藏 ref 逐回合 checkpoint diff | 整线程 vs 基线 diff（checkpoint 为后续增强） |
| LLM 生成 PR 文案 + REST | 用户可编辑 PR 文案 + gh CLI |
| 注册表安装 agent | 探测本机 CLI + 随插件安装适配器 + 自定义命令 |
| 单 WS 多路复用 | SSE + REST（DSH 第三方插件已验证通道） |
| —— | **聊天驱动**：DSH 主 agent 可用 deck_* 工具开线程/追问/审批/交付 |
| —— | **agent 交接**：同 worktree 跨 agent 续作 |

## 排障

- **页面不出现**：Plugins 页看行状态；确认 `pnpm run build` 已产出 lib/client.js；
  浏览器 DevTools 里 `/plugins/dsh-agent-deck/client.js` 应为 200。
- **agent 显示未检测到**：CLI 不在 PATH？在插件配置 agents.<id>.command 写绝对路径；
  或点"重新检测"。GUI 启动的进程 PATH 与终端不同（nvm 环境常见）。
- **initialize 超时**：看线程里的 error 事件（附 agent stderr 尾部）。常见原因：
  适配器未安装（插件目录 pnpm install）、CLI 路径错误。
- **session/new 报 Authentication required**：agent 没登录。终端里跑 `claude` /
  `codex login` / `kimi login` 完成登录再试。
- **审批卡片不出现**：线程策略是不是 allow/reject？切回 ask。
- **codex 线程报 Operation not permitted**：codex 需要写 `~/.codex`（会话/IPC）。
  若运行环境限制了家目录写入，可用 `CODEX_HOME` 指向可写目录（auth.json/config.toml
  可符号链接回原处）；在插件配置 `agents.codex.env.CODEX_HOME` 设置。
  DSH 正常桌面环境下 subprocess 不受此限，无需设置。
- **push 失败**：仓库没有 origin remote，或远端拒绝（权限/保护分支）。
- **PR 失败**：`gh auth status` 检查登录；分支需先 push。
- **重启后线程还在吗**：在。元数据与事件日志落盘；下次追问自动 session/load 恢复
  agent 侧上下文（agent 支持时），否则新开 agent 会话并保留完整历史展示。

## 数据目录

```
~/.dsh/agent-deck/
├── threads.json        # 线程元数据（原子写）
├── repos.json          # 已注册仓库
└── events/<id>.jsonl   # 每线程追加式事件日志（seq 单调）
```

worktree 位于 `<repo>/.git/agent-deck/worktrees/<threadId>`，分支 `deck/<threadId>`；
删除线程时默认一并清理（可选保留）。
