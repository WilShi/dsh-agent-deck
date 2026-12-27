# DSH 版本兼容矩阵（COMPAT）

审计方法：npm 拉取各版本 `@deepseek-ai/dsh-client-ui-primitives`、`dsh-host-webserver`、
`dsh-client-modules`、`dsh-client-ui-theme`、`dsh-subprocess`，静态符号审计（脚本见 .compat-audit/，库外）；
运行时全量实测于 0.2.2-rc.5（全功能 GUI 验收）；0.3.0-rc.2 用隔离 DSH_HOME 启动 + `pluginManager/listPlugins` +
Playwright 浏览器实测（2026-12-16，见下）。

| DSH 版本 | primitives 六符号 | webserver prefix/register/port | client-modules factory/combo | theme setTheme | subprocess spawn | 结论 |
|---|---|---|---|---|---|---|
| 0.1.2-rc.1 | ✗ FileTypeIcon | ✓ | 未审计 | 未审计 | ✓ | 不支持（硬依赖缺失） |
| 0.1.5-rc.3 | ✓ | ✓ | ✓ | ✓ | ✓ | **支持下界** |
| 0.1.6-alpha.2 / 0.1.7-rc.2 | ✓ | ✓ | 未审计 | 未审计 | ✓ | 支持（符号在） |
| 0.2.0-rc.2 / 0.2.1-rc.5 | ✓ | ✓ | ✓ | ✓ | ✓ | 支持 |
| 0.2.2-rc.5 | ✓ | ✓ | ✓ | ✓ | ✓ | **运行时全量实测** |
| 0.2.3-alpha.1…4 | ✓ | ✓ | ✓ | ✓ | ✓ | 支持（符号在） |
| 0.3.0-rc.2 | ✓ | ✓ | ✓ | ✓ | ✓ | **0.3 隔离实测**（见下） |
| 0.4.0-rc.1 | ✓ | ✓ | ✓ | ✓ | ✓ | **0.4 隔离实测**（见下） |

声明范围：`engines.dsh = ">=0.1.5-rc.3 <0.5.0-0"`（0.4.0 起覆盖 0.4.x；下界未变）。

## 0.4.0-rc.1 适配（2026-12-27）

背景：0.4.0-rc.1 的 `engines.dsh` 预检 + 0.3.0-rc.3 → 0.4.0-alpha.3 的 46 条升级指南逐项核对。
本次仓库改动：`src/host-v27/runtime.js`（workspace 目录解析）、`src/client/deck-input-source.js`（新增）、
`src/client/entry.jsx`（inputTriggers 接线）、`src/client/components.jsx`（MCP 状态 tone）、`tests/host/compat040.test.js`、
`lib/client.js` 重建；版本 0.4.0 / acceptanceRev 20261227；`peerDependencies.@deepseek-ai/cordis` 放宽为 `>=4.1.0 <5.0.0`。

| 0.4 变化 | 影响 | 适配 |
|---|---|---|
| workspace 存储 v3：`Workspace.path` 与 `Workspace.status()` 移除，目录移到默认环境 | `repoList` 的 `w.path` → `undefined`，`/api/repos` suggestions 实测变 `[null]` | 读 `registry.environments.mainDirectory(w.defaultEnvironmentId)`；旧 0.3 `.path` 回退；按目录去重；单条环境错误跳过 |
| 0.4 input trigger 服务迁到 `@deepseek-ai/dsh-client-input-trigger`（标准 Web 组合仍含） | 旧 `ctx.get('inputTriggers')` 只注册 `#` lexicon 源：契约不符（缺 `candidates`）且 `#` 从不被 detect | 用 `ctx.inject(['inputTriggers'], …)` 可选挂载新 `@` 源（`candidates()` / `onPick()` → `{text}`）；不加硬依赖，0.3 旧服务同契约兼容 |
| `McpConnectionStatus.state` 为 `connected` | MCP 对话框状态 chip 永远 warn | tone 判定改为 `connected` |
| 其余 46 条 guide 项 | 未命中：不用 agentLoop.create / agentCarrier / parentAgentOptionsForDelegation / session/search / forge / timer / workspace-follow / workspace-files / transcript-width / scroll-marks / CUA / 等 | 全仓 host-v27 与 client grep 确认；`ctx.on` 未用第三参 bool |

