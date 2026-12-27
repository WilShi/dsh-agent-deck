# dsh-agent-deck

> DeepSeek Harness 的 coding agent 统一控制台插件 —— 把 T3 Code 的产品思路做进 DSH。
> 独立作品，MIT 许可；不使用 T3 Code 的名称、标识或品牌（架构参考其 MIT 源码）。

一个 GUI 页面 + 一组服务端能力，统一管理本机**已登录**的 coding agent：
Claude Code、Codex、Kimi Code，以及任何 ACP（Agent Client Protocol）agent。
不卖 token、不做中转——agent 用你自己的订阅和登录态（BYOS）。

## 功能

| 能力 | 说明 |
|---|---|
| 多 agent 线程 | 每个线程 = 仓库 × agent × 会话；持久化，重启后可恢复（ACP session/load） |
| worktree 隔离 | 每线程独立 git worktree + 分支（`deck/<id>`），位于 `<repo>/.git/agent-deck/worktrees/`，不污染工作区 |
| 流式控制台 | 三栏页面：仓库分组线程列表 → 对话流（markdown 渲染、思考/工具折叠行、计划、审批卡、实时输出）→ 行号 diff 审阅与交付；DSH 原生 primitives（Button/Modal/DisclosureRow/DiffBlock/FileTypeIcon/relativeTime） |
| 审批 | agent 的权限请求变成审批卡片；每线程策略：每次询问 / 自动允许 / 自动拒绝 |
| 模式选择 | 线程底部切换 agent 会话模式（default 手动确认 / acceptEdits / auto / plan / bypass，随 agent  advertised）；新建线程可指定初始模式 |
| 诊断 | `GET /agent-deck/api/threads/<id>/diagnostics`：连接状态、会话 id、当前模式、agent stderr 尾部、待审批列表 |
| Git 交付 | diff 审阅（按文件、+/- 着色）、一键 commit → push → PR（gh CLI） |
| agent 交接 | 同一 worktree 换 agent 继续干（上下文摘要自动交接） |
| 聊天驱动 | 7 个 DSH 工具：deck_threads / deck_start / deck_send / deck_wait / deck_diff / deck_decide / deck_ship |
| 远程访问 | 复用 DSH 远程访问能力：web 服务默认仅绑定回环，远程经 DSH 自身的 remote access 通道；deck API 对非回环请求强制校验 DSH 会话 cookie |
| 实时同步 | SSE 事件流，多客户端同时观看同一线程 |

## DSH 版本兼容

`engines.dsh: >=0.1.5-rc.3 <0.5.0-0`。符号审计覆盖 0.1.5-rc.3 → 0.2.3-alpha.4、0.3.0-rc.2；
运行时全量实测于 0.2.2-rc.5，0.3.0-rc.2 与 **0.4.0-rc.1** 隔离环境实测（2026-12-16 / 2026-12-27）。
0.4.0 适配：`workspace` 存储 v3 移除 `Workspace.path` 后改用
`workspaceRegistry.environments.mainDirectory(defaultEnvironmentId)` 解析 DSH 工作区（旧 `.path` 仍回退）；
按 0.4 `InputTriggerSource` 契约重建 `@` 文件候选源（`candidates()` + `onPick()`，`ctx.inject` 可选挂载）；
MCP `connected` 状态 tone 修正；`subprocess` / `webServer` / `tools` / `mcpManager` / `credentials` /
`clientModules` / `slots` / `locale` / `theme` 接口逐项复核无变化。
0.3.0 适配：`mcpManager.toClientConfig` 移除后的 MCP 桥配置回退、WebRoute `auth: 'required'` + admitted peer 鉴权、
`connection.isAuthenticated` 移除、client module id 等；可选服务（MCP/凭据/clientModules/inputTriggers）缺失时自动降级。
明细见 [docs/COMPAT.md](docs/COMPAT.md) 与 [CHANGELOG.md](CHANGELOG.md)。

## 环境要求

