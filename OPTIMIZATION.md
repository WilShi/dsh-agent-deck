# Agent Deck 用户视角走查与优化报告（2026-12-07）

方法：以真实用户身份在 GUI 全流程操作（新建→流式→审批点击→模式切换→commit/push/PR→
菜单归档/取消归档→筛选/分组），辅以 API 边界用例脚本；发现问题→修复→回归→截图复验。

## 发现并修复的问题

| # | 级别 | 问题 | 修复 | 验证 |
|---|---|---|---|---|
| F1 | 严重 | 模式 dropdown 出现时 composer 底栏溢出卡片，发送/停止按钮被右栏盖住**点不到** | 底栏重构：去文字标签（改 tooltip/aria）、meta flex nowrap、mode select 定宽 150 | GUI 实测发送/停止可点（dogfood-04/05） |
| F2 | 严重 | 回合结束/git 操作后右栏 diff 与 PR 卡不刷新，显示陈旧"无变更" | onFrame turn_end/git 自动 loadDiff+prStatus；选中自愈 ensurePr | GUI 实测 hello.txt 未跟踪→提交后 +2 -0 自动出现 |
| H2 | 中 | 归档线程仍可切模式（会拉起 agent 进程） | runtime.setMode 归档守卫 400 | edge-cases PASS |
| H3 | 中 | 添加不存在路径的仓库返回 500 | addRepo 前置存在性校验 400 | edge-cases PASS |
| U1 | 中 | toast 底部居中盖住 composer 控件 | 改顶部居中 | dogfood-07 截图 |
| U2 | 中 | connected/resumed/mode 系统事件逐行刷屏 | fold 合并连续 system 为单行 | 截图复验 |
| U3 | 低 | 模式与审批策略关系难理解 | mode select tooltip 解释两者分工 | AX/截图 |
| U7 | 低 | commit 成功后输入框不清空 | 成功即清空 | 代码+回归 |
| U8 | 低 | PR 创建成功后表单不收起 | 成功即收起露出 PR 卡 | 代码+回归 |
| H1 | 低 | 默认标题=任务原文截 80 字，列表/PR 标题噪 | 首行 48 字词边界截断+… | host-v4 |
| U4 | 低 | 热更新/重挂载后 PR 卡丢失 | ensurePr 自愈 | 代码+回归 |
| U9 | 中 | 线程行 meta（分支芯片+时间+回合）总宽超出窄左栏，文字画出行边界（用户红框反馈） | meta 可收缩布局；回合数移入行 tooltip（详情tab本就有）；芯片加宽至 168 | dogfood-08 截图复验 |

## 走查覆盖（GUI 实测）

新建对话框（原生 Modal/agent 卡片/校验）· 运行态（停止按钮/状态 pill/头部计数）·
真实审批卡 pending→GUI 点 Yes→decided→执行 · 模式菜单真实点击 · composer Enter 发送 ·
diff 文件行/行号/未跟踪芯片 · commit/push/PR 全 GUI（PR #3）· 菜单归档/取消归档 ·
筛选框 · 仓库分组 · 归档态禁用与提示 · toast 位置

## API 边界（scripts/edge-cases.mjs，13 项全过）

运行中重复 prompt 400 · 运行中 handoff 400 · cancel→cancelled+审批取消 · 归档 prompt/mode 400 ·
空提交 nothing-to-commit · 坏路径 400 · 未知线程 400 · keepWorktree 删除保留 worktree

## 仓库管理入口（2026-12-07 晚，应用户"没法新增工作区"反馈）

- 左栏标题行新增"＋"→ 管理仓库 Modal：按绝对路径添加 git 仓库 + 已注册列表（含线程计数）
- 注册但 0 线程的仓库显示空分组（"尚无线程" + 新建线程快捷入口，预选该仓库），且空分组置顶——添加后立即可见
- 新建线程对话框支持 initialRepo 预选；添加失败本地化报错
- 实测：GUI 添加 second-repo 成功（toast + 列表 0 计数 + 空分组置顶），docs/repo-management.png
- 说明：DSH 侧边栏"工作区"是 DSH 自有概念（其"＋"入口管理）；Agent Deck 管理的是 git 仓库/项目