### 0.4.0-rc.1 实测（DSH_HOME=/tmp/dsh-040-agent-deck-home，profile desktop040，端口 63461）

- `--dump-config`：err 无 `skipping profile bundle` / `disabling profile plugin`；dump 有 agent-deck 行。
- `pluginManager/listPlugins`：`include:dsh-agent-deck` → `enabled:true, fiberPhase:"active"`。
- `/state` / `/repos` suggestions：0.4 建出的默认工作区目录 `/Users/wilson/Documents/deepseek-harness/default-workspace`
  （修前 `[null]`）；`/dsh/sessions` 读到 0.4 projcache 的 session（shape 未变）。
- `/mcp/servers` → `agent-deck connected toolCount:6`；`/mcp/probe` → `ok:true`；`/mcp/tools`、`/mcp/call` 200
  （`deck_list_threads` 经桥调用成功）；`/credentials/describe` 200；`/debug/graph` 返 rev。
- git/subprocess：临时 git repo + 线程（worktree）创建成功；`/threads/<id>/files` 返回 `README.md`、`src/a.js`。
- Playwright（隔离 headless Chrome，关闭 0.4 首次启动「开始使用」模态）：侧栏 Agent Deck 入口、主控制台、线程页、
  新建线程弹窗（含新工作区候选路径）、命令面板、主题浅色切换正常；console 0 error / 0 warning。
  DSH composer 键入 `@` → 出现 `deck` 候选组（README.md / src/a.js）→ 点选后 composer 文本为绝对路径。
- 回归：`npm test` 21/21、`npm run test:client` 36/36、`node scripts/build-client.mjs && node scripts/verify-client.mjs` 全 PASS。

## 0.3.0-rc.2 适配（2026-12-16）

背景：0.3.0 的兼容性预检会因旧 `engines.dsh` 上界 `<0.3.0-0` 跳过整个 bundle（`skipping profile bundle`）。
本次把上界放宽到 `<0.4.0-0`，并逐项对照 0.2.2-rc.5 → 0.3.0-rc.2 的接口差异做了双轨适配。

| 0.3 变化 | 影响 | 适配 |
|---|---|---|
| `mcpManager.toClientConfig` 被移除 | MCP 工具桥 `mcp/tools` 500 | 0.3：从 `manager.config.servers.get()` / `manager.registrations` 取解析后的 entry，按原语义自建 transport 配置并展开 `${credential:REF}` 模板；0.2.2 仍走 `toClientConfig(name, entry)`（原代码只传 name 是旧 bug，一并修复） |
| WebRoute `auth` 默认 `required`；handler 新增第三参 `peer` | 路由鉴权语义变化 | 显式 `auth: 'required'`（0.2.2 忽略该字段）；非回环请求用 `peer` 或 `connection.admit(req)` 判授权 |
| `connection.isAuthenticated` 不存在 | 非回环请求会 500 | `isRemoteAuthorized()` 能力检测：`peer` → `isAuthenticated` → `admit(req)` |
| client module 的 id 是包名 `@wilshi/dsh-agent-deck` | `clientModules.rebuilt('dsh-agent-deck')` 与 `/debug/graph` 均 no-op | 改用 `pkg.name`；debug/graph 按实际 entry 查找 |
| projcache 仍在 `<DSH_HOME>/storages/session_projcache/sessions` | `dsh/sessions` 写死 `~/.dsh`，隔离环境读不到 | 尊重 `DSH_HOME`（未设置时回退 `~/.dsh`）；`workingDirectory.val` 兼容字符串 |
| Cordis 4.1→4.2 / React 19 / slot 标准 props / `ctx.tools.register` | 未使用已删 API（`ctx.root`、`Service.config` 等） | 无需改动；0.3 下 `ctx.tools.register(ToolDefinition)` 校验通过，7 个 deck_* 工具注册成功 |

