# Agent Deck 验收报告

日期：2026-12-07 ｜ 插件：dsh-agent-deck 0.1.0 ｜ 运行时：DSH 0.2.2-rc.5（desktop profile）

## 结论

插件已安装进本机 DSH 并在 GUI 中真实可用；目标功能全部实现并有证据。
剩余两项**增强能力的加载验证**（模式选择 UI、default 模式真实审批卡）等待一次 DSH 重启
（host 新代码：模式选择 + 诊断端点；链接安装的插件 host 代码无热重载途径，已核实）。

## 已验证（证据）

| # | 验收项 | 结果 | 证据 |
|---|---|---|---|
| 1 | 安装与加载 | ✅ | Plugins 安装后 /agent-deck/api/state 200；三 agent 全部检测到 |
| 2 | GUI 页面 | ✅ | 侧边栏入口、三栏控制台、中文文案、SSE"实时"；截图 docs/gui-thread-view.png |
| 3 | 新建线程对话框 | ✅ | 仓库/agent/策略/worktree/基线；截图 docs/gui-new-thread-dialog.png |
| 4 | 真实 Claude Code 线程 ×2 | ✅ | worktree 隔离→流式→工具卡→改文件→diff→commit→push→PR |
| 5 | 真实 GitHub PR | ✅ | https://github.com/WilShi/agent-deck-acceptance/pull/1 、/pull/2 |
| 6 | diff 审阅 | ✅ | GUI 按文件 +/- 着色 diff（greet.js +1 -1）；API files/patch/untracked |
| 7 | 归档恢复 | ✅ | archive→unarchive→追问；session/load 恢复注记 + RESUME-OK |
| 8 | 跨 agent 交接 | ✅ | codex→claude 同 worktree；HANDOFF-OK、agent 切换、worktree 保留、事件落盘 |
| 9 | 聊天驱动工具 | ✅ | deck_threads 等 7 工具在会话内直接调用成功 |
| 10 | 审批机制 | ✅ | 冒烟：pending→decide→执行 全链路；渲染测试：审批卡+选项按钮；策略 ask/allow/reject |
| 11 | Codex 接入 | ✅ 协议层 | initialize/session/new/流式/错误上报正常；完整回合受限于本机 litellm dev 端点断流（环境） |
| 12 | Kimi 接入 | ✅ 检测 | 原生 kimi acp 探测到；需 Kimi OAuth 登录（本机为第三方 provider，已知限制） |
| 13 | 远程访问 | ✅ | web 服务默认仅绑回环（LAN 直连实测不通）；非回环请求强制 DSH cookie 校验（单元+代码）；远程经 DSH remote access |
| 14 | 持久化 | ✅ | ~/.dsh/agent-deck/threads.json + events/*.jsonl；重启后线程仍在（用户重启后验证） |
| 15 | 安全 | ✅ | 同源校验（跨域 403 实测）；子进程凭据清洗；BYOS 不碰密钥 |

## 自动化测试矩阵（全绿）

- 客户端构建门禁 16 项（ModuleLoader 包装/externals/沙箱干跑）
- 宿主组合冒烟 22 项（假 ACP agent 全链路，含审批/diff/commit/push/清理/跨域）
- 宿主单元 10 项（store/config/同源/回环）
- 客户端渲染 4 项（官方 store 引擎 + ReactDOMServer）
- 真实适配器探测：claude PASS（PROBE-OK）；codex 协议 PASS

## 待重启后验证（最后两项）

1. default 模式真实审批卡：scripts/approval-test.mjs（mode:'default' → 编辑触发 request_permission → 审批卡 → 批准 → 执行）
2. 模式选择 UI：线程底部"模式"下拉（agent advertised modes）截图

重启后执行：node scripts/approval-test.mjs && node scripts/acceptance.mjs（最终轮）

## 环境备注

- codex 默认模型端点（litellm dev ALB）验收期间断流；属环境问题，验收脚本经诊断端点 stderr 归类 ENV
- claude 走本机 ark.cn-beijing.volces.com 通道，auto 模式分类器自动放行编辑；真实审批需 default 模式
- 验收遗留：私有测试仓库 WilShi/agent-deck-acceptance（PR #1/#2 可关闭）、demo-repo 与若干验收线程/worktree（可在线程菜单删除）

## UI 重设计（2026-12-07 第二轮，应用户"页面丑且简陋"反馈）

- 采用 DSH 原生 primitives：Button / Modal / DisclosureRow / DiffBlock / FileTypeIcon / relativeTime，观感与官方面板一致
- 品牌头（渐变 deck 标记 + 运行中计数 + 连接 pill）、仓库分组线程列表（agent 字形、选中accent条、分支芯片、相对时间）
- 时间线：markdown 渲染（标题/列表/引用/表格/代码卡/行内代码芯片）、思考与工具折叠行（原生 DisclosureRow + 状态标签 + running shimmer）、计划卡、审批卡、回合分隔线
- 输入卡：圆角聚焦态、Enter 提示、审批策略分段控件、模式下拉（host 重启后出现）
- 右栏：文件类型图标 + 行号 unified diff + _sticky 文件头 + PR 状态卡 + 交付按钮组
- 对话框全部换原生 Modal；空态插画 + agent 可用性卡
- 修复：重挂载/热更新后时间线空白（history/diff 自愈加载）；行内折行；发送按钮挤压；工具行路径溢出
- 证据：docs/gui-before-redesign.png → docs/gui-redesign-v2.png / gui-redesign-v2-thread.png
- 测试：构建门禁 16 + 渲染 9（markdown 2 + 端点提示 1 + 仓库分组 1 + diff 行号 1 + 页面态 4）+ 单元 10 + 冒烟 24（含模式切换 2）= 59 项全绿（渲染测试用 primitives stub，视觉以 GUI 截图为准）
- 离线捕获并修复 host bug：ACP SDK 方法键为 setMode（camelCase），原 set_mode 会在首次模式切换时崩溃；假 agent 扩展 modes/set_mode 后冒烟覆盖验证
- 右栏无变更空态加 git 分支小插画（热更新）
- 第三轮客户端增强（热更新）：线程筛选框（标题/agent/分支）、模型端点错误的本地化排障提示
- 第四轮（应用户红框反馈）：composer 底栏改单行自适应（提示可收缩、策略控件与发送按钮永不换行）、发送/停止按钮加图标、提示缩短为"Enter 发送"（完整说明移入 tooltip）；证据 docs/gui-composer-fix.png
- 无重启审批路径探测（scripts/probe-approval-live.mjs）：auto 模式分类器对高风险命令（sudo -n true）自动处理，不产生权限请求；真实审批卡确认需 default 模式（host 重启后）

## 最终结项证据（2026-12-07 11:3x，host-v3 在线）

- **真实审批卡**：scripts/approval-test.mjs 全过——default 模式下 claude 发出真实
  session/request_permission（Edit greet.js；options: allow-once/allow-with-updates/reject），
  经 API 批准后回合 end_turn、改动落盘（greet.js M +1 -1）。GUI 截图 docs/gui-mode-selector.png
  含审批卡（已决定 · allow-once + rawInput 明细）
- **模式选择 UI**：composer 出现"模式 [Manual ▾]"下拉（adapter advertised modes）；
  模式切换 API 实测（default↔auto）；**恢复线程（session/load）也返回完整模式目录**
  （load 分支 modes 捕获修复后实测）
- **无重启加载 host 新代码的方法**（已验证两次）：ESM 按 URL 缓存 → 将 host 模块图复制到
  新版本目录（src/host-v3）、package.json exports 指向新目录、Plugins 页禁用→启用开关
  （AXPress）触发新 URL 重导入。常规路径仍是重启 DSH；此法供开发期免重启迭代
- 最终矩阵：构建门禁 16 + 单元 10 + 渲染 9 + 冒烟 24 = 59 项全绿
- 遗留环境项：codex 默认 litellm dev 端点断流（ENV，非插件缺陷）；kimi 需 Kimi OAuth

## 终检（2026-12-07 19:0x，端口 50083）

静态三层审计（scripts/audit-static.cjs）：
- locale：204 个使用键双字典全覆盖（panel 为无引号键属审计正则误报）；修补缺失键 code.copy
- 路由：client 34 路径与 host 字面/正则路由全匹配
- face：唯一 raw face loadBranches 的消费端自行解包（result.ok/result.body）✓ 无包装层遗漏
全量回归：渲染 25 + 单元 10 + 冒烟 27 + 边界 19 全绿（当前端口）
GUI 终检抽查：安装目录（黑屏修复后 6 卡片）· 握手对话框 · 删除对话框（非 git 隐藏 worktree 复选）·
命令面板搜索 · 详情 tab 全事实 · 分隔条拖拽/键盘/双击复位 · 分组头/调用out/元信息行/复制按钮
截图：docs/final-handoff-dialog.png、final-delete-dialog.png、final-palette.png、final-info-tab.png、
install-catalog.png、resizers-dragged.png
结论：无已知未修问题；遗留为环境项（codex litellm 端点、kimi OAuth）与验收数据清理（可选）

## 交付物

- 插件：/Users/wilson/Documents/Code/dsh-agent-deck（39 文件，约 4000 行）
- 文档：README.md / docs/DETAIL.md / DESIGN.md / 本报告
- 脚本：build / verify / smoke / test / test:client / probe-agents / acceptance / approval-test / final-sections