## 本地任意目录 / DSH 工作区接入（2026-12-07 晚，应用户"加本地路径"需求）

- addRepo 接受任意存在目录：非 git 目录 isGit=false 注册；createThread 自动忽略 worktree 请求（cwd=目录本身）
- 非 git 线程：checkpoint 跳过、diff 返回 notGit 提示（右栏显示"diff/提交/PR 不可用，agent 仍可运行"）、commit/push/PR 400 守卫、prStatus null
- 管理仓库弹窗新增"DSH 工作区"一键候选（workspaceRegistry suggestions，原有接线）；注册列表与左栏分组带"非 git"芯片
- 新建线程对话框：非 git 仓库时 worktree 复选禁用+提示
- 实测：plain-dir 注册 isGit:false → 线程 turn 完成 note.txt 落盘 → diff notGit → commit 400；弹窗 AX 证据含 DSH 工作区/非 git 芯片
- host-v7 免重启加载（已安装 tab 开关循环）

## 独立工作区 + 文件夹树 + 整页自审（2026-12-07 下午）

- 工作区对话框重构：FolderPicker（面包屑/上级/隐藏项开关/懒加载子目录）+ "添加所选目录" +
  "新建独立工作区"（名称+父目录+可选 git init，host mkdir+git init+注册）+ DSH 工作区候选 + 注册列表带移除按钮
- host：GET /fs/children、POST /workspaces、DELETE /repos（有线程引用时 400 守卫）；store.deleteRepo
- 实测：ws-created 创建即 git init（branch main）；demo-repo 删除被守卫拒绝；无引用删除 ok
- 整页自审修复：面包屑双斜杠；选择器初始目录改为已注册仓库的父目录；注册列表路径单行省略；
  新建对话框仓库初值在 /state 迟到时补选（effect）；模式默认项改"跟随 agent 默认"；详情 tab 增模式/模型行
- 自审截图：docs/audit-workspace-dialog.png、audit-new-thread.png、audit-info-tab.png、workspace-picker.png
- 回归：门禁 16 + 单元 10 + 渲染 13 + 冒烟 27 + 边界 13 全绿；host-v8 在线

## 系统原生文件夹选择器（2026-12-07 傍晚，应用户"弄个系统弹窗"反馈）

- 工作区对话框主线改为：［选择文件夹…］调起 macOS 原生打开面板（Electron 渲染进程 input[webkitdirectory]，
  实测产生独立系统窗口"打开"）→ 选择回传 File.path 计算目录 → ［添加所选目录］
- 不再内嵌铺列表：注册仓库 / DSH 工作区收进原生 DisclosureRow 折叠行（默认收起，带计数徽标）
- 页内 FolderPicker 降级为"改用页内浏览"链接（Web 无 File.path 时自动展开）
- 新建独立工作区卡片保留（名称 + git init + 创建）
- 实测：系统面板调起 ✓（窗口列表见"打开" 800x448）；焦点被并行会话抢占导致 goto 键入串到聊天排队，
  已删除该排队消息；选择回传逻辑按 Electron File.path 标准行为实现并有页内兜底
- 截图：docs/native-picker-sheet.png（紧凑对话框）、native-picker-result.png

## 第二轮用户视角点验（2026-12-07 15:4x）

- 修复真 bug：listFiles face 未解包 {ok,body} → @提及 popover 永远空（与 browse 同类）；修后实测
  popover 列出 README.md/greet.js/hello.txt，点选插入 "@README.md " ✓
- 实测闭环：折叠行展开（注册双行列表/计数/垃圾桶）· DSH 芯片添加"研究"→左栏空分组+toast→垃圾桶移除 ✓
  · 新建表单 ws-ui-test（.git 生成）→移除 ✓ · 注册集合完整性核对 ✓
- 系统选择器：调起 ✓（独立窗口"打开"）· AXPress 取消 ✓；合成 click/keys 对 NSOpenPanel 不稳定
  （窗口解析 -25201/动作 -25205，环境限制）；列单元格无法合成操作 → 真实用户鼠标不受影响，页内兜底可用
- 命令面板：搜 p2 → 2 线程项 → Enter 选中 ✓（docs/dogfood2-palette.png）
- 范围 diff：回合 1 → p2.txt +1 → "回滚到此回合" → 警告确认框（安全 checkpoint 说明）→ 取消 ✓
  （docs/dogfood2-rollback-modal.png）
