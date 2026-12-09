# DSH 版本兼容矩阵（COMPAT）

审计方法：npm 拉取各版本 `@deepseek-ai/dsh-client-ui-primitives`、`dsh-host-webserver`、
`dsh-client-modules`、`dsh-client-ui-theme`、`dsh-subprocess`，静态符号审计（脚本见 .compat-audit/，库外）；
运行时实测在当前 live 0.2.2-rc.5 完成（全功能 GUI 验收）。

| DSH 版本 | primitives 六符号 | webserver prefix/register/port | client-modules factory/combo | theme setTheme | subprocess spawn | 结论 |
|---|---|---|---|---|---|---|
| 0.1.2-rc.1 | ✗ FileTypeIcon | ✓ | 未审计 | 未审计 | ✓ | 不支持（硬依赖缺失） |
| 0.1.5-rc.3 | ✓ | ✓ | ✓ | ✓ | ✓ | **支持下界** |
| 0.1.6-alpha.2 / 0.1.7-rc.2 | ✓ | ✓ | 未审计 | 未审计 | ✓ | 支持（符号在） |
| 0.2.0-rc.2 / 0.2.1-rc.5 | ✓ | ✓ | ✓ | ✓ | ✓ | 支持 |
| 0.2.2-rc.5 | ✓ | ✓ | ✓ | ✓ | ✓ | **运行时全量实测** |
| 0.2.3-alpha.1…4 | ✓ | ✓ | ✓ | ✓ | ✓ | 支持（符号在） |

声明范围：`engines.dsh = ">=0.1.5-rc.3 <0.3.0-0"`。

## 设计上的宽兼容措施
- 可选服务全部 `ctx.get(...)` 守卫：mcpManager / credentials / clientModules / inputTriggers 缺失时功能降级而非崩溃
- spawn 请求的 graceMs 为多余键（服务 schema 不认，各版本均忽略）＝无版本差异
- 客户端仅依赖 `window.__ModuleLoader__.load({id,factory})` 与 slots/locale/theme 注入面（0.1.5 起稳定）
- ACP SDK 自带依赖，与 DSH 版本解耦

## 未覆盖与理由
- 0.0.x / 0.1.0–0.1.4：primitives 缺 FileTypeIcon 等硬依赖；命名导入缺失会直接加载失败，不做降级 shim（收益低/风险高）
- 0.3.x：未发布，符号审计无从做起；发布后按同法复审计再扩范围
- 多版本运行时实测未做（需多套 runtime/profile，成本高）；以符号审计 + 单版本全量实测为准，如实标注