- DSH 0.4.0-rc.1（desktop / web profile）；0.2.2-rc.5 / 0.3.0-rc.2 兼容路径保留
- Node ≥ 22（插件依赖已随目录安装）
- 至少一个已安装并登录的 agent CLI：`claude` / `codex` / `kimi`
- PR 功能需要 `gh` 已安装并登录（`gh auth login`）

适配器说明：Claude Code 通过官方 `@agentclientprotocol/claude-agent-acp` 驱动；
Codex 通过 `@zed-industries/codex-acp`（已停更但可用，直接驱动你本机的 codex）；
Kimi 用原生 `kimi acp`（需要 Kimi 账号登录，`kimi login`）。

## 安装

1. 构建（首次或改码后）：`pnpm install && pnpm run build`
2. DSH → **Plugins → Add plugin** → 输入本目录绝对路径
3. 安装后左侧边栏出现 **Agent Deck** 图标；新会话的工具列表出现 `deck_*`

## 使用

- **新建线程**：右上角 New thread → 选仓库（可现场添加路径）→ 选 agent → 填任务 → 可选 worktree/基线/审批策略 → Start
- **追问**：底部输入框，Enter 发送；运行中可 Stop
- **审批**：黄色卡片列出 agent 提供的选项，点击即答复；策略可在底部或详情页切换
- **审阅与交付**：右侧 Changes 页签看文件列表与 diff；填提交信息 → Commit all → Push branch → Open PR
- **交接**：线程菜单 ⋯ → Hand off → 选另一个 agent（同一 worktree 继续）
- **聊天驱动**：直接对 DSH 说"用 deck 开一个 claude 线程改 X 仓库的 Y"，agent 会调用 deck_* 工具

## 配置（cordis 行 config）

| 字段 | 默认 | 说明 |
|---|---|---|
| dataDir | `$DSH_HOME/agent-deck` | 线程元数据与事件日志目录 |
| approvalPolicy | ask | 新线程默认审批策略 |
| branchPrefix | deck/ | worktree 分支前缀 |
| customAgents | [] | 自定义 ACP agent：{id, name, command(绝对路径), args, env} |
| agents | {} | 按 id 覆盖内置 agent：{command, args, env, disabled} |
| forwardEnv | [] | 显式转发给子进程的环境变量名（默认清洗 KEY/TOKEN/SECRET 类变量） |
| initTimeoutMs / sessionTimeoutMs | 30000 / 60000 | ACP 握手超时 |
| gitTimeoutMs / pushTimeoutMs / ghTimeoutMs | 120000 | git/gh 超时 |
| maxDiffBytes | 4MiB | diff 捕获上限 |

## 数据与安全

- 数据：`~/.dsh/agent-deck/threads.json`、`repos.json`、`events/<id>.jsonl`（追加式事件日志，可审计）
- 子进程经 DSH subprocess 服务：凭据清洗、受管进程组、退出兜底
- API 仅同源（浏览器 Origin/Sec-Fetch 校验）；非浏览器调用（本机 curl）放行
- 远程访问加固：非回环地址的请求必须携带有效 DSH 会话身份（0.4 由 admitted peer 提供；旧版回退 connection.isAuthenticated / connection.admit），否则 401
- 插件不接触你的模型密钥；agent 登录态留在各 CLI 自己的目录

## 已知限制

- Kimi 需要 Kimi OAuth 登录；仅配置第三方模型端点不够（session/new 会报 Authentication required）
- codex-acp 适配器已停更（上游迁移到 @agentclientprotocol/codex-acp，后者捆绑完整 codex 二进制，体积大）；当前版本驱动本机 codex 0.153.x 验证
- diff 是"整个线程 vs 基线"，暂无 T3 式逐回合 checkpoint diff
- 运行中追问需先 Stop（无 steer/queue）
- 手机端依赖 DSH web 的远程访问能力，无原生 App

## 开发

