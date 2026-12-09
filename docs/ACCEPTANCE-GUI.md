# GUI 实测验收矩阵（2026-12-08 23:1x-23:5x，模拟用户点击/输入）

## 已 live 验证（真实交互）
- 侧栏进入 deck / 新建线程对话框 / 仓库预选 / 真实键入任务 / 启动线程 / prompt 气泡 / agent 流式响应（ACC-OK）✓
- composer mention popover 列出文件并插入路径 ✓
- 变更 tab 渲染 / 终端运行 echo+pwd / 清屏 ✓
- 终端改文件后 diff 自动刷新（**修 bug：termWrite 后 loadDiff**）✓ live 复验 +2 行
- 提交信息输入→全部提交→git log 实证 commit ✓
- 分支新建（gui-acc-branch）+ 当前芯片 ✓
- 安装对话框打开 + scope radio（本地/全局）存在 ✓；全局装/卸 crush 早前 API+GUI 芯片实证 ✓
- palette Cmd+Shift+K 打开 ✓；配置对话框打开 ✓
- 浅色主题 live 截图（前轮）✓；toast 堆叠+snooze live（前轮）✓；远程对话框 live（前轮）✓

## 本轮发现并修复
1. termWrite 后变更面板不刷新 → entry termWrite 成功后 700ms loadDiff ✓ live 验证
2. 安装对话框 11 卡超出视口、顶部 scope 不可达 → .adeck-install-list max-height:46vh + overflow:auto（已构建，待加载）
3. 原生 select 对 AX/键盘自动化不友好 → 全 13 处换自绘 popover Select（role=listbox/option、方向键+Enter+Esc）；
   渲染断言同步更新；apply-probe OK；**待 GUI 重启加载后 live 复验**

## 受阻项（原因明确）
- 并行用户会话抢焦点：全局热键/键入偶尔落到用户自己的 chat 视图 ⇒ 改用 deckNav+面板按钮+坐标点击仍偶发失焦
- client bundle 加载机制：carrier 路由需 GUI cookie（外部 curl 401），rev 轮询分钟级且 toggle 不刷新 client 缓存
  ⇒ Select 重构与 modal 限高需一次 GUI 重启才 live；重启后补验：scope 全局装/卸 GUI、rollback GUI、分支切换 GUI、
    配置编辑保存/恢复、MCP probe、凭据 set/inspect/unset、远程 exec（ssh-gui-server 2222 在跑）、DSH 交接、
    快捷键重绑、resizer、历史导航、toast snooze、窄栏 composer、archive/delete
- 原生 select 时代 branch/scope 的 AX 菜单只显选中项（macOS quirk）⇒ Select 重构后即解

## Round 1 追加 live 验证（23:4x-23:5x）
- 凭据对话框：打开✓ 存储✓（inspect configured=true 实证）检查✓；删除链路因脚本中断未走完（测试键已 API 清理）
- **远程 SSH 全链路 GUI ✓**：添加 gui-ssh(127.0.0.1:2222,key)→toast"连接已添加"→使用→键入 hello-gui→执行→
  输出 gui-ssh-echo:hello-gui（截图 acc-gui-remote-exec.png）；进程内 ssh2 server 实证
- MCP 对话框：探测✓ 返回 ok+6 toolNames（断言曾误用 toolCount，已纠正记录）
- 右 resizer 拖拽 ✓ dx=-68；双击复位✓
- toast 堆叠+静音按钮 live 复见✓
- history 按钮渲染✓ 但 live build 中两次选择后仍 disabled ⇒ 待新 bundle 复验（疑似 live client 版本滞后）
- 安装对话框 11 卡超视口 bug 已修（max-height:46vh+overflow），待加载复验
- Select popover 重构（13 处）待加载复验：scope/rollback/分支切换 GUI 依赖它

## Round 2 追加（23:5x-00:0x）
- 配置编辑：打开✓ 编辑✓ invalid JSON 拦截✓ valid 保存✓ 还原备份✓（文件内容实证 guiAcc 移除+bak 存在）
- DSH 交接对话框：打开✓ 搜索"插件"出结果✓
- 快捷键对话框：打开✓ 默认组合✓ 恢复默认按钮✓
- issues 对话框：列出 configured server（agent-deck 自身）✓ 行为正确
- split 双栏真实 diff ✓（acc-gui-split.png）；窄栏 compact popover 按钮+展开✓（acc-gui-narrow.png）
- fork 线程存在✓ 归档态 composer 提示✓ 取消归档选项✓ 删除确认→API state 实证删除✓
- 菜单鼠标点击实测 ✓（round 3 坐标点击分叉线程成功创建 fork）⇒ 此前"遮罩吃点击"判断撤回：
  父级 .adeck-menu stacking context 已抬起 pop；z-index:31 显式保留（无害加固）
- edge restore 检查改 codex（claude bak 被 GUI 保存创建属测试污染）→ EDGES OK
- 断言教训：palette/菜单 label 带前缀（"操作 "/"线程操作"）；grep -c || echo 双输出；archived 行保留属设计

## Round 5 终验（2026-12-09 10:4x-10:5x，完全退出重开后）
**关键反转**：aria-haspopup=listbox 的自绘 Select 在 macOS AX 中角色为 AXPopUpButton ⇒ 此前"仍旧 bundle"判断为角色误判；
完全退出重开后最终 bundle 实际已 live（服务字节 grep 实证 + 截图实证）。
- Select popover：scope 选项 DOM 可见✓ 选回合 1→回滚到此回合→确认（文案"回滚"）→**文件实证 acc-line 清零**✓
- 分支 popover：选项列出→切换启用→**切换成功芯片实证**✓
- history：两次选择后退启用→**后退导航回 GUI-ACC**✓
- 安装对话框限高修复 live：scope radio 顶部可见+列表内滚（截图 acc-install-height.png）；
  内滚容器 AX 裁剪属预期；全局装/卸 GUI 芯片 round 1 已实证
- 窗口循环经用户同意执行（关窗口→app 无窗→菜单退出→自动重开）；新 host 63402
- 断言教训累计：AX 角色映射（listbox→PopUpButton）、确认按钮文案（回滚/删除线程/启动线程）、
  palette 行前缀"操作 "、grep -c||echo 双输出、archived 行保留属设计、内滚容器 AX 裁剪

## 回归
35 渲染 + 11 单元 + 27 冒烟 + 33 边界 全绿（host-v24）