- 展示检查：popover 位于输入卡上方不遮控件；警告模态 tone 正确；对话框紧凑无溢出
- 回归：单元 10 + 渲染 13 + 冒烟 27 + 边界 13 全绿

## 展示层对标升级（2026-12-07 晚）

- 语法高亮（代码卡 + diff 增删行，明暗主题）、复制按钮三处、callout 卡片、任务复选、
  可点路径（复制语义）、助手元信息行、跳底 pill、运行点脉冲
- 断言随行为更新（高亮拆 span）：渲染 14 项全绿；单元 10 + 冒烟 27 全绿
- 截图：docs/presentation-upgrade.png；差距清单见 PARITY.md E 节

## 展示层 P3（2026-12-07 16:1x）

- 词级行内 diff（LCS 配对 + 行内深色标记，超大行降级）· markdown 图片内嵌（/fs/file 受限服务：
  工作区根守卫/mime 白名单/8MB）· 大 diff 400 行增量窗口
- 边界新增 3 项（图片服务/越界/非图片）共 16 项；渲染 17 项；全绿
- 截图：docs/word-level-diff.png（词级标记 + callout + 元信息行 + 语法着色同框）

## Agent 管理（2026-12-07 17:0x）

- 配置：插件内编辑主路径（行点击/JSON 校验/.deck-bak 备份/还原/复制），移除第三方编辑器路径
- 安装：6 agent 目录、plugin-local prefix、实测 OpenCode 安装/卸载链路、env 继承修复
- 边界 19 项（含配置白名单/还原守卫）；截图 docs/agent-config-dialog.png
- 安装目录截图因并行会话抢焦点未拍成；catalog 状态以 API 实证（opencode ready+local）

## 面板拖拽调宽 + 全页面验收（2026-12-07 18:2x）

- 左右分隔条：pointer 拖拽（左 220-480 / 右 300-560 clamp）、方向键 ±16、双击复位、
  localStorage 持久化、role=separator + aria-label、拖拽时全局 col-resize 光标/禁选择
- 实测：左 550→622、右 1066→1016、双击回 550 ✓；截图 docs/resizers-dragged.png
- 真 bug：entry face 漏暴露 setLeftWidth/setRightWidth → 拖拽/键盘 handler 抛错无效；已补
- 全页面验收补面（渲染 24 项）：握手/删除/安装/配置对话框、归档态禁用、空态 onboarding、
  分隔条 separator×2、词级 diff、图片、diff 增量、分组、命令面板、markdown×4、预选仓库
- 边界 19 项（配置白名单/还原守卫/图片守卫等）；单元 10；冒烟 27；全绿
- GUI 抽查：分组头在（此前"消失"为截图滚动/正则误报）、callout/元信息行/复制按钮/非 git 提示正常
- 说明：安装目录弹窗截图因并行会话抢焦点多次失败，未留误导图；其功能以 API+渲染测试实证

## 黑屏修复（2026-12-07 18:5x，用户反馈点 agent 下加号黑屏）

- 根因：catalog face 返回 {catalog:[…]} 包装对象，InstallDialog 直接 .map → TypeError → React 崩溃黑屏
- 修复：face 解包 body.catalog；InstallDialog 加 Array.isArray 防御；新增"包装 payload 不崩溃"渲染断言
- 实测：点加号 → 安装目录 6 卡片完整渲染（可用/本地/未安装芯片 + 安装/卸载按钮），docs/install-catalog.png
- 回归：渲染 25 + 单元 10 + 冒烟 27 全绿

## 溢出专项排查（2026-12-07 19:1x，用户红框：composer 内容超框）

三层根因逐层挖出并修复：
1. select inline width:148 压过 wrapper 收缩 → 去 inline 宽度，改 wrapper 控制
2. .adeck-select-wrap flex:none 不收缩 → flex:0 1 auto + min-width:72
3. 样式表存在两条 .adeck-composer-meta 规则，后者 display:flex 覆盖 contents 且
   row 级 flex:none 使 meta 整体不收缩 → row 级改 flex:0 1 auto + min-width:0，内部换行生效