```sh
pnpm install          # 依赖（.npmrc 已指向工作区内 store/cache）
# host 代码更新后需重启 DSH 生效；开发期免重启技巧：复制 src/host 为 src/host-vN、
# exports 指向新目录、Plugins 页禁用→启用（ESM 按 URL 缓存，新目录即新模块图）
pnpm run build        # esbuild 客户端 bundle + 16 项构建门禁
pnpm run smoke        # 宿主组合冒烟：假 ACP agent 全链路 22 项断言
pnpm test             # 宿主单元测试（11 项，含 SSH 进程内服务器实测）
pnpm run test:client  # 客户端渲染测试（真实 store 引擎 + ReactDOMServer，35 项）
node scripts/probe-agents.mjs all   # 真实适配器探测（无需 DSH；claude 已验证通过）
node scripts/acceptance.mjs         # 安装后真实 agent 验收（见脚本头注释）
```

架构与验收记录：[DESIGN.md](DESIGN.md)、[ACCEPTANCE-GUI.md](https://raw.githubusercontent.com/WilShi/dsh-agent-deck/main/docs/ACCEPTANCE-GUI.md)、[OPTIMIZATION.md](OPTIMIZATION.md)。

## 截图 / Screenshots

| 主控制台（三栏：线程 × 时间线 × diff） | split diff 审阅 |
|---|---|
| ![main](https://raw.githubusercontent.com/WilShi/dsh-agent-deck/main/docs/acc-gui-thread.png) | ![split](https://raw.githubusercontent.com/WilShi/dsh-agent-deck/main/docs/acc-gui-split.png) |

| 检查点回滚（popover scope） | agent 目录（本地/全局安装） |
|---|---|
| ![rollback](https://raw.githubusercontent.com/WilShi/dsh-agent-deck/main/docs/acc-select-live.png) | ![catalog](https://raw.githubusercontent.com/WilShi/dsh-agent-deck/main/docs/acc-install-height.png) |

| SSH 远程执行 | 浅色主题 |
|---|---|
| ![ssh](https://raw.githubusercontent.com/WilShi/dsh-agent-deck/main/docs/acc-gui-remote-exec.png) | ![light](https://raw.githubusercontent.com/WilShi/dsh-agent-deck/main/docs/p4-light-theme.png) |

| 窄栏 compact composer | MCP 双向桥面板 |
|---|---|
| ![narrow](https://raw.githubusercontent.com/WilShi/dsh-agent-deck/main/docs/acc-gui-narrow.png) | ![mcp](https://raw.githubusercontent.com/WilShi/dsh-agent-deck/main/docs/p1-mcp-panel.png) |

更多验收截图见 [docs/](https://raw.githubusercontent.com/WilShi/dsh-agent-deck/main/docs/) 与 [ACCEPTANCE-GUI.md](https://raw.githubusercontent.com/WilShi/dsh-agent-deck/main/docs/ACCEPTANCE-GUI.md)。

## 安装 / Install

```bash
# 方式一：GitHub 直装（DSH 插件管理器支持 git 源）
dsh plugin install github:WilShi/dsh-agent-deck

# 方式二：npm
dsh plugin install @wilshi/dsh-agent-deck

# 方式三：本地链接开发
git clone https://github.com/WilShi/dsh-agent-deck.git
cd dsh-agent-deck && pnpm install && pnpm run build
dsh plugin link .
```

安装后在 DSH 侧栏打开 **Agent Deck**；插件通过 bundle patch 自动激活，无需手工改 profile。

English TL;DR: a unified control plane for local coding agents (Claude Code / Codex / Kimi / any ACP agent)
inside DeepSeek Harness: per-thread git worktrees, streaming timeline, approval cards, diff review,
commit/push/PR, checkpoints & rollback, embedded terminal, branch toolbar, MCP bridge (deck exposes its
tools to DSH sessions), SSH remote exec, credential store UI, and a one-click agent catalog with
local/global install scopes. BYOS: agents use your own subscriptions; no token resale, no proxy.

## 许可 / License

MIT © WilShi. 独立作品；不含 T3 Code 名称/标识/品牌，架构参考其 MIT 源码。

## 致谢

- [T3 Code](https://github.com/pingdotgg/t3code)（MIT）—— 产品思路与协议细节参考
- DSH 官方插件 skill-station / investment-workbench / client-ui-forge —— 打包与 UI 模式参考
