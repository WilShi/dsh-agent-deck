# T3 Code 功能对照盘点（2026-12-07）

依据：.t3code-reference 源码（apps/web、apps/server/orchestration-v2、packages/*、docs/user/*）
与 README 功能清单，逐条比对 dsh-agent-deck 现状（含 P1/P2 与走查修复）。

## A. 已实现并实测（核心控制面 = 对齐）

| T3 功能 | 本插件对应 | 证据 |
|---|---|---|
| 多线程 + 每线程 worktree 隔离 | threads + worktree（.git/agent-deck/worktrees） | 验收×2 + PR |
| 流式输出/思考/工具调用展示 | SSE + timeline（markdown/折叠行/工具卡） | GUI 截图 |
| 审批（permission modes + 策略） | ACP request_permission + ask/allow/reject + 模式目录 | approval-test + GUI 点 Yes |
| 中途换模型 | configOptions model select + setConfigOption | p2-live-check |
| 跨 agent 交接（portable handoffs） | handoff（worktree 保留 + 上下文摘要） | final-sections |
| diff 审阅 / commit / push / PR 一键 | ChangesPanel + gh | PR #1/#2/#3 |
| 逐回合 checkpoint | 隐藏 refs + 范围 diff | turns/[1] + ?to=1 |
| 会话恢复 resume | session/load | RESUME-OK |
| 多 agent（Claude/Codex/Kimi/任意 ACP） | registry + customAgents（ACP registry 路线同 T3） | probe |
| 活动日志 activity-log | events/<id>.jsonl + seq 恢复 | 持久化测试 |
| 多仓库项目 multi-repo | repos 注册 + 分组 + 筛选 + 排序 | GUI |
| 权限策略 managed-policy | policy ask/allow/reject + 归档守卫 | edge-cases |
| 外部 agent outside-agents | customAgents 配置 | smoke |
| 实时多客户端同步 | SSE + 自愈订阅 | HMR/重挂载实测 |
| 远程访问（局域网） | DSH connection 认证 + 同源/回环守卫 | 守卫测试 |
| 外观/主题 | 全量 DSH design tokens（随 DSH 主题） | 截图 |
| 键盘操作 | Enter 发送 / Shift+Enter 换行 / 行 Enter 选中 | 实测 |

## B. 部分实现 / 形态不同（插件语境下的等价或子集）

| T3 功能 | 现状 | 差距 |
|---|---|---|
| checkpoint 回滚 UI（Rollback/RestoreSafety） | 有捕获+范围 diff | 缺"回滚到回合 N"按钮与安全校验 |
| 命令面板 CommandPalette（含端口转发项） | 无 | 缺 |
| 富文本 composer（Tiptap：@提及/引用/代码块/撤销分组） | 纯 textarea + markdown 渲染 | 缺提及与附件 |
| 附件/图片提问 question-attachments | 无 | 缺 |
| 线程 fork（SDK forkSession / ACP session/fork） | 无（有 resume/handoff） | 缺 |
| 多 forge PR（GitLab/Bitbucket/Azure/Forgejo/GitCafe） | 仅 GitHub(gh) | 缺其它 forge |
| 远程传输（Tailscale/SSH/T3 Connect 云中继/设备配对） | DSH 自有远程通道（LAN+认证） | 形态不同，无云中继 |
| 手机端 | DSH Web 响应式（窄屏抽屉） | 无原生 App/移动通知 |
| 内嵌浏览器/HTML 渲染/文件预览 | 无 | 缺 |
| 访客链接 guest-links | 无 | 缺 |
| 键绑定自定义 keybindings | 固定少量 | 子集 |
| 项目级设置 project-settings | 全局 config + 线程级 policy/mode | 子集 |

## C. 产品/平台层（插件形态不承担，属刻意取舍）

原生 iOS/Android App、marketing/docs 站点、evals/telemetry 基础设施、
T3 Connect 托管云、1Password secrets、Jira/Linear issue tracker、
audio-cpp 语音输入、内嵌浏览器引擎、首方闭源驱动（cursor/fx/kiro/muse/pi/grok/antigravity
——其中多数可经 ACP registry/customAgents 覆盖）。

## D. B 类缺口补齐（2026-12-07 晚，host-v6 在线）

| 原 B 类缺口 | 实现 | 证据 |
|---|---|---|
| checkpoint 回滚 UI | POST /rollback：先存 safety-<ts> 安全快照再 read-tree -u --reset（不动分支 HEAD）；右栏选中回合后出现"回滚到此回合"+ 警告确认框；运行中/归档拒绝 | API 实测 commit+safetyRef；渲染断言；smoke 含未知回合拒绝 |
| 线程 fork | ACP session/fork → 新线程共享 worktree（删除共享 worktree 有守卫）；菜单+命令面板入口 | 实测 th_2a283136a3（claude adapter 支持 fork）；smoke fake fork |
| 命令面板 | Cmd+Shift+K（Cmd+K 被 DSH 全局搜索占用）+ 页头按钮；操作/线程分组、键盘导航 | docs/p2-command-palette.png |
| @提及 + 图片附件 | composer 输入 @ 弹文件候选（git ls-files -co）；📎/粘贴图片 → ACP image content blocks；附件芯片可移除 | files 端点实测；渲染断言；prompt 校验 mime/8MB |

剩余 B 类：多 forge PR、富文本编辑器深度（引用/撤销分组）、内嵌浏览器/预览、访客链接、
键绑定自定义、Tailscale/SSH/云中继、原生移动端——见 B 表，属后续可选。

## E. 展示层对标（2026-12-07 晚，对照 apps/web 源码）

T3 的呈现手法（源码实证）：wasm 语法高亮（markdown/wordsWasm）+ worker 池算 diff、词级行内 diff、
可点文件链接（打开编辑器/预览）、代码/路径复制按钮、callout 图标卡片（lucide）、任务复选框、
终端抽屉（ghostty）、PR 引导组件、语音朗读/输入。

本轮已补齐（client 热更新，渲染 14 项全绿）：
- 语法高亮：自研行级 tokenizer（kw/str/com/num/fn），明暗双主题配色；用于代码卡与 diff 增删行
- 复制按钮：代码卡、助手消息（hover 显现）、diff 文件头；剪贴板 + ✓ 反馈
- callout 卡片：Warning/Important/Tip/Note（含中文标签、冒号在粗体内兼容）着色左边条
- 任务复选框：[ ]/[x] 渲染为只读复选 glyph
- 可点文件路径：inline code 形如文件路径 → 点击复制路径 + toast（T3 为打开编辑器，我们无内嵌编辑器，取复制语义）
- 助手元信息行：agent glyph + 模型名 + hover 复制
- 跳底按钮：滚离底部时出现"跳到最新"sticky  pill；运行状态点脉冲动画

P3 轮再补齐（2026-12-07 16:1x，host-v9 在线）：
- 词级行内 diff：LCS word pairing（del/add 连续块按序配对），行内变更词深色标记；超大行(>40k 格)降级行级
- markdown 图片内嵌：![alt](url) → http 直连 / 相对路径经 host GET /fs/file（仅注册工作区根内、
  路径穿越守卫、mime 白名单、8MB 上限）；实测 200 image/png / 越界 400 / 非图片 400
- 大 diff 增量渲染：400 行窗口 + "+N 更多行" 按钮，防长 diff 卡顿（截断兜底仍在）
- 回归：渲染 17 + 单元 10 + 冒烟 27 + 边界 16 全绿；截图 docs/word-level-diff.png

仍存差距（诚实清单）：
1. diff worker 池/真虚拟化——我们增量窗口（同步渲染上限 400 行/批）
2. 文件链接打开内嵌编辑器/预览——我们复制路径
3. 高亮语法覆盖度（wasm 全语法 vs 正则 tokenizer 常见语言）
4. 集成终端抽屉、语音、PR 引导——无（平台级或 P4）

## F. Agent 管理（2026-12-07 17:0x，host-v12 在线）

配置管理（应用户反馈：编辑收进插件内，不跳第三方编辑器）：
- 白名单配置文件清单（claude: settings.json/.claude.json；codex: config.toml；kimi: config.toml；
  opencode/gemini/copilot 各自路径），存在/大小/mtime 展示
- 插件内等宽编辑器：行点击即编辑、未保存芯片、JSON 保存前校验、保存自动写 .deck-bak 备份、
  一键还原备份、复制路径；已移除"系统编辑器打开"路径（TextEdit 演示后关闭并删路由）
- 守卫实测：白名单外读 400、无备份还原 400

一键安装目录（6 个热门 agent）：Claude Code / Codex / Kimi Code / OpenCode / Gemini CLI / Copilot CLI
- 安装到插件本地 prefix（.agents/<id>），不写全局、沙箱友好；npm --cache 插件内；300s 超时终止
- 实测安装 OpenCode 54s 成功 → catalog ready+local、左栏新 agent 芯片；卸载 rm prefix + refresh
- 安装 env 继承 process.env（首版只给 PATH 导致 npm 卡元数据 fetch，已修）
- 入口：左栏 footer chips 点击→配置对话框；footer ＋→安装目录；命令面板两项
- 回归：渲染 17 + 单元 10 + 冒烟 27 + 边界 19 全绿

## G. 深度试用 + T3 再对比 + DSH 打通（2026-12-08 10:3x）

试用（dogfood3）：真实任务线程（README Checkpoints 章节）全链路：运行中时间线→工具行展开（Read/Edit 内容+行号）→
词级 diff（+4 绿标）→composer 窄栏收纳→提交/PR 表单→详情事实。截图 docs/dogfood3-timeline.png。

对 T3 的超越点（新增）：
- **DSH 会话交接**（T3 无）：只读 DSH session 投影缓存 → 列表/搜索 → 一键把真实 DSH 对话上下文
  （标题/cwd/最近回合 outline/todos）播种为 deck 线程；命令面板直接搜 DSH 会话并交接；线程菜单入口
- **窄栏紧凑运行设置气泡**（T3 定宽单行）：小于 520px 时三下拉收进一个 toolbar 气泡按钮，垂直空间省 2/3
- 工具输出去代码围栏裸文本（T3 渲染为代码块）
- 既有超越：一键安装目录、插件内配置编辑+备份还原、分隔条拖拽、非 git 工作区、原生文件夹选择、
  工作区注册表打通、zh/en 双语、审批策略预设

T3 仍有而我们未做（P4 候选）：内嵌终端、语音输入、SSH/Tailscale 远程、PR review guide、提示音。
DSH 打通已做：工作区注册表 suggestions、会话投影交接；候选未做：终端面板深链、记忆回写（需 DSH 服务注入，评估中）。

## 结论

核心控制面（T3 的立身功能）100% 对齐且实测；B 类高价值四项已补齐（D 节）；
其余 B 类为可选增强；C 类为独立产品才需要的平台层，不建议在 DSH 插件里复刻。
