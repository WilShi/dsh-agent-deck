# DSH 打通可行性研究（2026-12-08 21:4x，只看不做）

对象：T3 差距清单剩余块 × DSH 现有能力。证据来自 installed runtime lib 与 checkout 源码 grep。

## DSH 可用服务面（实证）
- host: `mcpManager`（list/register/mount/unmount/probe/restart/reconcile；list 返回 name/configured/status）
- host: `credentials`（set/unset/modifyRecord/deleteRecord；credentials-local 实现）
- host: `attachments`、`llm`、`settings`、`agents`、`webServer`（checkout src/tools.ts 实证 ctx.get）
- client inject 面: `sessions`、`remote`、`remote.fileReferences`、`remote.sessionReferenceResolver`、
  `inputTriggers`、`fileDrag`、`sidebarRight`、`slots`、`locale`（dsh-client-ui-reference/attachment/notifications lib 实证）
- MCP client 实例有 listTools/callTool（dsh-mcp-client lib）；manager 未公开 callTool，mount 返回值待验证
- remote 实为 experimental-liveshare（LAN 会话共享）+ api-remotes/remote-access，**不是 SSH 远程机器**

## 剩余块 × 打通可行性
| T3 剩余块 | DSH 打通路径 | 可行性 | 建议 |
|---|---|---|---|
| MCP server 管理 UI | ① 读 mcpManager.list 展示状态；② **deck 注册自身为 MCP server**（manager.register）让 DSH 会话直接调 deck 工具（threads/diff/approve/term） | 高 | **首选**，双向打通价值最大 |
| Jira/Linear issue | 经 DSH 已配置的 Jira/Linear MCP server callTool 读 issue → 播种 deck 任务 | 中（callTool 入口待验证） | 次选，依赖用户已配 MCP |
| 凭据/密钥管理 | credentials service → agent env/API key 管理 UI（配置编辑器扩展） | 高 | 次选 |
| 富文本 composer/引用/附件 | inject inputTriggers/fileDrag/reference/file-upload 服务复用 DSH picker | 中高 | 可做，替换自研 mention/附件 |
| DSH 会话交接 | 已用投影缓存；可改 inject `sessions` 服务更稳 | 高 | 小改 |
| 主题切换入口 | client ui-theme service（setPreference 待验证）→ palette 主题项 | 中 | 小改 |
| 通知 snooze | notifications 服务绑 account/remote，本地通用通知弱 | 低 | 缓 |
| 远程机器/SSH/端口转发 | DSH remote=liveshare LAN 共享，非 SSH；需自研 ssh2 层 | 低 | 缓（非 DSH 打通） |
| 语音 | 用户明确不需要 | — | 不做 |
| 更多 provider(cursor/kiro/muse/pi) | 与 DSH 无关，需各自 ACP adapter | 中 | 按需 |
| 面板拖拽排序/历史 swipe/diff worker 池 | 纯客户端，无 DSH 依赖 | 高 | 独立做 |

## 风险与待验证
- manager.mount 是否返回可 callTool 的 client（决定 issue 播种路径）
- ui-theme client service 是否暴露 setPreference
- register 自身 MCP server 的传输形态（stdio/sse）与 DSH 会话工具命名冲突
- credentials 写入 agent 配置的安全边界（仅写用户显式选择的 key）

## 建议顺序
MCP 双向打通 → 凭据管理 → composer 引用/附件复用 → sessions/theme 小改 → 纯客户端体验块；远程/语音/通知缓做。
