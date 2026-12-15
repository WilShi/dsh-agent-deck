/**
 * Deck stylesheet v2: native-grade surfaces on --dsw-* tokens, 4px spacing
 * grid, typed scale, hover/focus/running states, owned scrollbars.
 * @module
 */
const CSS = `
.adeck-page { display: flex; flex-direction: column; height: 100%; min-height: 0; font-family: var(--dsw-font-family); color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); font-size: 13px; line-height: 1.55; }
[class^="adeck-"], [class*=" adeck-"], [class^="adeck-"] *, [class*=" adeck-"] * { box-sizing: border-box; }
.adeck-page ::-webkit-scrollbar { width: 10px; height: 10px; }
.adeck-page ::-webkit-scrollbar-thumb { background: var(--dsw-alias-scrollbar-bg-l2); border-radius: 8px; border: 3px solid transparent; background-clip: content-box; }
.adeck-page ::-webkit-scrollbar-thumb:hover { background: var(--dsw-alias-scrollbar-hover-l2); border: 3px solid transparent; background-clip: content-box; }
.adeck-page ::-webkit-scrollbar-corner { background: transparent; }

/* header */
.adeck-header { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 12px 20px; border-bottom: 1px solid var(--dsw-alias-border-l1); flex: none; background: var(--dsw-alias-bg-layer-1); }
.adeck-header[data-compact="true"] { padding-left: 210px; padding-top: 10px; }
.adeck-brand { display: flex; align-items: center; gap: 10px; }
.adeck-brand-mark { width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; background: linear-gradient(135deg, var(--dsw-alias-brand-primary), color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, var(--dsw-alias-state-success-primary))); color: var(--dsw-alias-label-primary-foreground); flex: none; }
.adeck-header h1 { font-size: 15px; font-weight: 650; margin: 0; letter-spacing: -0.01em; }
.adeck-sub { font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.adeck-spacer { flex: 1; }
.adeck-conn { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--dsw-alias-label-secondary); padding: 3px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: var(--dsw-alias-bg-layer-2); }
.adeck-conn-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-success-primary); }
.adeck-conn-dot[data-state="reconnecting"], .adeck-conn-dot[data-state="connecting"] { background: var(--dsw-alias-state-warn-label); animation: adeck-pulse 1.2s ease-in-out infinite; }
.adeck-conn-dot[data-state="offline"] { background: var(--dsw-alias-state-error-primary); }
.adeck-stat { font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.adeck-stat b { color: var(--dsw-alias-label-secondary); font-weight: 600; }

/* layout */
.adeck-body { display: flex; flex: 1; min-height: 0; }
.adeck-left { width: var(--adeck-left-w, 288px); flex: none; border-right: 1px solid var(--dsw-alias-border-l1); display: flex; flex-direction: column; min-height: 0; background: var(--dsw-alias-bg-layer-1); }
.adeck-center { flex: 1; min-width: 0; display: flex; flex-direction: column; min-height: 0; background: var(--dsw-alias-bg-layer-1); }
.adeck-right { width: var(--adeck-right-w, 400px); flex: none; border-left: 1px solid var(--dsw-alias-border-l1); display: flex; flex-direction: column; min-height: 0; background: var(--dsw-alias-bg-layer-1); transition: width 0.15s ease; }
.adeck-right[data-collapsed="true"] { width: 44px; }
.adeck-right-rail { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 10px; padding-top: 14px; border: none; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; }
.adeck-right-rail:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.adeck-tabs .adeck-spacer { flex: 1; }
.adeck-section-title { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--dsw-alias-label-tertiary); padding: 12px 16px 6px; display: flex; align-items: center; gap: 6px; }
.adeck-section-title .adeck-count { font-weight: 500; color: var(--dsw-alias-label-tertiary); background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); padding: 0 6px; border-radius: 999px; font-size: 10px; }

/* thread list */
.adeck-thread-list { overflow-y: auto; flex: 1; min-height: 0; padding: 0 10px 10px; }
.adeck-repo-group { margin-bottom: 4px; }
.adeck-repo-head { display: flex; align-items: center; gap: 6px; width: 100%; padding: 6px 8px; border: none; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; border-radius: var(--dsw-radius-sm); text-align: left; }
.adeck-repo-head:hover { background: var(--dsw-alias-interactive-bg-hover); }
.adeck-repo-head .adeck-chev { transition: transform 0.15s ease; color: var(--dsw-alias-label-tertiary); }
.adeck-repo-head[data-open="false"] .adeck-chev { transform: rotate(-90deg); }
.adeck-repo-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.adeck-thread-row { position: relative; display: flex; flex-direction: column; gap: 4px; padding: 9px 12px 9px 14px; border-radius: var(--dsw-radius-md); cursor: pointer; border: 1px solid transparent; transition: background 0.12s ease; }
.adeck-thread-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
.adeck-thread-row[data-selected="true"] { background: var(--dsw-alias-interactive-bg-active); border-color: var(--dsw-alias-border-l2); }
.adeck-archived-head { opacity: 0.75; font-weight: 500; }
.adeck-thread-row[data-selected="true"]::before { content: ''; position: absolute; left: 3px; top: 10px; bottom: 10px; width: 3px; border-radius: 3px; background: var(--dsw-alias-brand-primary); }
.adeck-row-top { display: flex; align-items: center; gap: 8px; }
.adeck-row-title { font-size: 13px; font-weight: 550; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.adeck-row-meta { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--dsw-alias-label-tertiary); padding-left: 24px; min-width: 0; overflow: hidden; }
.adeck-row-meta > span { white-space: nowrap; min-width: 0; }
.adeck-row-meta .adeck-chip { flex: 0 1 auto; max-width: 168px; overflow: hidden; text-overflow: ellipsis; }
.adeck-row-meta .adeck-meta-turns { flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis; }
.adeck-row-meta .adeck-meta-time { flex: none; }
.adeck-row-meta .adeck-sep { opacity: 0.5; }
.adeck-agent-glyph { width: 16px; height: 16px; flex: none; display: grid; place-items: center; border-radius: 5px; }
.adeck-agent-glyph[data-agent="claude"] { color: #c2552f; }
@media (prefers-color-scheme: dark) { .adeck-agent-glyph[data-agent="claude"] { color: #d97757; } }
.adeck-agent-glyph[data-agent="codex"] { color: var(--dsw-alias-label-secondary); }
.adeck-agent-glyph[data-agent="kimi"] { color: var(--dsw-alias-brand-primary); }
.adeck-agent-glyph[data-agent="custom"] { color: var(--dsw-alias-state-success-primary); }
.adeck-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; }
.adeck-dot[data-status="running"] { background: var(--dsw-alias-state-success-primary); animation: adeck-pulse 1.4s ease-in-out infinite; }
.adeck-dot[data-status="starting"] { background: var(--dsw-alias-state-warn-label); animation: adeck-pulse 1.2s ease-in-out infinite; }
.adeck-dot[data-status="idle"] { background: var(--dsw-alias-label-tertiary); opacity: 0.6; }
.adeck-dot[data-status="error"], .adeck-dot[data-status="exited"] { background: var(--dsw-alias-state-error-primary); }
.adeck-dot[data-status="archived"] { background: var(--dsw-alias-border-l2); }
@keyframes adeck-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
.adeck-chip { font-size: 10.5px; padding: 1px 7px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); white-space: nowrap; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.adeck-chip[data-tone="warn"] { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-label) 45%, transparent); color: var(--dsw-alias-state-warn-label); background: color-mix(in srgb, var(--dsw-alias-state-warn-label) 10%, transparent); font-family: var(--dsw-font-family); }
.adeck-chip[data-tone="brand"] { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); font-family: var(--dsw-font-family); }
.adeck-left-footer { flex: none; border-top: 1px solid var(--dsw-alias-border-l1); padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; }
.adeck-agent-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.adeck-agent-chip { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; padding: 3px 9px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.adeck-agent-chip[data-available="false"] { opacity: 0.55; }

/* buttons / inputs */
.adeck-btn { font: inherit; font-size: 12.5px; font-weight: 500; padding: 6px 14px; border-radius: var(--dsw-radius-sm); border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); cursor: pointer; display: inline-flex; align-items: center; gap: 6px; justify-content: center; transition: background 0.12s ease, border-color 0.12s ease; }
.adeck-btn:hover { background: var(--dsw-alias-interactive-bg-hover); }
.adeck-btn:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color); outline-offset: 1px; }
.adeck-btn:disabled { opacity: 0.45; cursor: default; }
.adeck-btn[data-variant="primary"] { background: var(--dsw-alias-button-primary-fill); border-color: transparent; color: var(--dsw-alias-label-primary-foreground); font-weight: 600; }
.adeck-btn[data-variant="primary"]:hover { opacity: 0.92; background: var(--dsw-alias-button-primary-fill); }
.adeck-btn[data-variant="danger"] { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, transparent); background: transparent; }
.adeck-btn[data-variant="danger"]:hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); }
.adeck-btn[data-variant="ghost"] { border-color: transparent; background: transparent; color: var(--dsw-alias-label-secondary); }
.adeck-btn[data-variant="ghost"]:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.adeck-btn[data-size="sm"] { font-size: 11.5px; padding: 3px 10px; }
.adeck-input, .adeck-textarea, .adeck-select { font: inherit; font-size: 13px; padding: 7px 11px; border-radius: var(--dsw-radius-sm); border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); width: 100%; transition: border-color 0.12s ease; }
.adeck-input::placeholder, .adeck-textarea::placeholder { color: var(--dsw-alias-label-tertiary); }
.adeck-input:focus, .adeck-textarea:focus, .adeck-select:focus { outline: none; border-color: var(--dsw-alias-brand-primary); }
.adeck-textarea { resize: vertical; min-height: 64px; line-height: 1.5; }
.adeck-select { appearance: none; background-image: linear-gradient(45deg, transparent 50%, var(--dsw-alias-label-tertiary) 50%), linear-gradient(135deg, var(--dsw-alias-label-tertiary) 50%, transparent 50%); background-position: calc(100% - 16px) 55%, calc(100% - 11px) 55%; background-size: 5px 5px; background-repeat: no-repeat; padding-right: 28px; }
.adeck-select[data-size="sm"] { font-size: 11.5px; padding: 3px 26px 3px 9px; width: auto; background-position: calc(100% - 14px) 55%, calc(100% - 9px) 55%; }
.adeck-select-wrap { flex: 0 1 auto; min-width: 72px; display: inline-block; max-width: 100%; position: relative; }
.adeck-select-wrap .adeck-select { width: 100%; min-width: 0; }
.adeck-select-wrap .adeck-select { width: 100%; min-width: 0; }
.adeck-composer-meta { display: contents; }
@media (max-width: 700px) { .adeck-composer-row { flex-wrap: wrap; } }

/* thread header */
.adeck-thread-head { flex: none; display: flex; align-items: center; gap: 10px; padding: 10px 20px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.adeck-thread-head .adeck-title { font-size: 14px; font-weight: 650; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; letter-spacing: -0.01em; }
.adeck-status-pill { display: inline-flex; align-items: center; gap: 6px; flex: none; white-space: nowrap; font-size: 11.5px; color: var(--dsw-alias-label-secondary); padding: 2px 10px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); }
.adeck-menu { position: relative; }
.adeck-menu-pop { position: absolute; right: 0; top: calc(100% + 6px); z-index: 1000; min-width: 216px; background: var(--dsw-alias-bg-layer-3, #2a2b30); border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); box-shadow: var(--dsw-elevation-panel); padding: 5px; z-index: 40; display: flex; flex-direction: column; gap: 1px; }
.adeck-menu-item { font: inherit; font-size: 12.5px; text-align: left; padding: 7px 10px; border: none; background: transparent; color: var(--dsw-alias-label-primary); border-radius: var(--dsw-radius-xs); cursor: pointer; display: flex; align-items: center; gap: 8px; }
.adeck-menu-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
.adeck-menu-item[data-danger="true"] { color: var(--dsw-alias-state-error-primary); }

/* timeline */
.adeck-timeline { flex: 1; overflow-y: auto; min-height: 0; padding: 20px 24px 12px; display: flex; flex-direction: column; gap: 14px; }
.adeck-msg { max-width: 880px; }
.adeck-msg-user { align-self: flex-end; background: var(--dsw-alias-interactive-bg-active); border: 1px solid var(--dsw-alias-border-l1); padding: 9px 14px; border-radius: 14px 14px 4px 14px; font-size: 13px; white-space: pre-wrap; word-break: break-word; }
.adeck-msg-agent { font-size: 13.5px; line-height: 1.7; word-break: break-word; }
.adeck-md p { margin: 0 0 8px; }
.adeck-md p:last-child { margin-bottom: 0; }
.adeck-md h1, .adeck-md h2, .adeck-md h3, .adeck-md h4 { margin: 14px 0 6px; font-weight: 650; line-height: 1.35; }
.adeck-md h1 { font-size: 17px; } .adeck-md h2 { font-size: 15.5px; } .adeck-md h3 { font-size: 14px; } .adeck-md h4 { font-size: 13px; }
.adeck-md ul, .adeck-md ol { margin: 0 0 8px; padding-left: 22px; }
.adeck-md li { margin: 2px 0; }
.adeck-md li::marker { color: var(--dsw-alias-label-tertiary); }
.adeck-md code.adeck-inline { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 5px; padding: 1px 5px; }
.adeck-md a { color: var(--dsw-alias-link); text-decoration: none; }
.adeck-md a:hover { text-decoration: underline; }
.adeck-md blockquote { margin: 0 0 8px; padding: 4px 12px; border-left: 3px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); }
.adeck-md hr { border: none; border-top: 1px solid var(--dsw-alias-border-l1); margin: 12px 0; }
.adeck-md table { border-collapse: collapse; margin: 0 0 8px; font-size: 12.5px; }
.adeck-md th, .adeck-md td { border: 1px solid var(--dsw-alias-border-l1); padding: 4px 10px; }
.adeck-md th { background: var(--dsw-alias-bg-layer-2); }
.adeck-codecard { border: 1px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-md); overflow: hidden; margin: 0 0 8px; background: var(--dsw-alias-bg-layer-2); }
.adeck-codecard-head { display: flex; align-items: center; gap: 8px; padding: 5px 12px; border-bottom: 1px solid var(--dsw-alias-border-l1); font-size: 11px; color: var(--dsw-alias-label-tertiary); font-family: ui-monospace, Menlo, monospace; }
.adeck-codecard pre { margin: 0; padding: 10px 12px; overflow-x: auto; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; line-height: 1.6; }
.adeck-thought-body { white-space: pre-wrap; color: var(--dsw-alias-label-tertiary); font-size: 12.5px; max-height: 260px; overflow-y: auto; padding: 4px 2px; }
.adeck-tool-body { display: flex; flex-direction: column; gap: 8px; padding: 4px 2px; max-height: 360px; overflow: auto; }
.adeck-tool-loc { color: var(--dsw-alias-label-tertiary); font-size: 11px; font-family: ui-monospace, Menlo, monospace; display: inline-block; max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 8px; vertical-align: bottom; }
.adeck-pre { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; white-space: pre-wrap; word-break: break-word; margin: 0; color: var(--dsw-alias-label-secondary); }
.adeck-status-tag { font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; padding: 1px 7px; border-radius: 999px; }
.adeck-status-tag[data-status="completed"] { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }
.adeck-status-tag[data-status="failed"] { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.adeck-status-tag[data-status="in_progress"], .adeck-status-tag[data-status="pending"] { color: var(--dsw-alias-state-warn-label); background: color-mix(in srgb, var(--dsw-alias-state-warn-label) 12%, transparent); }
.adeck-status-tag[data-status="cancelled"] { color: var(--dsw-alias-label-tertiary); background: var(--dsw-alias-bg-layer-2); }
.adeck-plan { border: 1px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-md); padding: 10px 14px; background: var(--dsw-alias-bg-layer-2); }
.adeck-plan-entry { display: flex; gap: 9px; align-items: baseline; padding: 3px 0; font-size: 12.5px; }
.adeck-plan-entry[data-status="completed"] { color: var(--dsw-alias-label-tertiary); }
.adeck-plan-entry[data-status="completed"] .adeck-plan-text { text-decoration: line-through; }
.adeck-plan-entry[data-status="in_progress"] { color: var(--dsw-alias-brand-primary); font-weight: 550; }
.adeck-plan-mark { flex: none; width: 14px; text-align: center; }
.adeck-approval { border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-label) 50%, transparent); border-radius: var(--dsw-radius-md); padding: 12px 14px; background: color-mix(in srgb, var(--dsw-alias-state-warn-label) 6%, var(--dsw-alias-bg-layer-2)); max-width: 760px; }
.adeck-approval-title { font-size: 13px; font-weight: 650; margin-bottom: 3px; display: flex; align-items: center; gap: 8px; }
.adeck-approval-meta { font-size: 11.5px; color: var(--dsw-alias-label-tertiary); margin-bottom: 9px; }
.adeck-approval-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.adeck-approval[data-state="decided"], .adeck-approval[data-state="cancelled"] { border-color: var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); opacity: 0.8; }
.adeck-system-row { font-size: 11.5px; color: var(--dsw-alias-label-tertiary); display: flex; gap: 7px; align-items: baseline; }
.adeck-error-row { font-size: 12.5px; color: var(--dsw-alias-state-error-primary); white-space: pre-wrap; word-break: break-word; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, transparent); border-radius: var(--dsw-radius-md); padding: 8px 12px; }
.adeck-turn-sep { display: flex; align-items: center; gap: 10px; font-size: 11px; color: var(--dsw-alias-label-tertiary); margin: 4px 0; }
.adeck-turn-sep::before, .adeck-turn-sep::after { content: ''; flex: 1; height: 1px; background: var(--dsw-alias-border-l1); }

/* composer */
.adeck-composer { flex: none; padding: 12px 20px 14px; }
.adeck-composer-card { border: 1px solid var(--dsw-alias-border-l2); border-radius: 14px; background: var(--dsw-alias-bg-layer-2); padding: 10px 12px 8px; display: flex; flex-direction: column; gap: 8px; transition: border-color 0.12s ease; }
.adeck-composer-card:focus-within { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, var(--dsw-alias-border-l2)); }
.adeck-composer-card .adeck-textarea { border: none; background: transparent; padding: 2px 4px; min-height: 40px; max-height: 180px; resize: none; }
.adeck-composer-card .adeck-textarea:focus { border: none; }
.adeck-composer-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; min-width: 0; padding-top: 6px; }
.adeck-composer-card { min-width: 0; }
.adeck-composer-compact { position: relative; display: inline-flex; }
.adeck-compact-label { max-width: 190px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.adeck-composer-pop { position: absolute; bottom: calc(100% + 6px); left: 0; z-index: 40; display: flex; flex-direction: column; gap: 6px; padding: 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-panel)); box-shadow: var(--dsw-elevation-panel); }
.adeck-composer-pop .adeck-select-wrap { width: 200px; }
.adeck-composer-pop .adeck-select { width: 100%; }
.adeck-composer-meta > .adeck-select { flex: 0 1 auto; min-width: 72px; }
.adeck-composer-row > button { margin-left: auto; }
.adeck-composer-row .adeck-spacer { flex: 1 1 0; min-width: 0; }
.adeck-composer-row .adeck-composer-meta { flex: 0 1 auto; min-width: 0; }
.adeck-composer-row > button { flex: none; white-space: nowrap; }
.adeck-composer-meta { display: flex; align-items: center; gap: 10px; font-size: 11.5px; color: var(--dsw-alias-label-tertiary); flex-wrap: wrap; }
.adeck-seg { display: inline-flex; border: 1px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-sm); overflow: hidden; background: var(--dsw-alias-bg-layer-1); }
.adeck-seg button { font: inherit; font-size: 11px; padding: 3px 10px; border: none; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; }
.adeck-seg button[data-active="true"] { background: var(--dsw-alias-interactive-bg-active); color: var(--dsw-alias-label-primary); font-weight: 600; }
.adeck-seg button:hover:not([data-active="true"]) { background: var(--dsw-alias-interactive-bg-hover); }

/* empty state */
.adeck-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 14px; padding: 32px 40px; text-align: center; overflow-y: auto; overflow-x: hidden; min-height: 0; }
.adeck-empty > * { flex: none; max-width: 100%; }
.adeck-empty-steps { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; margin: 4px 0 10px; }
.adeck-empty .adeck-git-row { flex-wrap: wrap; justify-content: center; }
.adeck-empty-art { opacity: 0.9; }
.adeck-empty h2 { font-size: 17px; margin: 0; font-weight: 650; letter-spacing: -0.01em; }
.adeck-empty p { font-size: 13px; color: var(--dsw-alias-label-secondary); max-width: 560px; margin: 0; line-height: 1.65; }
.adeck-empty-agents { display: flex; gap: 10px; margin-top: 4px; flex-wrap: wrap; justify-content: center; max-width: 720px; }
.adeck-empty-agent { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 12px 18px; border: 1px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-layer-2); font-size: 12px; color: var(--dsw-alias-label-secondary); min-width: 108px; }
.adeck-empty-agent[data-available="false"] { opacity: 0.5; }

/* right panel */
.adeck-tabs { display: flex; gap: 2px; padding: 8px 16px 0; border-bottom: 1px solid var(--dsw-alias-border-l1); flex: none; }
.adeck-tab { font: inherit; font-size: 12.5px; padding: 7px 14px; border: none; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; border-bottom: 2px solid transparent; font-weight: 500; }
.adeck-tab:hover { color: var(--dsw-alias-label-secondary); }
.adeck-tab[data-active="true"] { color: var(--dsw-alias-label-primary); border-bottom-color: var(--dsw-alias-brand-primary); font-weight: 600; }
.adeck-right-body { flex: 1; overflow-y: auto; min-height: 0; padding: 14px 16px; display: flex; flex-direction: column; gap: 12px; }
.adeck-panel-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.adeck-panel-head .adeck-section-title { padding: 0; flex: 1; }
.adeck-file-row { display: flex; align-items: center; gap: 8px; font-size: 12px; padding: 5px 8px; border-radius: var(--dsw-radius-sm); cursor: pointer; border: 1px solid transparent; }
.adeck-file-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
.adeck-file-row[data-active="true"] { background: var(--dsw-alias-interactive-bg-active); border-color: var(--dsw-alias-border-l1); }
.adeck-file-path { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; direction: rtl; text-align: left; font-family: ui-monospace, Menlo, monospace; font-size: 11.5px; }
.adeck-file-stat { font-size: 11px; font-family: ui-monospace, Menlo, monospace; white-space: nowrap; flex: none; }
.adeck-file-path { min-width: 0; }
.adeck-select-pop { max-width: min(360px, 80vw); }
.adeck-select-pop .adeck-select-opt { overflow: hidden; text-overflow: ellipsis; }
.adeck-file-stat .adeck-add { color: var(--dsw-alias-state-success-primary); }
.adeck-file-stat .adeck-del { color: var(--dsw-alias-state-error-primary); }
.adeck-diffview { border: 1px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-md); overflow: auto; max-height: 440px; background: var(--dsw-alias-bg-layer-2); }
.adeck-diffview-head { position: sticky; top: 0; background: var(--dsw-alias-bg-layer-3); border-bottom: 1px solid var(--dsw-alias-border-l1); padding: 5px 12px; font-size: 11px; font-family: ui-monospace, Menlo, monospace; color: var(--dsw-alias-label-secondary); z-index: 1; }
.adeck-diff-line { display: flex; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; line-height: 1.6; }
.adeck-diff-num { flex: none; width: 38px; text-align: right; padding-right: 8px; color: var(--dsw-alias-label-tertiary); opacity: 0.7; user-select: none; }
.adeck-diff-text { flex: 1; padding: 0 10px; white-space: pre-wrap; word-break: break-word; }
.adeck-diff-line[data-kind="add"] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent); }
.adeck-diff-line[data-kind="add"] .adeck-diff-text { color: var(--dsw-alias-state-success-primary); }
.adeck-diff-line[data-kind="del"] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); }
.adeck-diff-line[data-kind="del"] .adeck-diff-text { color: var(--dsw-alias-state-error-primary); }
.adeck-diff-line[data-kind="hunk"] .adeck-diff-text { color: var(--dsw-alias-brand-primary); }
.adeck-diff-line[data-kind="meta"] .adeck-diff-text { color: var(--dsw-alias-label-tertiary); }
.adeck-git-actions { display: flex; flex-direction: column; gap: 8px; border-top: 1px solid var(--dsw-alias-border-l1); padding-top: 12px; }
.adeck-git-row { display: flex; gap: 8px; flex-wrap: wrap; }
.adeck-git-row > * { flex: 1 1 140px; min-width: 0; }
.adeck-git-row > .adeck-chip, .adeck-git-row > .adeck-hint, .adeck-git-row > button, .adeck-git-row > .adeck-select-wrap { flex: 0 0 auto; }
.adeck-pr-card { border: 1px solid color-mix(in srgb, var(--dsw-alias-state-success-primary) 35%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 7%, transparent); border-radius: var(--dsw-radius-md); padding: 9px 12px; font-size: 12px; display: flex; flex-direction: column; gap: 3px; }
.adeck-pr-link { color: var(--dsw-alias-link); text-decoration: none; word-break: break-all; }
.adeck-pr-link:hover { text-decoration: underline; }
.adeck-info-grid { display: grid; grid-template-columns: 88px 1fr; gap: 7px 12px; font-size: 12px; margin: 0; }
.adeck-info-grid dt { color: var(--dsw-alias-label-tertiary); margin: 0; }
.adeck-info-grid dd { margin: 0; word-break: break-all; font-family: ui-monospace, Menlo, monospace; font-size: 11.5px; }
.adeck-info-grid dd.adeck-plain { font-family: var(--dsw-font-family); font-size: 12px; }

/* dialogs / toast */
.adeck-field { display: flex; flex-direction: column; gap: 5px; font-size: 12px; }
.adeck-field > label { color: var(--dsw-alias-label-secondary); font-weight: 600; font-size: 12px; }
.adeck-field-row { display: flex; gap: 12px; }
.adeck-field-row > .adeck-field { flex: 1; }
.adeck-check { display: flex; align-items: center; gap: 8px; font-size: 12.5px; cursor: pointer; color: var(--dsw-alias-label-secondary); }
.adeck-check input { accent-color: var(--dsw-alias-brand-primary); width: 14px; height: 14px; }
.adeck-dialog-body { display: flex; flex-direction: column; gap: 14px; }
.adeck-dialog-actions { display: flex; justify-content: flex-end; gap: 8px; }
.adeck-agent-pick { display: flex; gap: 8px; flex-wrap: wrap; }
.adeck-agent-option { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-layer-1); cursor: pointer; font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
.adeck-agent-option[data-selected="true"] { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent); color: var(--dsw-alias-label-primary); font-weight: 600; }
.adeck-agent-option[data-available="false"] { opacity: 0.45; cursor: default; }
.adeck-toast { position: fixed; top: 16px; bottom: auto; left: 50%; transform: translateX(-50%); background: var(--dsw-alias-bg-layer-3); border: 1px solid var(--dsw-alias-border-l2); color: var(--dsw-alias-label-primary); font-size: 12.5px; padding: 9px 18px; border-radius: 999px; box-shadow: var(--dsw-elevation-panel); z-index: 80; max-width: 70vw; animation: adeck-toast-in 0.18s ease; }
.adeck-toast[data-tone="error"] { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 50%, transparent); color: var(--dsw-alias-state-error-primary); }
@keyframes adeck-toast-in { from { opacity: 0; transform: translateX(-50%) translateY(-8px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }
.adeck-hint { font-size: 11px; color: var(--dsw-alias-label-tertiary); }
.adeck-picker { border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; overflow: hidden; }
.adeck-picker-bar { display: flex; align-items: center; gap: 6px; padding: 6px 8px; border-bottom: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); }
.adeck-picker-crumbs { display: flex; align-items: center; gap: 2px; flex: 1; min-width: 0; overflow-x: auto; scrollbar-width: none; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.adeck-picker-crumbs::-webkit-scrollbar { display: none; }
.adeck-picker-crumbs button { border: none; background: transparent; color: inherit; font: inherit; cursor: pointer; padding: 2px 3px; border-radius: 4px; max-width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.adeck-picker-crumbs button:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.adeck-picker-list { max-height: 240px; overflow: auto; padding: 4px; }
.adeck-picker-row { display: flex; align-items: center; gap: 8px; width: 100%; border: none; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12.5px; padding: 6px 8px; border-radius: 6px; cursor: pointer; text-align: left; }
.adeck-picker-row:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.adeck-picker-row span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.adeck-install-list { display: flex; flex-direction: column; gap: 8px; max-height: 46vh; overflow: auto; }
.adeck-install-card { display: flex; align-items: center; gap: 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; padding: 10px 12px; flex-wrap: wrap; }
.adeck-install-card .adeck-ws-row-side { margin-left: auto; }
.adeck-install-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.adeck-install-log { max-height: 160px; overflow: auto; margin-top: 10px; font-size: 11px; }
.adeck-chip[data-tone="ok"] { color: #2e7d32; border-color: color-mix(in srgb, #2e7d32 45%, transparent); }
@media (prefers-color-scheme: dark) { .adeck-chip[data-tone="ok"] { color: #98c379; } }
.adeck-config-editor { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
.adeck-config-textarea { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; line-height: 1.5; }
.adeck-agent-chip { border: none; cursor: pointer; font: inherit; }
.adeck-agent-chip:hover { background: var(--dsw-alias-interactive-bg-hover); }
.adeck-word-del { background: color-mix(in srgb, #e5534b 32%, transparent); border-radius: 3px; }
.adeck-word-add { background: color-mix(in srgb, #50a14f 32%, transparent); border-radius: 3px; }
.adeck-md-img { display: block; max-width: 100%; max-height: 320px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1); margin: 6px 0; }
.adeck-tok-kw { color: #a626a4; }
.adeck-tok-str { color: #2e7d32; }
.adeck-tok-com { color: var(--dsw-alias-label-tertiary); font-style: italic; }
.adeck-tok-num { color: #986801; }
.adeck-tok-fn { color: #4078f2; }
@media (prefers-color-scheme: dark) {
  .adeck-tok-kw { color: #c678dd; }
  .adeck-tok-str { color: #98c379; }
  .adeck-tok-num { color: #d19a66; }
  .adeck-tok-fn { color: #61afef; }
}
.adeck-codecard-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.adeck-copy { border: none; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; font-size: 11px; padding: 2px 5px; border-radius: 5px; line-height: 1; }
.adeck-copy:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.adeck-callout { display: flex; gap: 8px; align-items: flex-start; border: 1px solid var(--dsw-alias-border-l1); border-left-width: 3px; border-radius: 8px; padding: 8px 10px; margin: 6px 0; font-size: 12.5px; }
.adeck-callout[data-tone="warn"] { border-left-color: #e5534b; background: color-mix(in srgb, #e5534b 7%, transparent); }
.adeck-callout[data-tone="tip"] { border-left-color: #50a14f; background: color-mix(in srgb, #50a14f 7%, transparent); }
.adeck-callout[data-tone="info"] { border-left-color: #4078f2; background: color-mix(in srgb, #4078f2 7%, transparent); }
.adeck-callout-label { font-weight: 600; flex: none; }
.adeck-task-item { list-style: none; display: flex; gap: 8px; align-items: flex-start; }
.adeck-task { flex: none; width: 14px; height: 14px; margin-top: 2px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 4px; display: inline-flex; align-items: center; justify-content: center; font-size: 10px; color: var(--dsw-alias-label-primary); }
.adeck-task[data-done="true"] { background: var(--dsw-alias-interactive-bg-hover); border-color: var(--dsw-alias-label-tertiary); }
.adeck-inline-link { border: none; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-link, #4078f2); cursor: pointer; font: inherit; font-size: 0.92em; padding: 1px 5px; border-radius: 5px; text-decoration: underline dotted; }
.adeck-inline-link:hover { background: var(--dsw-alias-interactive-bg-hover); }
.adeck-agent-block { display: flex; flex-direction: column; gap: 4px; }
.adeck-msg-meta { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--dsw-alias-label-tertiary); padding: 0 2px; }
.adeck-msg-meta .adeck-spacer { flex: 1; }
.adeck-msg-meta .adeck-copy { opacity: 0; transition: opacity 0.12s; }
.adeck-agent-block:hover .adeck-msg-meta .adeck-copy { opacity: 1; }
.adeck-timeline { position: relative; }
.adeck-jump { position: sticky; bottom: 8px; left: 50%; transform: translateX(-50%); display: block; margin: 0 auto; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11.5px; padding: 5px 12px; border-radius: 999px; cursor: pointer; box-shadow: var(--dsw-elevation-panel); z-index: 5; }
.adeck-jump:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); }
.adeck-dot[data-status="running"] { animation: adeck-pulse 1.2s ease-in-out infinite; }
@keyframes adeck-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.adeck-linklike { border: none; background: transparent; color: var(--dsw-alias-label-tertiary); font: inherit; font-size: 11.5px; cursor: pointer; padding: 2px 0; text-align: left; }
.adeck-linklike:hover { color: var(--dsw-alias-label-secondary); text-decoration: underline; }
.adeck-ws-body { display: flex; flex-direction: column; gap: 12px; }
.adeck-ws-card { border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; padding: 12px; background: var(--dsw-alias-bg-layer-1); display: flex; flex-direction: column; gap: 10px; }
.adeck-ws-head { display: flex; align-items: baseline; gap: 8px; }
.adeck-ws-title { font-size: 12.5px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.adeck-ws-actions { display: flex; align-items: center; gap: 10px; }
.adeck-ws-path { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; color: var(--dsw-alias-label-tertiary); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.adeck-ws-create { display: flex; align-items: center; gap: 10px; }
.adeck-ws-create .adeck-input { flex: 1; min-width: 0; }
.adeck-ws-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.adeck-ws-chip { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); border-radius: 999px; padding: 5px 12px; font: inherit; font-size: 12px; cursor: pointer; }
.adeck-ws-chip:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
.adeck-ws-list { display: flex; flex-direction: column; gap: 2px; }
.adeck-ws-row { display: flex; align-items: center; gap: 10px; padding: 8px; border-radius: 8px; }
.adeck-ws-row:hover { background: var(--dsw-alias-interactive-bg-hover); }
.adeck-ws-row-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.adeck-ws-name { font-size: 12.5px; font-weight: 500; color: var(--dsw-alias-label-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.adeck-ws-row-path { font-size: 10.5px; color: var(--dsw-alias-label-tertiary); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.adeck-ws-row-side { display: flex; align-items: center; gap: 6px; flex: 0 1 auto; flex-wrap: wrap; justify-content: flex-end; min-width: 0; }
.adeck-ws-row-side > * { flex: 0 0 auto; }
.adeck-ws-row-side .adeck-pre { flex: 1 1 100%; }
.adeck-ws-row { flex-wrap: wrap; }
.adeck-ws-row-main { flex: 1 1 180px; }
.adeck-ws-remove { color: var(--dsw-alias-label-tertiary); }
.adeck-ws-remove:hover { color: var(--dsw-alias-label-danger, #e5534b); }
.adeck-picker { border-radius: 10px; }
.adeck-picker-list { max-height: 220px; }
.adeck-picker-row { padding: 7px 8px; border-radius: 8px; }
.adeck-picker-row svg { flex: none; color: var(--dsw-alias-label-tertiary); }
.adeck-picker-row:hover svg { color: var(--dsw-alias-label-secondary); }
.adeck-repo-name { font-weight: 600; }
.adeck-repo-empty { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 2px 12px 8px 34px; color: var(--dsw-alias-label-tertiary); font-size: 11.5px; }
.adeck-section-title .adeck-spacer { flex: 1; }
.adeck-mention-pop { position: absolute; z-index: 1000; left: 12px; right: 12px; bottom: calc(100% - 8px); max-height: 220px; overflow: auto; background: var(--dsw-alias-bg-layer-3, #2a2b30); border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; box-shadow: var(--dsw-elevation-panel); padding: 4px; }
@media (prefers-color-scheme: light) { .adeck-mention-pop, .adeck-menu-pop { background: var(--dsw-alias-bg-layer-3, #ffffff); } }
.adeck-mention-item { display: block; width: 100%; text-align: left; border: none; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; padding: 6px 8px; border-radius: 6px; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.adeck-mention-item[data-active="true"] { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.adeck-attach-row { display: flex; flex-wrap: wrap; gap: 6px; padding: 6px 2px 0; }
.adeck-attach-chip { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; padding: 2px 8px; }
.adeck-attach-chip button { border: none; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; font-size: 12px; padding: 0 2px; }
.adeck-palette-list { display: flex; flex-direction: column; gap: 2px; margin-top: 10px; max-height: 320px; overflow: auto; }
.adeck-palette-item { display: flex; align-items: center; gap: 8px; border: none; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12.5px; padding: 7px 8px; border-radius: 8px; cursor: pointer; text-align: left; }
.adeck-palette-item[data-active="true"] { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.adeck-composer-card { position: relative; }
.adeck-toast-stack { position: fixed; right: 18px; bottom: 18px; z-index: 60; display: flex; flex-direction: column; gap: 6px; align-items: flex-end; }
.adeck-toast-stack .adeck-toast { display: flex; align-items: center; gap: 8px; position: static; inset: auto; transform: none; }
.adeck-toast-x { border: none; background: transparent; color: inherit; cursor: pointer; font-size: 14px; line-height: 1; padding: 2px; }
.adeck-toast-action { border: 1px solid currentColor; background: transparent; color: inherit; border-radius: 6px; font-size: 11px; padding: 2px 7px; cursor: pointer; }
.adeck-approval-stat { border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-warn, #d19a66); border-radius: 999px; padding: 2px 9px; font: inherit; font-size: 11.5px; cursor: pointer; }
.adeck-toast-snooze { border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-panel); color: var(--dsw-alias-label-secondary); border-radius: 8px; font-size: 11px; padding: 3px 8px; cursor: pointer; }
.adeck-thread-row[draggable="true"] { cursor: grab; }
.adeck-select { display: inline-flex; align-items: center; gap: 6px; justify-content: space-between; cursor: pointer; font: inherit; color: inherit; background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; padding: 5px 9px; }
.adeck-select[data-size="sm"] { padding: 3px 7px; font-size: 12px; }
.adeck-select-value { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.adeck-select-caret { font-size: 9px; opacity: 0.7; flex: none; }
.adeck-select-pop { position: absolute; top: calc(100% + 4px); left: 0; z-index: 1000; min-width: 100%; max-height: 240px; overflow: auto; display: flex; flex-direction: column; background: var(--dsw-alias-bg-layer-3, #2a2b30); border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; box-shadow: 0 10px 32px rgba(0, 0, 0, 0.45); padding: 4px; }
@media (prefers-color-scheme: light) { .adeck-select-pop { background: var(--dsw-alias-bg-layer-3, #ffffff); } }
.adeck-select-opt { border: none; background: transparent; color: inherit; text-align: left; font: inherit; font-size: 12px; padding: 5px 8px; border-radius: 6px; cursor: pointer; white-space: nowrap; }
.adeck-select-opt[data-hi="true"] { background: var(--dsw-alias-bg-layer-2); }
.adeck-select-opt[aria-selected="true"] { color: var(--dsw-alias-label-link, #4078f2); }
.adeck-term-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.adeck-term-row .adeck-term-input { flex: 1 1 160px; min-width: 0; }
.adeck-term { display: flex; flex-direction: column; gap: 8px; height: 100%; min-height: 0; }
.adeck-term-pre { flex: 1; min-height: 120px; overflow: auto; margin: 0; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; line-height: 1.5; background: var(--dsw-alias-bg-inset, rgba(0,0,0,0.12)); border-radius: 8px; padding: 8px; white-space: pre-wrap; word-break: break-all; }
.adeck-term-row { display: flex; gap: 6px; }
.adeck-term-input { flex: 1; min-width: 0; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
.adeck-split { display: grid; grid-template-columns: 1fr 1fr; gap: 0; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; overflow: auto; max-height: 420px; }
.adeck-split-col { min-width: 0; overflow: hidden; }
.adeck-split-col + .adeck-split-col { border-left: 1px solid var(--dsw-alias-border-l1); }
.adeck-split-head { position: sticky; top: 0; background: var(--dsw-alias-bg-panel); padding: 4px 8px; font-size: 11px; color: var(--dsw-alias-label-tertiary); border-bottom: 1px solid var(--dsw-alias-border-l1); }
.adeck-branch-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.adeck-keys-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 7px 2px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.adeck-keys-combo { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; min-width: 110px; }
.adeck-resizer { flex: none; width: 7px; margin: 0 -3px; cursor: col-resize; position: relative; z-index: 6; background: transparent; }
.adeck-resizer::after { content: ""; position: absolute; top: 0; bottom: 0; left: 3px; width: 1px; background: transparent; transition: background 0.12s; }
.adeck-resizer:hover::after, .adeck-resizer:focus-visible::after { background: var(--dsw-alias-label-link, #4078f2); width: 2px; }
body[data-resizing] { cursor: col-resize; user-select: none; }
body[data-resizing] * { cursor: col-resize !important; }
@media (max-width: 760px) { .adeck-resizer { display: none; } }
.adeck-left-toggle { display: none; }
@media (max-width: 900px) {
  .adeck-body { position: relative; }
  .adeck-right[data-collapsed="false"] { position: absolute; right: 0; top: 0; bottom: 0; z-index: 24; width: min(var(--adeck-right-w), calc(100vw - 48px)); box-shadow: var(--dsw-elevation-panel); }
  .adeck-right[data-collapsed="true"] { display: flex; width: 44px; }
}
@media (max-width: 760px) {
  .adeck-left-toggle { display: inline-flex; }
  .adeck-left { position: absolute; z-index: 25; top: 0; bottom: 0; left: 0; width: 280px; box-shadow: var(--dsw-elevation-panel); transform: translateX(-100%); transition: transform 0.18s ease; }
  .adeck-page[data-left="open"] .adeck-left { transform: none; }
  .adeck-body { position: relative; }
}
`

let injected = null

/** Inject the deck stylesheet once; returns the disposer. */
export function injectStyles() {
  if (injected === null) {
    const style = document.createElement('style')
    style.setAttribute('data-agent-deck', '')
    style.textContent = CSS
    document.head.appendChild(style)
    injected = style
  }
  return () => {
    if (injected !== null) { injected.remove(); injected = null }
  }
}
