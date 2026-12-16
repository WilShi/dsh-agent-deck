# Changelog

## 0.3.0 — 2026-12-16

**DSH 0.3.0-rc.2 兼容（同时保持 0.2.2-rc.5 可用）**。完整审计与证据见 [docs/COMPAT.md](docs/COMPAT.md)。

### 兼容性

- `engines.dsh` 放宽为 `>=0.1.5-rc.3 <0.4.0-0`：0.3.0-rc.2 的兼容性预检不再跳过本 bundle。
- `mcpManager.toClientConfig` 在 0.3.0 被移除：MCP 工具桥改用 `manager.config.servers.get()` /
  `manager.registrations` 里的解析 entry 自建 transport 配置（含 `${credential:REF}` 展开）；
  0.2.x 走 `toClientConfig(name, entry)`（原单参调用是旧 bug，一并修好）。
- 0.3.0 WebRoute 默认 `auth: 'required'` 且 handler 第三参是 admitted Peer：路由显式声明
  `auth: 'required'`；远端鉴权改为 `peer → connection.isAuthenticated → connection.admit(req)` 能力检测双轨
  （0.3.0 已无 `connection.isAuthenticated`）。
- client module entry id 统一为包名 `@wilshi/dsh-agent-deck`：修好 `clientModules.rebuilt()` 与
  `/agent-deck/api/debug/graph` 的查找（此前用短名 `dsh-agent-deck`，一直是 no-op）。
- 会话交接（`dsh/sessions`）改为尊重 `DSH_HOME`（未设置回退 `~/.dsh`），并兼容 0.3 projcache 中
  `workingDirectory.val` 的字符串形态。

### 测试

- 0.3.0-rc.2 隔离 DSH_HOME + Playwright 实测：bundle active、侧栏入口与主控制台/新建线程弹窗/命令面板/主题/
  MCP 探测全部正常，console 0 error；`listPlugins`：`enabled:true, fiberPhase:"active"`。
- 0.2.2-rc.5 隔离回归：同源码 active，`/state`、`/mcp/tools`、repo add/branches 均 200。
- 新增 `tests/host/compat030.test.js`（远端鉴权双轨 + MCP 客户端配置双轨）。

## 0.2.0 — 2026-12-15

- 多模型 UX 评审修复：线程流程、对话框、审批与响应式布局。
- 更早版本（0.1.x）历史见 `git log`。
