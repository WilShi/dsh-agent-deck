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

声明范围：`engines.dsh = ">=0.1.5-rc.3 <0.4.0-0"`（0.3.0 起覆盖 0.3.x；下界未变）。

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
- 0.3.0 只实测 0.3.0-rc.2（当前 0.3 线最新）；0.3 后续 rc / 正式版需复测
- 多版本运行时全量实测未做；以符号审计 + 0.2.2-rc.5 全量实测 + 0.3.0-rc.2 隔离实测为准，如实标注
