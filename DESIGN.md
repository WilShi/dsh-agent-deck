# Agent Deck — DSH 的 coding agent 统一控制台插件

> 独立 DSH 插件，借鉴 T3 Code（MIT, github.com/pingdotgg/t3code）的产品思路与架构。
> 本项目为独立作品，不使用 T3 Code 的名称、标识或品牌；参考源码位于 .t3code-reference（MIT）。

## 1. 定位

T3 Code 的核心洞察：agent 引擎已经足够强，缺的是它们之上的**编排层（control plane）**。
Agent Deck 把这个编排层做进 DSH：一个 GUI 页面 + 一组服务端能力，统一管理本机已登录的
coding agent（Claude Code / Codex / Kimi / 任意 ACP agent），不卖 token、不做中转。

## 2. 功能规格（对齐 T3 Code，标注 DSH 增强）

### P0 — 核心闭环（必须）
| # | 能力 | 说明 |
|---|------|------|
| F1 | 多 agent 接入 | ACP 统一协议：claude-code-acp / codex-acp 适配器 + kimi acp 原生 + 自定义 ACP 命令；自动探测本机已安装 CLI |
| F2 | BYOS | 直接用 agent 自己的登录态与订阅，插件不碰密钥 |
| F3 | 线程模型 | 线程 = 项目(repo) × agent × worktree × 会话历史；持久化、可恢复（ACP session/load） |
| F4 | 三栏控制台 UI | 左：仓库/线程列表；中：线程聊天流（计划、工具调用、流式输出）；右/下：diff 与详情 |
| F5 | 审批 | ACP session/request_permission → UI 审批卡片；每线程策略（每次询问/自动允许/拒绝） |
| F6 | Git 集成 | 每线程独立 worktree；diff 审阅；一键 commit → push → PR（gh CLI） |
| F7 | 新建线程 | 选仓库、选 agent、填任务、可选 worktree 隔离 |
| F8 | 远程访问 | 复用 DSH webserver/remote-access：浏览器（含手机）打开 DSH 即可操作 deck |

### P1 — DSH 增强（比 T3 Code 更贴合 DSH 的部分）
| # | 能力 | 说明 |
|---|------|------|
| F9  | 聊天驱动 | 注册 DSH 工具（deck_*）：主会话 agent 可列线程、开线程、追问、取 diff、汇总结果 |
| F10 | 跨会话统一看板 | 所有 deck 线程集中一个全局页面，不绑定单个 DSH 会话 |
| F11 | agent 交接 | 同一 worktree 内换 agent 继续（Claude 干一半交给 Codex），上下文以摘要交接 |
| F12 | 结果回流 | 线程完成后可一键把结果/diff 摘要带回 DSH 聊天会话 |

### P2 — 有余力再做
模型选择器（agent 支持时）、线程 fork、响应式移动布局、导出线程记录。

## 3. 本机环境事实（已验证）
- claude 2.1.278（无原生 acp 子命令 → 用 @zed-industries/claude-code-acp@0.16.2）
- codex 0.153.4（app-server/exec --json 原生；ACP 用 @zed-industries/codex-acp@0.16.0）
- kimi 2.6.2（原生 kimi acp；需 kimi login，本机当前为第三方 provider，可能受限）
- gh / git 已安装；node v22.22.3；pnpm 可用
- DSH 运行时 0.2.2-rc.5，cordis 4.1.0；完整源码在 dsh-v0.2.2-rc.5/
- 插件格式：package.json 的 dsh.bundle.patch → cordis.patch.yml（insert 行）
- 服务端插件形状：export function apply(ctx, config)；ctx.tools.register(...)
- 安装：Plugins → Add plugin → 选目录；本地插件落在 ~/.dsh/local-plugins/

## 4. 架构（已定稿并实现）

单 bundle 包（host + client 两半，一条 cordis insert 行同时激活）：