### 0.3.0-rc.2 实测（DSH_HOME=/tmp/dsh-030-agent-deck，profile desktop030，端口 63430）

- `--dump-config`：不再出现 `skipping profile bundle "dsh-agent-deck"`；仅剩无关的 agentos-context skip。
- `pluginManager/listPlugins`：`entryId: "include:dsh-agent-deck"`, `moduleName: "@wilshi/dsh-agent-deck"`,
  `enabled: true`, `fiberPhase: "active"`。
- 浏览器（Playwright）：侧栏 “Agent Deck” 入口、主控制台（线程 0 / agent 目录 / 空态）、新建线程弹窗、命令面板、
  主题切换（`data-ds-theme-source=light`）、MCP 服务器对话框 + 探测（`ok:true`, 6 tools）均正常；console 0 errors / 0 warnings。
- HTTP API（带登录 cookie）：`/state` 200、`/agents` 200、`/repos` 200、`/mcp/servers` 200、
  `/mcp/tools` 200（6 tools）、`/debug/graph` 200（rev `cbb3dad6be1a`）、`/dsh/sessions` 读到 0.3 projcache、
  `/credentials/describe` 200。
- subprocess/git：加临时 git repo → `repoInfo`/`branches` 200（`ctx.subprocess` 行为无变）。
- 0.2.2-rc.5 回归：同源码在隔离 0.2.2-rc.5（profile desktop022，端口 63438）`listPlugins` active、`/state` 200、
  `/mcp/tools` 200（`toClientConfig(name, entry)` 修复后）、repo add/branches 200。

### 已知遗留（非 0.3 回归）

- `inputTriggers.registerSource` 仍是旧调用形态：`{trigger,name,lexicon,onPick}` 缺 `candidates`，`onPick` 返回
  `{insert:string}` 而非 `ReferenceInsert`。0.2.2 与 0.3 的该契约完全相同，属既有失效功能，本次未改。
- 克隆的 desktop030 profile 仍有一条旧 override `- id: dsh-agent-deck / name: dsh-agent-deck`：0.3 报
  `patch: name mismatch ... expected "@wilshi/dsh-agent-deck"` 并跳过该 override（bundle 自己的 insert 不受影响，
  插件仍 active）。需在 profile 收尾时把 name 改为 `@wilshi/dsh-agent-deck` 或删除该 override。
- 0.3 的 `mcpManager` 没有公开 `toClientConfig`；回退读 `manager.config.servers.get()` 与 `manager.registrations`
  （运行时字段），未来版本若改名需复测。OAuth 型 MCP server 的授权链未在此桥接路径复刻（0.2.2 同样没有）。

## 设计上的宽兼容措施
- 可选服务全部 `ctx.get(...)` 守卫：mcpManager / credentials / clientModules / inputTriggers 缺失时功能降级而非崩溃
- 0.3 双轨：`toClientConfig` 存在用 0.2.x 路径，不存在用 entry 重建；`isAuthenticated` → `admit` → admitted peer
- spawn 请求的 graceMs 为多余键（服务 schema 不认，各版本均忽略）＝无版本差异
- 客户端仅依赖 `window.__ModuleLoader__.load({id,factory})` 与 slots/locale/theme 注入面（0.1.5 起稳定）
- ACP SDK 自带依赖，与 DSH 版本解耦

## 未覆盖与理由
- 0.0.x / 0.1.0–0.1.4：primitives 缺 FileTypeIcon 等硬依赖；命名导入缺失会直接加载失败，不做降级 shim（收益低/风险高）
- 0.3.0 只实测 0.3.0-rc.2（当前 0.3 线最新）；0.4.0 只实测 0.4.0-rc.1；后续 rc / 正式版需复测
- 多版本运行时全量实测未做；以符号审计 + 0.2.2-rc.5 全量实测 + 0.3.0-rc.2 / 0.4.0-rc.1 隔离实测为准，如实标注
- 0.4 `ctx.inject(['inputTriggers'])` 的可选挂载只在标准 Web 组合实测；去掉 input-trigger 的空组合未跑，但路径为可选注入，缺服务时页面照常加载的设计见代码