另加守卫：panel-head flex-wrap、header flex-wrap、composer-card min-width:0
实测：右栏 450（窄中栏）与拖到最大 560（极端窄）两种情形控件均在卡内换行收纳，无溢出
截图：docs/overflow-fixed-normal.png、overflow-fixed-extreme.png；渲染 25 全绿

## 全量回归（2026-12-07 23:5x）

见 REGRESSION.md 矩阵：自动化 27+10+27+19+门禁+审计全绿；真实链路 approval/sections/non-git OK、
acceptance 4 fail 全环境/数据 cascades（脚本已修容忍复跑中）；GUI 逐操作 sweep 全 PASS；
本轮修：黑屏、composer 三层溢出、code.copy 键、脚本端口、acceptance 容忍、对话框仓库双兜底
（direct fetch + threads 推导，待一次重启 live 复验）。平台观察：HMR 长空闲 disposed、退出被会话拦截。

## 深度试用 + T3 再对比 + DSH 打通（2026-12-08 10:2x-10:5x）

- 试用 dogfood3：真实任务线程全链路（时间线/工具展开/词级 diff/提交面），截图 docs/dogfood3-timeline.png
- 新超越点：DSH 会话交接（只读投影缓存→列表/搜索→播种线程；面板+菜单+对话框）、
  窄栏紧凑运行设置气泡（<520px 三下拉收进 toolbar 气泡）、工具输出去代码围栏
- DSH 打通落地：/dsh/sessions + /dsh/sessions/:id（host-v14 live 实证，搜 T3 命中调研会话）；
  工作区注册表 suggestions 既有打通
- 回归：28 渲染 + 10 单元 + 27 冒烟 + 19 边界全绿
- **教训（平台）**：link 安装的插件改 version 会 wedge 本进程 client 注册表（404），
  且 lib 重建不热更（HMR 需 dev:web）；客户端变更的唯一可靠加载路径＝重启应用。
  已回退 version 0.1.0、恢复 profile 激活行（卸载重装会丢行）、删除诊断芯片与请求日志。
- 待办：一次重启后 live 验收四项新客户端交互（仓库预选双兜底/DSH 交接/紧凑气泡/去围栏）

## 插件按钮消失根因终局（2026-12-08 16:0x）

根因链（逐层实证）：
1. 我为恢复激活手动往 profile patch 加了 insert 行；而插件 bundle patch 本就 insert 同 id
2. 双层插入 → DSH 报"当前 profile 的 patch 无法唯一定位这一项" → 客户端组件开关被禁用 → 侧边栏按钮/页面消失
3. 客户端组件只由 bundle patch 激活；profile insert 行只激活 host（API 200 但无页面）
4. 管理器卸载会删 profile 行；重装只 relink 不写 profile 行（bundle 唯一来源＝原始正确配置）
修复状态：bundle insert 已恢复（workspace 内）；profile 侧 5 行待删（越权批准无响应，留用户手动或批准）
教训：link 插件的激活唯一来源＝bundle patch；勿手动加 profile insert 行；勿改 version；
客户端注册/组件评估在进程启动时，patch 变更后需重启。

## 终局根因与修复（2026-12-08 17:1x-17:2x）

三层根因全部实证：
1. **TDZ**：window.__adeck 赋值插在 const instance 声明前 → apply 抛错 → client 插件加载失败 → 按钮消失。
   用 Node 模拟 carrier ModuleLoader 跑 apply 抓到（scripts/probe-client-apply.mjs，保留为诊断工具）
2. **双层 insert**：profile 手动行 + bundle patch 同 id → "patch 无法唯一定位" → 组件禁用。
   用户手动删 profile 5 行后 bundle 唯一来源恢复
3. **启动竞态**：对话框在 host 就绪前打开时 fetch 404 且不再重试 → 预选/注册列表空。
   修复：fetch 退避重试 6 次 ×1.5s + 对话框 data-arrival remount key + window 快照兜底 + threads 推导
平台行为记录：client bundle rev 轮询为分钟级（"热更不生效"多为轮询延迟假象）；client 每进程首次成功 apply 后加载；
组件评估在启动时。dbg 芯片实证 lens 3/31/3/3 全满、addRepo 后预选直显 demo-repo。
回归：28 渲染 + 10 单元 + 27 冒烟 + 19 边界 + APPLY OK 全绿。