```
dsh-agent-deck/
├── package.json            # dsh.bundle.patch + dsh.client{platform:web}
├── cordis.patch.yml        # insert: dsh-agent-deck 一行
├── src/host/               # 纯 ESM JS，无构建步骤
│   ├── index.js            # name/inject=['webServer','subprocess','tools']/apply + resolveConfig
│   ├── runtime.js          # DeckRuntime：线程生命周期、审批路由、SSE 总线、交接
│   ├── acp.js              # AcpConnection：@agentclientprotocol/sdk client() + ndJsonStream
│   │                       #   over ctx.subprocess.spawn；全量 session/update；session/load 恢复
│   ├── agents.js           # 注册表：claude→claude-agent-acp 适配器 / codex→codex-acp 适配器 /
│   │                       #   kimi→原生 acp / customAgents；PATH 增广 + forwardEnv
│   ├── git.js              # GitOps：repoInfo/worktree/diff/commit/push/gh pr（subprocess 收集模式）
│   ├── store.js            # threads.json+repos.json 原子写；events/<id>.jsonl 追加、seq 单调
│   ├── api.js              # /agent-deck/api 前缀路由 + SSE；同源校验；回合发起即返回
│   └── tools.js            # 7 个 deck_* 聊天工具
├── src/client/             # React 18（shell 基线模块），esbuild CJS + ModuleLoader 包装
│   ├── entry.jsx           # slots: main(keyed 'agent-deck') + sidebar.panellist；SSE→store 折叠
│   ├── store.js            # defineStore（@deepseek-ai/dsh-client-store）
│   ├── DeckPage.jsx        # 三栏页面
│   ├── components.jsx      # 线程列表/时间线/工具卡/审批卡/diff/PR/对话框
│   ├── timeline.js         # 纯函数事件折叠（messageId 分段、null=不变、plan 替换）
│   ├── api.js / locale.js / styles.js
└── scripts/                # build-client / verify-client（16 门禁）/ smoke（22 断言）/ acceptance
```

关键决策（依据 research/ 三份报告）：
- **ACP 统一协议**而非各 agent 原生协议：T3 对 Claude/Codex 用原生 SDK/app-server，
  对注册表 agent 用 ACP；deck 全部走 ACP（官方适配器内部封装原生协议），一套客户端代码。
- **通信走自有前缀路由 + SSE**（skill-station 已验证的第三方通道），不用 typert codegen；
  ctx.remote.$on 事件白名单固定，第三方不可扩展。
- **自有存储**（JSON+JSONL）而非 storageDomain：事件追加密集，单文件 JSON 后端每次全量重写不合适。
- **审批自管**：ctx.approval.request 需要 DSH open turn，外部 agent 的权限请求不适用；
  deck 自持 pending 状态 + SSE + decide 端点。
- **git/gh 直接 subprocess**：核心无 commit/push/PR 服务；gh 环境按 forge-github 模式。
- T3 协议陷阱已吸收：opaque optionId、cancel 必须取消全部待审批、messageId 分段、
  v1 null=不变、session/load 重放抑制、auto-allow 优先 allow_once。

## 5. 验证证据（安装前已完成部分）

| 验证 | 结果 |
|---|---|
| 客户端构建门禁（verify-client.mjs） | 16 项 PASS |
| 宿主组合冒烟（假 ACP agent 全链路：线程/worktree/流式/审批/diff/commit/push/工具/持久化/跨域） | 22 项 PASS |
| 宿主单元测试（store/config/同源/回环） | 10 项 PASS |
| 客户端渲染测试（官方 store 引擎 + ReactDOMServer：空态/线程视图/审批/diff/三对话框/归档态） | 4 项 PASS |
| 真实 Claude Code 适配器探测（claude-agent-acp 0.115.0，本机登录态，真实回合） | PASS（PROBE-OK, end_turn） |
| 真实 Codex 适配器探测（codex-acp 0.16.0） | 协议层 PASS（initialize/session/new/流式/错误上报）；回合受限于本机 litellm dev 端点断流（环境问题，已分类 ENV） |
| 远程访问加固 | 非回环请求需 DSH 会话 cookie，否则 401 |

待安装后执行：scripts/acceptance.mjs（真实 claude 线程→审批→diff→commit→push→GitHub PR→归档恢复→agent 交接→持久化）+ GUI 页面验证。

## 6. 验收标准（草案）
1. Plugins 页安装成功，GUI 出现 Agent Deck 入口
2. 新建 Claude Code 线程（真实任务），流式输出可见，工具调用可见
3. 审批卡片出现并可批准/拒绝
4. worktree 隔离生效，diff 可审阅，commit/push/PR 流程可走通（PR 可用测试仓库）
5. Codex 线程同样走通；agent 交接演示
6. 重启 DSH 后线程历史仍在、可恢复
7. deck_* 工具在聊天会话中可用
8. 文档齐全（README + 安装/使用/排障）
