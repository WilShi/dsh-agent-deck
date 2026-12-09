# 全量打通与体验计划（PLAN-ALL，2026-12-08 21:5x）

## 验证结论（已实证）
- mcpManager.register(name, entry)：ServerEntrySchema = {transport: stdio|streamable-http, command, args, env, cwd, url, headers, enabled, timeouts} ✓
  manager inject ['tools'] ⇒ 注册的 server 工具自动进 DSH 工具面 ✓；manager 不公开 client 实例 ⇒ callTool 需自连（sdk client）
- credentials：set/unset/resolve/watch；**无 list** ⇒ UI 不做枚举，只做显式 key 的 set/unset/resolve
- theme client service：provide('theme') + setTheme + store.preference ✓ ⇒ palette 主题项可行，且可程序化切浅色截图
- inputTriggers：registerSource/register ✓ ⇒ deck 文件源可注册进 DSH composer（反向 mention）
- sessions client service 存在但面不清晰 ⇒ 保留投影缓存方案（已验证），不改
- notifications 绑 account/remote ⇒ 本地 snooze 自研 toast 栈
- remote = liveshare LAN ≠ SSH ⇒ 远程块自研 ssh2（npm 1.17.0 可用）
- @modelcontextprotocol/sdk 1.32.2 ✓ ssh2 1.17.0 ✓
- file-upload client provide 面不清晰 ⇒ 附件保留自研（图片），非图片走路径 chip

## 阶段与验收
P4 theme（先做，解锁浅色截图）：inject 'theme'；palette 主题 light/dark/system；验收=浅色 live 截图+对比度复核
P1 MCP 双向：dep sdk；scripts/deck-mcp-server.mjs（stdio，6 工具走 HTTP）；host register('agent-deck')+cleanup；
   路由 GET /mcp/servers、POST /mcp/servers/:name/restart、POST /mcp/probe；client 配置对话框 MCP 区+面板入口；
   验收=manager.list status running + probe ok + DSH 工具面出现 mcp__agent-deck__* + GUI 截图
P2 凭据：路由 resolve/set/unset（显式 key）；配置对话框凭据区；验收=edge set/unset roundtrip + resolve
P3 composer 反向 mention：inject inputTriggers registerSource(deck 文件)；非图片附件路径 chip；验收=渲染+DSH composer trigger 列表含 deck 源
P5 通知：toast 栈+snooze（纯客户端）；验收=渲染+GUI 堆叠/snooze
P6 体验：线程拖拽排序（持久化）、历史 back/forward+swipe、diff worker 池（blob Worker）；验收=渲染+GUI 拖拽/切换
P7 issue：sdk client 连 DSH settings 里已配 Jira/Linear server → list issues → 播种任务；无配置=优雅空态；验收=空态+（有配置时）播种
P8 远程 SSH：ssh2；remote workspace {host,port,user,keyPath}；一期=远程 cwd 列表+远程 term；无 sshd 环境=edge skip 标记；验收=本机 sshd 若可用否则文档标记
P9 providers：npm 验证 cursor/kiro adapter 包存在性；存在则进安装目录；否则 plan-only 记录

## 实施状态（2026-12-08 22:3x，host-v20）
- P4 theme ✓ live（palette 浅/深/跟随系统；浅色 live 截图 p4-light-theme.png）
- P1 MCP 双向 ✓ live（deck-mcp-server 6 工具；manager.register；/mcp/servers|probe|restart；面板 p1-mcp-panel.png；connected toolCount 6）
- P2 凭据 ✓ live（set/unset/describe/resolve；对话框 p2-credentials.png；edge roundtrip ✓；GUI 存储→toast ✓）
- P5 toast 栈+snooze ✓ live（p5-toast-stack.png：堆叠+×+静音 10 分钟）
- P6 历史 back/forward+swipe ✓（head ←→ 按钮可见）；拖拽排序已实现（HTML5 DnD+localStorage）但 AX 合成鼠标不触发 dragstart＝GUI 未实证（记录限制）；diff worker 池延期（CSP blob 风险，保留主线程）
- P7 issues ✓ 代码+空态 live（p7-issues.png）；bridge 只读守卫 edge ✓（修 READ_ONLY 误匹配 'thread' 含 'read' 的真 bug）；DSH 无已配 Jira/Linear ⇒ 读路径 live 未测
- P3 反向 mention/路径 chip 延期：inputTriggers lexicon/onPick 语义无文档；ACP attachments 仅图片
- P8 远程 SSH 延期：本机 sshd absent；ssh2 1.17.0 可用，计划保留
- P9 providers 延期：cursor-agent 1.0.3 / kiro-cli 0.0.1 存在但 ACP 参数未验证
回归：35 渲染 + 10 单元 + 27 冒烟 + 33 边界 全绿

## 风险
- register 的 stdio server 生命周期随插件 effect；DSH 重启后重注册 ✓
- credentials set 写用户凭据库：仅显式用户操作+确认框
- worker 池 blob URL 在 carrier CSP 下可能受限 ⇒ fallback 主线程（保留现状）
- ssh2 原生依赖？ssh2 纯 JS ✓（cpu-features 可选加速跳过）