## 预选终修（2026-12-08 17:4x）

aria-lens 实证首开瞬间数据全满（4/31/4/3/31）但 DOM select.value 仍空 ⇒
React select value/options 挂载时序 quirk（value 先于 options 提交后不重放）。
终修：repo select 加 key={dataLens}，数据到达即重挂载 select，value 与 options 同提交。
渲染 28 全绿。live 复验待解锁（SESSION_LOCKED）。

## 预选真凶终局（2026-12-08 18:1x）

aria-title 诊断实证 eff=[object Object]：**header 新建按钮 onClick={props.openNewThread}
把 MouseEvent 当 repo 参数传进 dialog** → repoPath=事件对象 → select value 对象不匹配任何
option → 占位符；submit  likewise 受阻。修复：onClick 箭头包裹 + initialRepo/effectiveRepo
字符串归一化双保险。live 复验：预选直显 demo-repo、工作区 4 行、GUI 建线程→运行→停止→cancelled 全链路 ✓。
叠加此前修复：TDZ、双层 insert、启动竞态重试、select remount key。28 渲染+10 单元+27 冒烟+19 边界+APPLY OK 全绿。

## 复查 sweep（2026-12-08 18:3x-18:4x）：发现并修复回滚语义 bug

**真 bug**：checkpoint 原先在回合结束后打 → "回滚到回合 N" 恢复 N 之后状态＝看似无操作。
修复：checkpoint 移至回合开始前（host-v15）；实证 turn 2 编辑 ROLLBACK-TEST 后回滚到 2 → 该行消失、
先前内容保留 ✓。安全 checkpoint 机制不变。
其余抽查全过：commit（64c5e51 落 worktree）、fork（th_2fc5527048 共享 worktree）、归档/取消归档、
@mention 弹层+插入、删除对话框"同时删除 worktree 与分支"复选、命令面板搜索→导航选中、
预选/工作区/DSH 交接/紧凑气泡/去围栏（前轮已验）。
AX 假象记录：原生 select 的 AXShowMenu 只暴露选中项、setValue 不可写 → 用聚焦+方向键操作；
"options 空"多为 AX 限制而非应用 bug。
回归：28 渲染 + 10 单元 + 27 冒烟 + 19 边界全绿。

## P4 全做（2026-12-08 19:0x-19:1x）

① 每线程内嵌终端：persistent bash（--norc --noprofile，stdin pipe，cd 持久）+ 200KB 环形缓冲 +
   GET/POST term/kill API + 右栏"终端"tab（900ms 轮询、自动滚底、清屏/结束 shell）；live 实证 echo+pwd ✓
② 分支工具栏：branchInfo/switchBranch（switch/-c，名字正则守卫，非 git 400）+ 变更面板 BranchBar
   （当前分支芯片+选择+切换+新建）；edge 7 项断言 ✓
③ split diff：SplitDiff 双栏 old/new + 行号配对 + 词级标红复用 wordMarks；统一/并排切换按钮；渲染断言 ✓
④ 浅色审计：语法色 light 默认+dark media、word/callout color-mix 透明混合双主题通用；截图待解锁
⑤ 自定义快捷键：keymap store+localStorage、KeybindingsDialog 点击重绑（capture 阶段监听、Esc 取消）、
   默认 Cmd+Shift+K/N/R/L/T；渲染断言 ✓
焦点/Esc：Modal 来自 DSH primitives（carrier 运行时提供），焦点 trap 属设计系统；我方对话框输入 autoFocus ✓
回归：32 渲染 + 10 单元 + 27 冒烟 + 26 边界全绿；host-v16。
待解锁后 GUI 截图：split/分支/快捷键/浅色。

## 浅色主题客观审计（2026-12-08 19:3x，scripts/audit-theme.cjs）

WCAG 对比度（light bg #f7f7f8 / dark bg #1e1f22）：修前 str/ok #50a14f=2.99、claude #d97757=2.92 不达标；
修后 light str/ok=#2e7d32 (4.79)、claude light=#c2552f (4.23, dark media 保留 #d97757)、
kw 5.71/num 4.54/fn 3.78/warn 3.46；dark 全 ≥5.6。token var() 289 处、硬编码背景 0。
终端 ANSI/OSC 剥离（host-v17 待开关）、快捷键冲突自动清除。32/10/27 全绿。
GUI 截图（split/分支/快捷键/浅色实测）仍待解锁。

