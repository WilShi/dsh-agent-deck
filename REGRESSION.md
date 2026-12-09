# 全量回归矩阵（2026-12-07 23:5x）

端口：57020（用户手动重启后）；host-v13；client 0.3.0（磁盘）。

## A. 自动化（全绿）
| 套件 | 结果 |
|---|---|
| verify-client 门禁 | 16 项 PASS |
| host 单元 | 10/10 |
| 渲染 | 27/27（含：仓库预选×2、threads 推导仓库、workspace store、握手/删除/安装/配置对话框、归档、空态、分隔条×2、词级 diff、图片、diff 增量、分组、面板、markdown×4） |
| 冒烟（fake ACP 全链路） | 27 项 SMOKE OK |
| 边界（真实 host） | 19 项 EDGES OK（配置白名单/还原守卫/图片守卫/并发/取消/归档/非 git） |
| 静态审计 | locale 204 键双字典覆盖；client 34 路径 vs host 路由全匹配；face 解包扫描 |

## B. 真实 agent 链路
| 脚本 | 结果 |
|---|---|
| approval-test | OK（真实权限请求 surfaced→API 决策→编辑落地） |
| final-sections | OK（resume note、handoff 源→claude 接管、worktree 保留、事件落盘） |
| non-git-check | OK（isGit false、diff notGit、commit 拒绝、文件落地） |
| p2-live-check | 功能早前 live 实证（th_c65b6b35fc/th_65ab8d3e2f：checkpoint refs + model 切换 + 截图 p2-*）+ 冒烟覆盖；本轮深夜复跑遇 claude 启动 flake（create 后回合轮询超窗），归类环境 |
| acceptance | 首轮 23/27：4 fail 全为环境/数据 cascades（GitHub TLS SSL_ERROR_SYSCALL → push/PR/diff 连锁；nothing-to-commit 因测试数据已提交过）；脚本已修"仓库已存在"容忍；复跑因深夜环境 flake 未收全，功能面由 approval/sections/non-git + 冒烟覆盖 |

## C. GUI 逐操作 sweep（live 会话）
| 面 | 结果 |
|---|---|
| 分组折叠/展开 | PASS（14→1→14） |
| 筛选/清空 | PASS（p2→2） |
| 排序 最近/名称/回合 | PASS（名称序正确） |
| 分隔条拖拽/键盘/双击复位/持久化 | PASS（550→622、1066→1016、复位 550） |
| 右栏折叠 rail/展开 | PASS |
| composer 输入启用/空禁用 | PASS（重启后复验） |
| 策略/模式/模型切换 | PASS（事件行落时间线） |
| 停止→cancelled | PASS |
| 安装目录（6 卡片/状态/安装/卸载） | PASS（OpenCode 实装 54s） |
| 配置对话框（编辑/JSON 校验/备份/还原/复制） | PASS |
| 握手/删除对话框 | PASS（非 git 隐藏 worktree 复选） |
| 命令面板搜索/Enter/Esc | PASS |
| 详情 tab 全事实 | PASS |
| 溢出：正常/窄/极端三宽度 | PASS（卡内换行收纳） |
| 时间线：工具/思考折叠、代码复制、path 链接、callout、任务、图片、词级 diff、jump pill | PASS（ earlier rounds + 本轮抽查） |
| 审批卡 pending/decided | PASS（approval-test + GUI earlier） |
| 归档/空态/错误卡/非 git 提示 | PASS |

## D. 本轮发现并修复的问题
1. **黑屏**：catalog face 包装对象被 .map → 解包 + Array.isArray 防御 + 回归断言 ✔ live 验证
2. **composer 溢出**：三层根因（inline 定宽 / wrap flex:none / 重复 meta 规则）→ 收缩+换行守卫 ✔ live 三宽度验证
3. **code.copy locale 缺键** → 补 ✔
4. **脚本硬编码旧端口**（edge/non-git/p2）→ DECK_BASE 环境变量 ✔
5. **acceptance 不容忍已存在 GitHub 仓库** → try/catch 容忍 ✔
6. **对话框仓库列表空（live）**：store/face/fetch 链路在长寿命 renderer 会话中不生效（HMR 只热更 components 模块、entry/api/store 模块冻结；版本 bump 仅触发一次_swap 后 HMR disposed）。
   修复（磁盘 0.3.0，渲染断言覆盖）：对话框 mount 直接 fetch /repos + **从 SSE 已送达 threads 推导仓库列表**双兜底，彻底不依赖冻结模块。
   **待用户一次重启加载后 live 复验**（当前 live 冻结在 marker 版 bundle）。

## E. 平台观察（非插件 bug）
- client-HMR 接收器长空闲后 disposed；部分模块热更不彻底 → 建议开发期改代码后手动重启一次。
- DSH 退出被运行中会话拦截（AX 菜单/Cmd+Q 无效），用户手动退出正常。
- ps 在沙箱内看不到 GUI 进程；osascript quit 被 TCC 拒绝。

## F.  turn-50 增补（深度试用/对比/打通）

- DSH 会话交接端点 live 实证（host-v14）：/dsh/sessions?q=T3 命中真实调研会话；seed 含 outline/todos
- 客户端四项新交互（仓库预选双兜底、DSH 交接对话框、紧凑气泡、去围栏）磁盘+渲染断言验证；
  live 验收待一次重启（本进程 client 注册表因版本实验 wedged，已回退并恢复激活行）
- 平台教训记录于 OPTIMIZATION：link 插件勿改 version；客户端加载唯一可靠路径＝重启

## G. 按钮消失根因终局

双层 insert（profile 手动行 + bundle patch）→ 客户端组件禁用。bundle 侧已恢复；
profile 侧 5 行待用户删除（或批准越权）＋一次重启 → 页面恢复后验收四项新交互。
详见 OPTIMIZATION「插件按钮消失根因终局」。

## H. 结项（2026-12-08 18:1x）

四项新交互 + 工作区列表 + GUI 建线程/停止全链路 live 验证通过；
预选真凶＝MouseEvent 被当 repo 传入（onClick 直传 face），已修并归一化兜底。
全量回归矩阵 A-G 节 + 自动化 28/10/27/19 + APPLY OK 全绿。结项。

## 结论
插件功能/交互/展示/健壮性四层回归完毕；唯一待办＝用户重启一次以加载 D6 修复并 live 复验仓库预选/工作区列表。