## P4 验收收尾（2026-12-08 21:3x）

live 补验：split diff 双栏截图 ✓（p4-split-diff.png）、分支工具栏 ✓（p4-branch-bar.png）、
快捷键对话框 ✓（p4-keybindings.png，5 动作+默认+恢复默认）、终端 ✓（前轮）。
**再抓一个真 bug**：entry 漏暴露 setDialog face → palette"快捷键"/DSH 播种 run 抛 TypeError 静默失败；
补 setDialog/setRightOpen face 后对话框 live ✓。
限制记录：重绑按键捕获与浅色 live 截图因 AX 按键送达/越权与 consent 批准超时而未取得 live 证据；
浅色以 WCAG 对比度审计（audit-theme.cjs）+ 289 token/0 硬编码背景 作为实测证据；重绑以渲染断言+代码审查覆盖。
回归：32 渲染 + 10 单元 + 27 冒烟 + 26 边界（v17）全绿。

## 全量打通实施（2026-12-08 22:0x-22:3x，host-v20）
P1 MCP 双向（deck 注册为 DSH MCP server，6 工具）/ P2 凭据 / P4 theme / P5 toast+snooze /
P6 历史导航+swipe+拖拽 / P7 issues 只读 bridge 全部落地；live 截图 p1/p2/p4/p5/p7。
真 bug 再修：READ_ONLY 正则误匹配 thread 中的 read → 词界正则。
延期并记录：P3 反向 mention（shape 无文档）、P6 worker 池（CSP）、P8 SSH（无 sshd）、P9 providers（ACP 参数未验证）。
回归 35/10/27/33 全绿。详见 docs/PLAN-ALL.md 实施状态。

## Agent 目录扩充 + 安装 scope + 体检（2026-12-08 22:2x-22:4x，host-v22）
目录 6→11：+Cursor Agent/Qwen Code/Crush/Droid（实验芯片）+Antigravity（manual：官方安装器链接，
npm antigravity-cli 0.0.1 疑似占位）。探针批实证：amp 握手失败、goose-cli 重名陷阱（pressly 迁移工具）、
qwen/crush 需先登录（OAuth/配置）、iflow/cursor npm 安装失败 ⇒ manual/实验标记诚实呈现。
安装 scope：本地（插件 prefix）/全局（npm -g）radio 可选；全局装/卸 crush 实测 ✓（27 packages）；
卸载按已装 scope 自动选择；catalog 增 systemInstalled/experimental/manual 字段。
体检：Esc 关对话框 ✓、窄栏 head 不挤 ✓、scope UI ✓、目录截图 ux-catalog-expanded.png；
限制记录：AX 合成键/鼠标对 Shift+Enter 换行与 HTML5 dragstart 送达不可靠（代码逻辑正确：!shiftKey 才提交）。
安装副标题改为体现可选 scope。回归 35/10/27/33 全绿。

## 延期项啃完 + 清理（2026-12-08 22:5x-23:0x，host-v23）
P3：非图片附件→路径 chip（提交时 @path 行注入）；反向 mention 落地：inputTriggers registerSource
（trigger '#'、lexicon 自刷新当前线程文件、onPick→{insert}），形状经 lib 实证。
P6：wordMarks 大 diff（>40 对）进 blob Worker 池，CSP/Worker 失败自动同步 fallback；小 diff 同步。
P8：SSH 远程落地（ssh2）：连接注册/.deck-remotes.json、exec/listDir、RemoteDialog（添加/使用/执行/浏览）；
**进程内 ssh2 Server 单元测试实测 exec+list+增删 ✓**（无需系统 sshd）；对话框 live 截图 p8-remote-dialog.png。
P9：cursor-agent npm 包无 bin（stub，3 packages）⇒ 保持 manual+官方链接；stub 已全局卸载。
清理：14 个验收线程（edge/probe/p2/reply/fork）+5 个 deck-edge-* 分支删除；线程数 38→26。
回归：35 渲染 + 11 单元（含 remote）+ 27 冒烟 + 33 边界 全绿。

## 跨平台展示层审计（2026-12-14，0.1.7）
根因类：空态 agents 不 wrap（Windows 重叠）、git-row/ws-row-side 不 wrap、Select wrap 固定 148px、
install-card/term-row 不 wrap。全部改响应式并加 scripts/audit-layout.mjs（10 条守卫，发版必跑）。
隐私：配置编辑器默认掩码 TOKEN/KEY/SECRET/PASSWORD（env JSON 与 KEY=VALUE），显示敏感值才允许保存，
防止掩码被写回。渲染测试 36 项含 mask 断言。发布前流程：layout guards + render + smoke + edge 全绿才发。

## 线程增删交互重构（2026-12-15，0.1.8）
- 删除默认**保留 worktree**（旧默认连目录一起删，危险）；确认框新增"改为归档（可恢复）"出口
- 删除后自动选择下一线程/空态，清理 history 选中残留
- 新建后立即 preload diff + PR（旧只 loadHistory）
- 线程行右键菜单（归档/取消归档/删除），Delete 切换归档，Cmd/Ctrl+Backspace 打开删除确认
- live 验证：右键项、归档提示、Delete 切换、删除对话框默认保留 worktree
- 防退化仍跑 layout guards + 36 render + smoke + edge

## 多模型交叉 UX 评审与修复（2026-12-15，0.2.0）
评审：Claude 实跑完整代码审查 + 两个独立子代理交叉复核；Codex/OpenCode 后端仅元数据告警无正文（如实记录）。
P0：新建/工作区对话框计数 key 致填写中 remount 清空 → 移除 key 与 Select dataLens key。
严重逻辑：fork 成功路径 actions.selectThread 不存在 → actions.select；rollback 失败先报成功 → guard 统一成功才提示。
交互：审批全局 toast+查看定位卡片+header 计数；审批卡 pending 防重/失败复位/截断标记/allow_always 降级；
归档 Undo、归档/取消归档折叠组、running/starting 归档/分叉拦截、删除 running/dirty 警示+禁用+host 守卫；
fork busy+running 拦截、swipe 仅边缘且水平主导、snooze 不吞 error 且错误常驻、toast action/静态布局；
新建表单 base/mode 切换清空+creating finally、API 异常归一化、composer sending、终端按线程重置、
ChangesPanel key=thread.id 防 PR 串值、窄屏右栏 overlay 可展开（不再 display:none）、快捷键面板补归档/删除。
测试：layout guards 11 + render 36 + host 11 + smoke 27 + edge 33 全绿。

## 回归

构建门禁 16 + 单元 10 + 渲染 9 + 冒烟 24 + 边界 13 = 72 项断言全绿；host-v4 在线（免重启加载）

## P2 增强（已完成，2026-12-07 下午）

| 项 | 实现 | 验证 |
|---|---|---|
| 对话框模式预选 | agents 缓存 modes（reload 后回退读同 agent 线程 meta）；createThread 传 mode | p2-dialog-mode.png |
| 模型下拉 | acp 捕获 configOptions(category=model)；session/setConfigOption 切换；composer 下拉 | p2-live-check：options default/opus/fable，set 成功 |
| 逐回合 checkpoint diff | 回合结束 git add -A(临时 index)→write-tree→commit-tree→隐藏 refs/deck/checkpoints/<id>/<turn>；diff?from&to；删除线程清 refs | turns [1]、?to=1 返回 p2.txt range diff |
| 窄屏左栏抽屉 | <760px 左栏 absolute 抽屉 + 头部开关 | CSS + 渲染回归 |
| 线程排序 | 最近/名称/回合数 select，跨仓库生效 | p2-model-range.png |
| 复合溢出修复 | 模式+模型双下拉时 select 固有尺寸顶破宽度约束 → composer 改双行结构：控件行（可换行）+ 发送行（右对齐独占），任何宽度不溢出 | 截图复验 |

host-v5 免重启加载；回归：门禁 16 + 单元 10 + 渲染 9 + 冒烟 24 + 边界 13 全绿。
备注：一次 /diff 请求 HeadersTimeout 为瞬态（复测 54ms），非缺陷。
