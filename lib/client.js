window.__ModuleLoader__.load({
  id: "@wilshi/dsh-agent-deck",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/entry.jsx
var entry_exports = {};
__export(entry_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(entry_exports);

// src/client/store.js
var import_dsh_client_store = require("@deepseek-ai/dsh-client-store");
function readOrder() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem("adeck-order") : null;
    if (raw !== null) return JSON.parse(raw);
  } catch {
  }
  return [];
}
function readKeymap() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem("adeck-keymap") : null;
    if (raw !== null) return JSON.parse(raw);
  } catch {
  }
  return {};
}
function readWidths() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem("adeck-widths") : null;
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      return { left: Math.min(480, Math.max(220, Number(parsed.left) || 288)), right: Math.min(560, Math.max(300, Number(parsed.right) || 400)) };
    }
  } catch {
  }
  return { left: 288, right: 400 };
}
function createDeckStore() {
  return (0, import_dsh_client_store.defineStore)({
    init: () => ({
      ready: false,
      connection: "connecting",
      threads: [],
      agents: [],
      repos: { registered: [], suggestions: [] },
      approvals: [],
      events: {},
      loaded: {},
      selectedThreadId: null,
      rightTab: "changes",
      diffView: "unified",
      keymap: readKeymap(),
      diff: {},
      diffLoading: {},
      pr: {},
      composer: {},
      dialog: null,
      leftOpen: false,
      rightOpen: true,
      paletteOpen: false,
      attachments: {},
      leftWidth: readWidths().left,
      rightWidth: readWidths().right,
      toast: null,
      toasts: [],
      snoozeUntil: 0,
      threadOrder: readOrder(),
      history: [],
      historyIndex: -1,
      busy: {}
    }),
    actions: {
      setSnapshot: (draft, snapshot) => {
        draft.threads = snapshot.threads ?? [];
        draft.agents = snapshot.agents ?? [];
        draft.repos = snapshot.repos ?? { registered: [], suggestions: [] };
        draft.approvals = snapshot.approvals ?? [];
        draft.ready = true;
        if (draft.selectedThreadId !== null && !draft.threads.some((t) => t.id === draft.selectedThreadId)) {
          draft.selectedThreadId = draft.threads[0]?.id ?? null;
        }
        if (draft.selectedThreadId === null && draft.threads.length > 0) {
          draft.selectedThreadId = draft.threads[0].id;
        }
      },
      setConnection: (draft, state) => {
        draft.connection = state;
      },
      upsertThread: (draft, thread) => {
        const index = draft.threads.findIndex((t) => t.id === thread.id);
        if (index === -1) draft.threads.unshift(thread);
        else draft.threads[index] = thread;
        draft.threads.sort((a, b) => b.updatedAt - a.updatedAt);
      },
      removeThread: (draft, id) => {
        draft.threads = draft.threads.filter((t) => t.id !== id);
        if (draft.selectedThreadId === id) {
          draft.selectedThreadId = draft.threads[0]?.id ?? null;
          draft.rightTab = "changes";
        }
        draft.history = draft.history.filter((x) => x !== id);
        draft.historyIndex = Math.min(draft.historyIndex, draft.history.length - 1);
        delete draft.events[id];
        delete draft.loaded[id];
        delete draft.diff[id];
        delete draft.pr[id];
        if (draft.selectedThreadId === id) draft.selectedThreadId = draft.threads[0]?.id ?? null;
      },
      setEvents: (draft, id, events) => {
        draft.events[id] = events;
        draft.loaded[id] = true;
      },
      appendEvents: (draft, id, events) => {
        const existing = draft.events[id] ?? [];
        const seen = new Set(existing.map((e) => e.seq));
        for (const event of events) {
          if (seen.has(event.seq)) continue;
          seen.add(event.seq);
          let lo = 0;
          let hi = existing.length;
          while (lo < hi) {
            const mid = lo + hi >> 1;
            if (existing[mid].seq < event.seq) lo = mid + 1;
            else hi = mid;
          }
          existing.splice(lo, 0, event);
        }
        draft.events[id] = existing;
      },
      setApprovals: (draft, approvals) => {
        draft.approvals = approvals;
      },
      setRepos: (draft, repos) => {
        draft.repos = repos;
      },
      select: (draft, id) => {
        draft.selectedThreadId = id;
        draft.history = [...draft.history.slice(0, draft.historyIndex + 1), id].slice(-40);
        draft.historyIndex = draft.history.length - 1;
      },
      setRightTab: (draft, tab) => {
        draft.rightTab = tab;
      },
      setDiff: (draft, id, diff) => {
        draft.diff[id] = diff;
        draft.diffLoading[id] = false;
      },
      setDiffLoading: (draft, id, loading) => {
        draft.diffLoading[id] = loading;
      },
      setPr: (draft, id, pr) => {
        draft.pr[id] = pr;
      },
      setComposer: (draft, id, text) => {
        draft.composer[id] = text;
      },
      setDialog: (draft, dialog) => {
        draft.dialog = dialog;
      },
      setLeftOpen: (draft, open) => {
        draft.leftOpen = open;
      },
      setRightOpen: (draft, open) => {
        draft.rightOpen = open;
      },
      setPaletteOpen: (draft, open) => {
        draft.paletteOpen = open;
      },
      setLeftWidth: (draft, width) => {
        draft.leftWidth = width;
      },
      setRightWidth: (draft, width) => {
        draft.rightWidth = width;
      },
      setDiffView: (draft, view) => {
        draft.diffView = view;
      },
      setKeymap: (draft, map) => {
        draft.keymap = map;
      },
      pushToast: (draft, toast) => {
        if (Date.now() < draft.snoozeUntil && toast.tone !== "error") return;
        draft.toasts = [...draft.toasts.slice(-3), { id: Date.now() + Math.random(), ...toast }];
      },
      dismissToast: (draft, id) => {
        draft.toasts = draft.toasts.filter((x) => x.id !== id);
      },
      snoozeToasts: (draft, minutes) => {
        draft.snoozeUntil = Date.now() + minutes * 6e4;
        draft.toasts = draft.toasts.filter((x) => x.tone === "error");
      },
      setThreadOrder: (draft, order) => {
        draft.threadOrder = order;
      },
      goHistory: (draft, delta) => {
        const next = draft.historyIndex + delta;
        if (next >= 0 && next < draft.history.length) {
          draft.historyIndex = next;
          draft.selectedThreadId = draft.history[next];
        }
      },
      addAttachment: (draft, id, att) => {
        (draft.attachments[id] ??= []).push(att);
      },
      removeAttachment: (draft, id, name2) => {
        draft.attachments[id] = (draft.attachments[id] ?? []).filter((a) => a.name !== name2);
      },
      clearAttachments: (draft, id) => {
        draft.attachments[id] = [];
      },
      setToast: (draft, toast) => {
        draft.toast = toast;
      },
      setBusy: (draft, key, value) => {
        draft.busy[key] = value;
      }
    }
  });
}

// src/client/api.js
var BASE = "/agent-deck/api";
async function call(path, options = {}) {
  try {
    const resp = await fetch(BASE + path, {
      method: options.method ?? "GET",
      ...options.body !== void 0 ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(options.body) } : {}
    });
    return { ok: resp.ok, status: resp.status, body: await resp.json().catch(() => ({})) };
  } catch (error) {
    return { ok: false, status: 0, body: { error: String(error?.message ?? error) } };
  }
}
var api = {
  state: () => call("/state"),
  events: (id, from = 0) => call("/threads/" + id + "/events?from=" + from),
  createThread: (request) => call("/threads", { method: "POST", body: request }),
  prompt: (id, text, attachments) => call("/threads/" + id + "/prompt", { method: "POST", body: { text, attachments: attachments ?? [] } }),
  cancel: (id) => call("/threads/" + id + "/cancel", { method: "POST" }),
  policy: (id, policy) => call("/threads/" + id + "/policy", { method: "POST", body: { policy } }),
  setMode: (id, modeId) => call("/threads/" + id + "/mode", { method: "POST", body: { modeId } }),
  archive: (id) => call("/threads/" + id + "/archive", { method: "POST" }),
  unarchive: (id) => call("/threads/" + id + "/unarchive", { method: "POST" }),
  remove: (id, keepWorktree) => call("/threads/" + id + (keepWorktree ? "?keepWorktree=true" : ""), { method: "DELETE" }),
  handoff: (id, agentId, note) => call("/threads/" + id + "/handoff", { method: "POST", body: { agentId, note } }),
  diff: (id, range) => call("/threads/" + id + "/diff" + (range != null && range.to != null ? "?to=" + range.to + (range.from != null ? "&from=" + range.from : "") : "")),
  setModel: (id, value) => call("/threads/" + id + "/model", { method: "POST", body: { value } }),
  rollback: (id, turn) => call("/threads/" + id + "/rollback", { method: "POST", body: { turn } }),
  fork: (id) => call("/threads/" + id + "/fork", { method: "POST", body: {} }),
  files: (id, query) => call("/threads/" + id + "/files?query=" + encodeURIComponent(query ?? "")),
  fsChildren: (path) => call("/fs/children?path=" + encodeURIComponent(path)),
  createWorkspace: (body) => call("/workspaces", { method: "POST", body }),
  removeRepo: (path) => call("/repos?path=" + encodeURIComponent(path), { method: "DELETE" }),
  catalog: () => call("/agents/catalog"),
  installAgent: (id, scope) => call("/agents/" + id + "/install", { method: "POST", body: { scope } }),
  uninstallAgent: (id, scope) => call("/agents/" + id + "/uninstall", { method: "POST", body: { scope } }),
  agentConfigs: (id) => call("/agents/" + id + "/configs"),
  agentConfigRead: (id, path) => call("/agents/" + id + "/config?path=" + encodeURIComponent(path)),
  agentConfigSave: (id, path, content) => call("/agents/" + id + "/config", { method: "POST", body: { path, content } }),
  agentConfigRestore: (id, path) => call("/agents/" + id + "/config/restore", { method: "POST", body: { path } }),
  commit: (id, message) => call("/threads/" + id + "/commit", { method: "POST", body: { message } }),
  push: (id) => call("/threads/" + id + "/push", { method: "POST" }),
  pr: (id, body) => call("/threads/" + id + "/pr", { method: "POST", body }),
  prStatus: (id) => call("/threads/" + id + "/pr"),
  decide: (approvalId, optionId) => call("/approvals/" + approvalId + "/decide", { method: "POST", body: { optionId } }),
  refreshAgents: () => call("/agents/refresh", { method: "POST" }),
  repos: () => call("/repos"),
  termRead: (id, from) => call("/threads/" + id + "/term?from=" + (from ?? 0)),
  termWrite: (id, line) => call("/threads/" + id + "/term", { method: "POST", body: { line } }),
  termKill: (id) => call("/threads/" + id + "/term/kill", { method: "POST", body: {} }),
  branchInfo: (id) => call("/threads/" + id + "/branch"),
  switchBranch: (id, name2, create) => call("/threads/" + id + "/branch", { method: "POST", body: { name: name2, create } }),
  dshSessions: (q) => call("/dsh/sessions?q=" + encodeURIComponent(q ?? "")),
  mcpServers: () => call("/mcp/servers"),
  credDescribe: (ref) => call("/credentials/describe?ref=" + encodeURIComponent(ref)),
  credResolve: (ref) => call("/credentials/resolve?ref=" + encodeURIComponent(ref)),
  credSet: (ref, value) => call("/credentials/set", { method: "POST", body: { ref, value } }),
  credUnset: (ref) => call("/credentials/unset", { method: "POST", body: { ref } }),
  mcpRestart: (name2) => call("/mcp/servers/" + name2 + "/restart", { method: "POST", body: {} }),
  mcpProbe: (name2) => call("/mcp/probe", { method: "POST", body: { name: name2 } }),
  mcpTools: (server) => call("/mcp/tools", { method: "POST", body: { server } }),
  remoteList: () => call("/remote/connections"),
  remoteAdd: (conn) => call("/remote/connections", { method: "POST", body: conn }),
  remoteRemove: (id) => call("/remote/connections/" + id, { method: "DELETE" }),
  remoteExec: (id, command) => call("/remote/exec", { method: "POST", body: { id, command } }),
  remoteBrowse: (id, path) => call("/remote/list", { method: "POST", body: { id, path } }),
  mcpCall: (server, tool, args) => call("/mcp/call", { method: "POST", body: { server, tool, args } }),
  dshSession: (id) => call("/dsh/sessions/" + id),
  addRepo: (path) => call("/repos", { method: "POST", body: { path } }),
  branches: (path) => call("/branches?path=" + encodeURIComponent(path))
};
function openEventStream(onFrame, onStatus) {
  let source = null;
  let closed = false;
  let everOpened = false;
  const connect = () => {
    if (closed) return;
    onStatus(everOpened ? "reconnecting" : "connecting");
    source = new EventSource(BASE + "/events");
    source.onopen = () => {
      everOpened = true;
      onStatus("live");
    };
    source.onmessage = (message) => {
      try {
        onFrame(JSON.parse(message.data));
      } catch {
      }
    };
    source.onerror = () => {
      if (closed) return;
      onStatus(navigator.onLine === false ? "offline" : "reconnecting");
    };
  };
  connect();
  return {
    close() {
      closed = true;
      if (source !== null) source.close();
    }
  };
}

// src/client/locale.js
var NS = "agentDeck";
var en = {
  panel: "Agent Deck",
  "header.subtitle": "Local coding agents, one control plane",
  "header.newThread": "New thread",
  "header.refreshAgents": "Re-detect agents",
  "connection.live": "Live",
  "connection.reconnecting": "Reconnecting\u2026",
  "connection.offline": "Offline",
  "empty.title": "Drive your coding agents from one deck",
  "empty.step1": "1. Pick repo & agent",
  "empty.step2": "2. Prompt \u2192 review diff",
  "empty.step3": "3. Commit / push / PR",
  "empty.body": "Start a thread to run Claude Code, Codex, Kimi, or any ACP agent on a repository. Each thread can work in its own git worktree; you review diffs, answer approvals, and ship commits and PRs from here.",
  "empty.noAgents": "No coding agent detected. Install and sign in to at least one CLI (claude, codex, or kimi), then re-detect.",
  "threads.title": "Threads",
  "threads.archived": "Archived",
  "threads.empty": "No threads yet.",
  "threads.archivedGroup": "Archived",
  "threads.filter": "Filter threads\u2026",
  "threads.noMatch": "No threads match the filter.",
  "error.endpointHint": "The agent's model endpoint failed to connect. Check that CLI's own model config and network; the deck only drives the agent.",
  "threads.turns": "turns",
  "repos.add": "Add repository",
  "repos.placeholder": "Absolute path to a git repository",
  "repos.added": "Repository added",
  "status.idle": "Ready",
  "status.starting": "Starting\u2026",
  "status.running": "Running",
  "status.error": "Error",
  "status.exited": "Exited",
  "status.archived": "Archived",
  "composer.placeholder": "Send a follow-up to the agent\u2026",
  "composer.send": "Send",
  "composer.cancel": "Stop",
  "composer.busy": "Agent is working\u2026",
  "composer.archived": "This thread is archived. Unarchive it to continue.",
  "approval.title": "Permission required",
  "approval.pending": "Waiting for your decision",
  "approval.truncated": "\n\u2026 (truncated)",
  "approval.decided": "Decided",
  "approval.cancelled": "Cancelled",
  "approval.auto": "Auto-approved by policy",
  "approval.autoRejected": "Auto-denied by policy",
  "mode.label": "Mode",
  "mode.default": "Agent default",
  "info.mode": "Mode",
  "info.model": "Model",
  "model.label": "Model",
  "diff.rangeWhole": "Whole thread",
  "diff.rangeTurn": "Turn",
  "sort.label": "Sort",
  "sort.recent": "Recent",
  "sort.name": "Name",
  "sort.turns": "Turns",
  "left.toggle": "Thread list",
  "right.collapse": "Collapse panel",
  "palette.title": "Command palette",
  "palette.placeholder": "Type a command or thread name\u2026",
  "palette.empty": "No matches",
  "palette.action": "Action",
  "palette.thread": "Thread",
  "palette.newThread": "New thread",
  "palette.toggleRight": "Toggle changes panel",
  "palette.toggleLeft": "Toggle thread list",
  "palette.refreshDiff": "Refresh diff",
  "menu.fork": "Fork thread",
  "fork.done": "Thread forked",
  "rollback.button": "Roll back to this turn",
  "rollback.title": "Roll back worktree",
  "rollback.body": "Tracked files will be restored to this checkpoint. Your current state is saved as a safety checkpoint first. Untracked files are left untouched.",
  "rollback.confirm": "Roll back",
  "rollback.done": "Rolled back; safety checkpoint saved",
  "repos.manage": "Manage repositories",
  "repos.fromDsh": "DSH workspaces",
  "workspace.title": "Workspaces",
  "workspace.subtitle": "Register project folders for threads, or create a new one.",
  "workspace.browse": "Choose a folder",
  "workspace.pick": "Choose folder\u2026",
  "workspace.pickHint": "Opens the system folder picker",
  "workspace.showBrowse": "Browse in page instead",
  "workspace.hideBrowse": "Hide in-page browser",
  "workspace.browseHint": "Click a folder to enter it",
  "workspace.createHint": "New folder inside the browsed directory",
  "workspace.addSelected": "Add selected folder",
  "workspace.create": "Create a new workspace",
  "workspace.namePlaceholder": "Workspace name (new folder)",
  "workspace.gitInit": "git init",
  "workspace.createBtn": "Create",
  "workspace.created": "Workspace created",
  "workspace.removed": "Workspace removed",
  "workspace.remove": "Remove workspace",
  "workspace.createFailed": "Create failed: name invalid or folder exists",
  "picker.up": "Parent directory",
  "picker.hidden": "Hidden",
  "picker.empty": "No subdirectories",
  "picker.loading": "Loading\u2026",
  "picker.failed": "Cannot read this directory",
  "repos.nonGit": "non-git",
  "diff.notGit": "This folder is not a git repository: diff, commit and PR are unavailable. Agents still run here.",
  "repos.empty": "No threads yet",
  "repos.registered": "Registered repositories",
  "repos.none": "No repositories registered",
  "repos.addFailed": "Not a git repository or path unreadable",
  "composer.attach": "Attach image",
  "composer.removeAttach": "Remove attachment",
  "right.expand": "Expand changes panel",
  "mode.hint": "Agent-side permission mode: Manual asks for every change; Auto lets the agent decide. The approval policy on the left decides how the deck answers requests.",
  "policy.label": "Approvals",
  "policy.ask": "Ask me",
  "policy.allow": "Auto-allow",
  "policy.reject": "Auto-deny",
  "timeline.thought": "Thinking",
  "timeline.plan": "Plan",
  "install.title": "Install agents",
  "install.subtitle": "One-click install; choose plugin-local or global (npm -g).",
  "install.local": "local",
  "install.global": "global",
  "install.experimental": "experimental",
  "install.official": "Official installer",
  "install.scope": "Install to:",
  "install.localScope": "Plugin-local (no global writes)",
  "install.globalScope": "Global (npm -g, on PATH)",
  "install.ready": "ready",
  "install.missing": "missing",
  "install.install": "Install",
  "install.uninstall": "Uninstall",
  "install.busy": "Installing\u2026",
  "install.done": "Agent installed",
  "install.removed": "Agent removed",
  "config.title": "Agent settings",
  "config.subtitle": "View, edit or open config files (whitelisted; backup on save).",
  "config.exists": "exists",
  "config.missing": "missing",
  "config.edit": "Edit",
  "config.restore": "Restore backup",
  "config.showSecrets": "Show secrets",
  "config.hideSecrets": "Hide secrets",
  "config.revealToSave": "Show secrets to enable saving",
  "config.restored": "Backup restored",
  "config.invalidJson": "Invalid JSON \u2014 fix before saving",
  "config.copy": "Copy",
  "config.save": "Save",
  "config.dirty": "unsaved",
  "config.backupHint": "A .deck-bak backup is written before saving",
  "config.saved": "Config saved",
  "config.opened": "Opened in system editor",
  "config.readFailed": "Read failed",
  "config.saveFailed": "Save failed",
  "config.none": "No config files for this agent",
  "composer.meta": "Run settings",
  "term.title": "Terminal",
  "term.placeholder": "command\u2026 (Enter to run)",
  "term.run": "Run",
  "term.clear": "Clear",
  "term.kill": "Kill shell",
  "term.error": "stream error",
  "term.empty": "Shell starts on first command; cwd is the thread worktree.",
  "branch.label": "Branch",
  "branch.switch": "Switch",
  "branch.create": "New branch",
  "branch.switched": "Branch switched",
  "branch.dirtyWarn": "Uncommitted changes will carry over.",
  "diff.unified": "Unified",
  "diff.split": "Split",
  "remote.title": "Remote (SSH)",
  "remote.subtitle": "SSH connections; exec and browse remote workspaces. Keys stay local.",
  "remote.empty": "No SSH connections",
  "remote.name": "name",
  "remote.host": "host",
  "remote.user": "user",
  "remote.keyPath": "private key path",
  "remote.add": "Add",
  "remote.added": "Connection added",
  "remote.remove": "Remove",
  "remote.removed": "Connection removed",
  "remote.use": "Use",
  "remote.command": "command\u2026",
  "remote.run": "Run",
  "remote.browse": "Browse",
  "issues.title": "Issues (MCP)",
  "issues.subtitle": "Read issues from DSH-configured MCP servers (Jira/Linear\u2026) and seed a thread.",
  "issues.server": "Server",
  "issues.pick": "Pick a configured server",
  "issues.none": "No configured MCP servers in DSH",
  "issues.tool": "Read-only tool",
  "issues.query": "query\u2026",
  "issues.fetch": "Fetch",
  "issues.seed": "Seed thread from result",
  "toast.snooze": "Snooze 10m",
  "toast.dismiss": "Dismiss",
  "history.back": "Back",
  "history.forward": "Forward",
  "cred.title": "Credentials",
  "cred.subtitle": "DSH credential store; values never leave this machine.",
  "cred.ref": "Key",
  "cred.value": "Value",
  "cred.set": "Store",
  "cred.unset": "Remove",
  "cred.inspect": "Inspect",
  "cred.saved": "Credential stored",
  "cred.removed": "Credential removed",
  "mcp.title": "MCP servers",
  "mcp.subtitle": "DSH-managed MCP servers; agent-deck exposes deck tools to DSH sessions.",
  "mcp.configured": "configured",
  "mcp.runtime": "plugin-registered",
  "mcp.probe": "Probe",
  "mcp.restart": "Restart",
  "mcp.restarted": "MCP server restarted",
  "mcp.empty": "No MCP servers",
  "theme.light": "Theme: Light",
  "theme.dark": "Theme: Dark",
  "theme.system": "Theme: Follow system",
  "keys.title": "Keyboard shortcuts",
  "keys.subtitle": "Click a binding then press the new combo. Esc cancels.",
  "keys.reset": "Reset defaults",
  "keys.press": "Press keys\u2026",
  "keys.palette": "Command palette",
  "keys.newThread": "New thread",
  "keys.toggleRight": "Toggle changes panel",
  "keys.toggleLeft": "Toggle thread list",
  "keys.term": "Focus terminal",
  "keys.archiveThread": "Archive / unarchive thread",
  "keys.deleteThread": "Delete thread (confirm)",
  "dsh.title": "Handoff from DSH session",
  "dsh.subtitle": "Seed a deck thread from a real DSH conversation (read-only).",
  "dsh.search": "Search DSH sessions\u2026",
  "dsh.empty": "No matching DSH sessions",
  "dsh.pick": "Handoff",
  "dsh.menu": "Handoff from DSH session",
  "resize.left": "Resize thread list",
  "resize.right": "Resize changes panel",
  "diff.more": "more lines",
  "timeline.jump": "Jump to latest",
  "toast.copied": "Copied to clipboard",
  "timeline.turnEnd": "Turn finished",
  "timeline.handoff": "Handed off to",
  "timeline.system": "System",
  "timeline.error": "Error",
  "diff.title": "Changes",
  "diff.info": "Details",
  "diff.refresh": "Refresh diff",
  "diff.empty": "No changes against the base yet.",
  "diff.loading": "Loading diff\u2026",
  "diff.notLoaded": "Select a thread to load its changes.",
  "diff.truncated": "Diff truncated; open the worktree for the full patch.",
  "diff.untracked": "Untracked",
  "diff.files": "files changed",
  "git.commit": "Commit all",
  "git.commitPlaceholder": "Commit message",
  "git.push": "Push branch",
  "git.pr": "Open PR",
  "git.prTitle": "Pull request title",
  "git.prBody": "Pull request description",
  "git.prBase": "Base branch (optional)",
  "git.prDraft": "Draft",
  "git.prCreate": "Create PR",
  "git.committed": "Committed",
  "git.nothing": "Nothing to commit",
  "git.pushed": "Branch pushed",
  "git.prOpened": "PR opened",
  "git.prExists": "Existing PR",
  "info.agent": "Agent",
  "info.repo": "Repository",
  "info.branch": "Branch",
  "info.worktree": "Worktree",
  "info.base": "Base",
  "info.session": "Agent session",
  "info.created": "Created",
  "info.turns": "Turns",
  "info.stopReason": "Last stop reason",
  "info.lastError": "Last error",
  "info.none": "\u2014",
  "thread.archive": "Archive",
  "thread.unarchive": "Unarchive",
  "thread.remove": "Delete thread",
  "thread.removeWorktree": "Also remove the worktree and branch",
  "thread.archiveInstead": "Archive instead",
  "delete.runningWarning": "This thread is running. Deleting will interrupt it.",
  "delete.dirtyWarning": "Worktree has {n} uncommitted files. They will be lost if deleted.",
  "thread.handoff": "Hand off to another agent",
  "thread.handoffNote": "Handoff note (optional)",
  "thread.handoffStart": "Hand off",
  "thread.openPr": "Open PR",
  "dialog.title": "New thread",
  "dialog.repo": "Repository",
  "dialog.repoPick": "Pick a registered repository or add a path",
  "dialog.agent": "Agent",
  "dialog.task": "Task",
  "dialog.taskPlaceholder": "A complete, standalone instruction for the agent\u2026",
  "dialog.titleLabel": "Title (optional)",
  "dialog.worktree": "Isolate in a new worktree",
  "dialog.base": "Base revision",
  "dialog.baseDefault": "HEAD (default)",
  "dialog.policy": "Approval policy",
  "dialog.create": "Start thread",
  "dialog.cancel": "Cancel",
  "dialog.unavailable": "not detected",
  "dialog.taskRequired": "Enter a task first.",
  "dialog.repoRequired": "Choose a repository first.",
  "toast.failed": "Operation failed",
  "toast.approvalWaiting": "Approval waiting",
  "toast.archiveRunning": "Stop the running turn before archiving",
  "toast.forkRunning": "Stop the running turn before forking",
  "toast.view": "View",
  "toast.undo": "Undo",
  "toast.threadCreated": "Thread started",
  "toast.archived": "Thread archived",
  "toast.unarchived": "Thread unarchived",
  "toast.removed": "Thread deleted",
  "toast.handoffStarted": "Handoff started",
  "common.close": "Close",
  "common.copy": "Copy",
  "common.copied": "Copied",
  "common.loading": "Loading\u2026",
  "time.now": "just now",
  "time.minutes": "min ago",
  "time.hours": "h ago",
  "time.days": "d ago",
  "code.copy": "Copy",
  "code.label": "code",
  "code.wrap": "Wrap lines",
  "code.unwrap": "Scroll lines",
  "code.collapse": "Collapse",
  "code.expand": "Expand",
  "composer.hint": "Enter to send",
  "composer.hintFull": "Enter to send \xB7 Shift+Enter for newline",
  "header.running": "running",
  "header.pendingApprovals": "pending approval",
  "menu.label": "Thread actions"
};
var zh = {
  panel: "Agent Deck",
  "header.subtitle": "\u672C\u673A coding agent \u7EDF\u4E00\u63A7\u5236\u53F0",
  "header.newThread": "\u65B0\u5EFA\u7EBF\u7A0B",
  "header.refreshAgents": "\u91CD\u65B0\u68C0\u6D4B agent",
  "connection.live": "\u5B9E\u65F6",
  "connection.reconnecting": "\u91CD\u8FDE\u4E2D\u2026",
  "connection.offline": "\u79BB\u7EBF",
  "empty.title": "\u5728\u4E00\u4E2A\u63A7\u5236\u53F0\u91CC\u9A71\u52A8\u6240\u6709 coding agent",
  "empty.step1": "1. \u9009\u4ED3\u5E93\u4E0E agent",
  "empty.step2": "2. \u63D0\u95EE \u2192 \u5BA1\u9605 diff",
  "empty.step3": "3. \u63D0\u4EA4 / \u63A8\u9001 / \u5F00 PR",
  "empty.body": "\u65B0\u5EFA\u7EBF\u7A0B\u5373\u53EF\u8BA9 Claude Code\u3001Codex\u3001Kimi \u6216\u4EFB\u610F ACP agent \u5728\u4ED3\u5E93\u4E0A\u5DE5\u4F5C\u3002\u6BCF\u4E2A\u7EBF\u7A0B\u53EF\u8FD0\u884C\u5728\u72EC\u7ACB git worktree \u4E2D\uFF1B\u5728\u8FD9\u91CC\u5BA1\u9605 diff\u3001\u5904\u7406\u5BA1\u6279\u3001\u4E00\u952E\u63D0\u4EA4\u4E0E\u5F00 PR\u3002",
  "empty.noAgents": "\u672A\u68C0\u6D4B\u5230 coding agent\u3002\u8BF7\u5148\u5B89\u88C5\u5E76\u767B\u5F55\u81F3\u5C11\u4E00\u4E2A CLI\uFF08claude\u3001codex \u6216 kimi\uFF09\uFF0C\u7136\u540E\u91CD\u65B0\u68C0\u6D4B\u3002",
  "threads.title": "\u7EBF\u7A0B",
  "threads.archived": "\u5DF2\u5F52\u6863",
  "threads.empty": "\u8FD8\u6CA1\u6709\u7EBF\u7A0B\u3002",
  "threads.archivedGroup": "\u5DF2\u5F52\u6863",
  "threads.filter": "\u7B5B\u9009\u7EBF\u7A0B\u2026",
  "threads.noMatch": "\u6CA1\u6709\u5339\u914D\u7B5B\u9009\u7684\u7EBF\u7A0B\u3002",
  "error.endpointHint": "agent \u81EA\u5DF1\u7684\u6A21\u578B\u7AEF\u70B9\u8FDE\u63A5\u5931\u8D25\u3002\u8BF7\u68C0\u67E5\u8BE5 CLI \u7684\u6A21\u578B\u914D\u7F6E\u4E0E\u7F51\u7EDC\uFF1Bdeck \u53EA\u8D1F\u8D23\u9A71\u52A8 agent\u3002",
  "threads.turns": "\u56DE\u5408",
  "repos.add": "\u6DFB\u52A0\u4ED3\u5E93",
  "repos.placeholder": "git \u4ED3\u5E93\u7684\u7EDD\u5BF9\u8DEF\u5F84",
  "repos.added": "\u4ED3\u5E93\u5DF2\u6DFB\u52A0",
  "status.idle": "\u5C31\u7EEA",
  "status.starting": "\u542F\u52A8\u4E2D\u2026",
  "status.running": "\u8FD0\u884C\u4E2D",
  "status.error": "\u9519\u8BEF",
  "status.exited": "\u5DF2\u9000\u51FA",
  "status.archived": "\u5DF2\u5F52\u6863",
  "composer.placeholder": "\u7EE7\u7EED\u5411 agent \u8FFD\u95EE\u2026",
  "composer.send": "\u53D1\u9001",
  "composer.cancel": "\u505C\u6B62",
  "composer.busy": "Agent \u5DE5\u4F5C\u4E2D\u2026",
  "composer.archived": "\u7EBF\u7A0B\u5DF2\u5F52\u6863\uFF0C\u53D6\u6D88\u5F52\u6863\u540E\u624D\u80FD\u7EE7\u7EED\u3002",
  "approval.title": "\u9700\u8981\u6388\u6743",
  "approval.pending": "\u7B49\u5F85\u4F60\u7684\u51B3\u5B9A",
  "approval.truncated": "\n\u2026\uFF08\u5DF2\u622A\u65AD\uFF09",
  "approval.decided": "\u5DF2\u51B3\u5B9A",
  "approval.cancelled": "\u5DF2\u53D6\u6D88",
  "approval.auto": "\u7B56\u7565\u81EA\u52A8\u6279\u51C6",
  "approval.autoRejected": "\u7B56\u7565\u81EA\u52A8\u62D2\u7EDD",
  "mode.label": "\u6A21\u5F0F",
  "mode.default": "\u8DDF\u968F agent \u9ED8\u8BA4",
  "info.mode": "\u6A21\u5F0F",
  "info.model": "\u6A21\u578B",
  "model.label": "\u6A21\u578B",
  "diff.rangeWhole": "\u6574\u4E2A\u7EBF\u7A0B",
  "diff.rangeTurn": "\u56DE\u5408",
  "sort.label": "\u6392\u5E8F",
  "sort.recent": "\u6700\u8FD1",
  "sort.name": "\u540D\u79F0",
  "sort.turns": "\u56DE\u5408\u6570",
  "left.toggle": "\u7EBF\u7A0B\u5217\u8868",
  "right.collapse": "\u6536\u8D77\u9762\u677F",
  "palette.title": "\u547D\u4EE4\u9762\u677F",
  "palette.placeholder": "\u8F93\u5165\u547D\u4EE4\u6216\u7EBF\u7A0B\u540D\u2026",
  "palette.empty": "\u65E0\u5339\u914D",
  "palette.action": "\u64CD\u4F5C",
  "palette.thread": "\u7EBF\u7A0B",
  "palette.newThread": "\u65B0\u5EFA\u7EBF\u7A0B",
  "palette.toggleRight": "\u5207\u6362\u53D8\u66F4\u9762\u677F",
  "palette.toggleLeft": "\u5207\u6362\u7EBF\u7A0B\u5217\u8868",
  "palette.refreshDiff": "\u5237\u65B0 diff",
  "menu.fork": "\u5206\u53C9\u7EBF\u7A0B",
  "fork.done": "\u5DF2\u5206\u53C9\u7EBF\u7A0B",
  "rollback.button": "\u56DE\u6EDA\u5230\u6B64\u56DE\u5408",
  "rollback.title": "\u56DE\u6EDA worktree",
  "rollback.body": "\u5DF2\u8DDF\u8E2A\u6587\u4EF6\u5C06\u6062\u590D\u5230\u6B64 checkpoint\u3002\u5F53\u524D\u72B6\u6001\u4F1A\u5148\u5B58\u4E3A\u5B89\u5168 checkpoint\uFF1B\u672A\u8DDF\u8E2A\u6587\u4EF6\u4E0D\u53D7\u5F71\u54CD\u3002",
  "rollback.confirm": "\u56DE\u6EDA",
  "rollback.done": "\u5DF2\u56DE\u6EDA\uFF0C\u5B89\u5168 checkpoint \u5DF2\u4FDD\u5B58",
  "repos.manage": "\u7BA1\u7406\u4ED3\u5E93",
  "repos.fromDsh": "DSH \u5DE5\u4F5C\u533A",
  "workspace.title": "\u5DE5\u4F5C\u533A",
  "workspace.subtitle": "\u4E3A\u7EBF\u7A0B\u6CE8\u518C\u9879\u76EE\u76EE\u5F55\uFF0C\u6216\u65B0\u5EFA\u4E00\u4E2A\u72EC\u7ACB\u5DE5\u4F5C\u533A\u3002",
  "workspace.browse": "\u9009\u62E9\u76EE\u5F55",
  "workspace.pick": "\u9009\u62E9\u6587\u4EF6\u5939\u2026",
  "workspace.pickHint": "\u8C03\u7528\u7CFB\u7EDF\u539F\u751F\u6587\u4EF6\u5939\u9009\u62E9\u5668",
  "workspace.showBrowse": "\u6539\u7528\u9875\u5185\u6D4F\u89C8",
  "workspace.hideBrowse": "\u6536\u8D77\u9875\u5185\u6D4F\u89C8",
  "workspace.browseHint": "\u70B9\u51FB\u6587\u4EF6\u5939\u8FDB\u5165",
  "workspace.createHint": "\u5728\u5F53\u524D\u6D4F\u89C8\u76EE\u5F55\u4E0B\u65B0\u5EFA\u6587\u4EF6\u5939",
  "workspace.addSelected": "\u6DFB\u52A0\u6240\u9009\u76EE\u5F55",
  "workspace.create": "\u65B0\u5EFA\u72EC\u7ACB\u5DE5\u4F5C\u533A",
  "workspace.namePlaceholder": "\u5DE5\u4F5C\u533A\u540D\u79F0\uFF08\u65B0\u5EFA\u6587\u4EF6\u5939\uFF09",
  "workspace.gitInit": "git init",
  "workspace.createBtn": "\u521B\u5EFA",
  "workspace.created": "\u5DE5\u4F5C\u533A\u5DF2\u521B\u5EFA",
  "workspace.removed": "\u5DE5\u4F5C\u533A\u5DF2\u79FB\u9664",
  "workspace.remove": "\u79FB\u9664\u5DE5\u4F5C\u533A",
  "workspace.createFailed": "\u521B\u5EFA\u5931\u8D25\uFF1A\u540D\u79F0\u975E\u6CD5\u6216\u76EE\u5F55\u5DF2\u5B58\u5728",
  "picker.up": "\u4E0A\u7EA7\u76EE\u5F55",
  "picker.hidden": "\u9690\u85CF\u9879",
  "picker.empty": "\u65E0\u5B50\u76EE\u5F55",
  "picker.loading": "\u52A0\u8F7D\u4E2D\u2026",
  "picker.failed": "\u65E0\u6CD5\u8BFB\u53D6\u8BE5\u76EE\u5F55",
  "repos.nonGit": "\u975E git",
  "diff.notGit": "\u8BE5\u76EE\u5F55\u4E0D\u662F git \u4ED3\u5E93\uFF1Adiff/\u63D0\u4EA4/PR \u4E0D\u53EF\u7528\uFF0Cagent \u4ECD\u53EF\u5728\u5176\u4E2D\u8FD0\u884C\u3002",
  "repos.empty": "\u5C1A\u65E0\u7EBF\u7A0B",
  "repos.registered": "\u5DF2\u6CE8\u518C\u4ED3\u5E93",
  "repos.none": "\u6682\u65E0\u6CE8\u518C\u4ED3\u5E93",
  "repos.addFailed": "\u4E0D\u662F git \u4ED3\u5E93\u6216\u8DEF\u5F84\u4E0D\u53EF\u8BFB",
  "composer.attach": "\u9644\u52A0\u56FE\u7247",
  "composer.removeAttach": "\u79FB\u9664\u9644\u4EF6",
  "right.expand": "\u5C55\u5F00\u53D8\u66F4\u9762\u677F",
  "mode.hint": "agent \u4FA7\u7684\u6743\u9650\u6A21\u5F0F\uFF1AManual \u6BCF\u6B21\u6539\u52A8\u90FD\u8BE2\u95EE\uFF1BAuto \u7531 agent \u81EA\u884C\u51B3\u5B9A\u3002\u5DE6\u4FA7\u5BA1\u6279\u7B56\u7565\u51B3\u5B9A deck \u5982\u4F55\u7B54\u590D\u8FD9\u4E9B\u8BF7\u6C42\u3002",
  "policy.label": "\u5BA1\u6279\u7B56\u7565",
  "policy.ask": "\u6BCF\u6B21\u8BE2\u95EE",
  "policy.allow": "\u81EA\u52A8\u5141\u8BB8",
  "policy.reject": "\u81EA\u52A8\u62D2\u7EDD",
  "timeline.thought": "\u601D\u8003\u8FC7\u7A0B",
  "timeline.plan": "\u8BA1\u5212",
  "install.title": "\u5B89\u88C5 agent",
  "install.subtitle": "\u4E00\u952E\u5B89\u88C5\uFF1B\u53EF\u9009\u63D2\u4EF6\u672C\u5730\u6216\u5168\u5C40\uFF08npm -g\uFF09\u3002",
  "install.local": "\u672C\u5730",
  "install.global": "\u5168\u5C40",
  "install.experimental": "\u5B9E\u9A8C",
  "install.official": "\u5B98\u65B9\u5B89\u88C5\u5668",
  "install.scope": "\u5B89\u88C5\u5230\uFF1A",
  "install.localScope": "\u63D2\u4EF6\u672C\u5730\uFF08\u4E0D\u5199\u5168\u5C40\uFF09",
  "install.globalScope": "\u5168\u5C40\uFF08npm -g\uFF0C\u8FDB PATH\uFF09",
  "install.ready": "\u53EF\u7528",
  "install.missing": "\u672A\u5B89\u88C5",
  "install.install": "\u5B89\u88C5",
  "install.uninstall": "\u5378\u8F7D",
  "install.busy": "\u5B89\u88C5\u4E2D\u2026",
  "install.done": "agent \u5DF2\u5B89\u88C5",
  "install.removed": "agent \u5DF2\u79FB\u9664",
  "config.title": "Agent \u914D\u7F6E",
  "config.subtitle": "\u67E5\u770B/\u7F16\u8F91/\u6253\u5F00\u914D\u7F6E\u6587\u4EF6\uFF08\u767D\u540D\u5355\u5B88\u536B\uFF0C\u4FDD\u5B58\u81EA\u52A8\u5907\u4EFD\uFF09\u3002",
  "config.exists": "\u5B58\u5728",
  "config.missing": "\u7F3A\u5931",
  "config.edit": "\u7F16\u8F91",
  "config.restore": "\u8FD8\u539F\u5907\u4EFD",
  "config.showSecrets": "\u663E\u793A\u654F\u611F\u503C",
  "config.hideSecrets": "\u9690\u85CF\u654F\u611F\u503C",
  "config.revealToSave": "\u663E\u793A\u654F\u611F\u503C\u540E\u624D\u80FD\u4FDD\u5B58",
  "config.restored": "\u5DF2\u8FD8\u539F\u5907\u4EFD",
  "config.invalidJson": "JSON \u4E0D\u5408\u6CD5\u2014\u2014\u4FEE\u6B63\u540E\u518D\u4FDD\u5B58",
  "config.copy": "\u590D\u5236",
  "config.save": "\u4FDD\u5B58",
  "config.dirty": "\u672A\u4FDD\u5B58",
  "config.backupHint": "\u4FDD\u5B58\u524D\u81EA\u52A8\u5199\u5165 .deck-bak \u5907\u4EFD",
  "config.saved": "\u914D\u7F6E\u5DF2\u4FDD\u5B58",
  "config.opened": "\u5DF2\u5728\u7CFB\u7EDF\u7F16\u8F91\u5668\u6253\u5F00",
  "config.readFailed": "\u8BFB\u53D6\u5931\u8D25",
  "config.saveFailed": "\u4FDD\u5B58\u5931\u8D25",
  "config.none": "\u8BE5 agent \u65E0\u914D\u7F6E\u6587\u4EF6",
  "composer.meta": "\u8FD0\u884C\u8BBE\u7F6E",
  "term.title": "\u7EC8\u7AEF",
  "term.placeholder": "\u547D\u4EE4\u2026\uFF08Enter \u8FD0\u884C\uFF09",
  "term.run": "\u8FD0\u884C",
  "term.clear": "\u6E05\u5C4F",
  "term.kill": "\u7ED3\u675F shell",
  "term.error": "\u6D41\u51FA\u9519",
  "term.empty": "\u9996\u6761\u547D\u4EE4\u542F\u52A8 shell\uFF1Bcwd \u4E3A\u7EBF\u7A0B worktree\u3002",
  "branch.label": "\u5206\u652F",
  "branch.switch": "\u5207\u6362",
  "branch.create": "\u65B0\u5EFA\u5206\u652F",
  "branch.switched": "\u5206\u652F\u5DF2\u5207\u6362",
  "branch.dirtyWarn": "\u672A\u63D0\u4EA4\u53D8\u66F4\u4F1A\u968F\u5207\u6362\u643A\u5E26\u3002",
  "diff.unified": "\u7EDF\u4E00",
  "diff.split": "\u5E76\u6392",
  "remote.title": "\u8FDC\u7A0B\uFF08SSH\uFF09",
  "remote.subtitle": "SSH \u8FDE\u63A5\uFF1B\u6267\u884C\u4E0E\u6D4F\u89C8\u8FDC\u7A0B\u5DE5\u4F5C\u533A\u3002\u5BC6\u94A5\u7559\u5728\u672C\u673A\u3002",
  "remote.empty": "\u65E0 SSH \u8FDE\u63A5",
  "remote.name": "\u540D\u79F0",
  "remote.host": "\u4E3B\u673A",
  "remote.user": "\u7528\u6237",
  "remote.keyPath": "\u79C1\u94A5\u8DEF\u5F84",
  "remote.add": "\u6DFB\u52A0",
  "remote.added": "\u8FDE\u63A5\u5DF2\u6DFB\u52A0",
  "remote.remove": "\u5220\u9664",
  "remote.removed": "\u8FDE\u63A5\u5DF2\u5220\u9664",
  "remote.use": "\u4F7F\u7528",
  "remote.command": "\u547D\u4EE4\u2026",
  "remote.run": "\u6267\u884C",
  "remote.browse": "\u6D4F\u89C8",
  "issues.title": "Issue\uFF08MCP\uFF09",
  "issues.subtitle": "\u4ECE DSH \u5DF2\u914D\u7F6E\u7684 MCP \u670D\u52A1\u5668\uFF08Jira/Linear\u2026\uFF09\u8BFB issue \u5E76\u64AD\u79CD\u7EBF\u7A0B\u3002",
  "issues.server": "\u670D\u52A1\u5668",
  "issues.pick": "\u9009\u62E9\u5DF2\u914D\u7F6E\u670D\u52A1\u5668",
  "issues.none": "DSH \u65E0\u5DF2\u914D\u7F6E MCP \u670D\u52A1\u5668",
  "issues.tool": "\u53EA\u8BFB\u5DE5\u5177",
  "issues.query": "\u67E5\u8BE2\u2026",
  "issues.fetch": "\u8BFB\u53D6",
  "issues.seed": "\u7528\u7ED3\u679C\u64AD\u79CD\u7EBF\u7A0B",
  "toast.snooze": "\u9759\u97F3 10 \u5206\u949F",
  "toast.dismiss": "\u5173\u95ED",
  "history.back": "\u540E\u9000",
  "history.forward": "\u524D\u8FDB",
  "cred.title": "\u51ED\u636E",
  "cred.subtitle": "DSH \u51ED\u636E\u5E93\uFF1B\u503C\u4E0D\u51FA\u672C\u673A\u3002",
  "cred.ref": "\u952E",
  "cred.value": "\u503C",
  "cred.set": "\u5B58\u50A8",
  "cred.unset": "\u5220\u9664",
  "cred.inspect": "\u68C0\u67E5",
  "cred.saved": "\u51ED\u636E\u5DF2\u5B58\u50A8",
  "cred.removed": "\u51ED\u636E\u5DF2\u5220\u9664",
  "mcp.title": "MCP \u670D\u52A1\u5668",
  "mcp.subtitle": "DSH \u7BA1\u7406\u7684 MCP \u670D\u52A1\u5668\uFF1Bagent-deck \u5411 DSH \u4F1A\u8BDD\u66B4\u9732 deck \u5DE5\u5177\u3002",
  "mcp.configured": "\u5DF2\u914D\u7F6E",
  "mcp.runtime": "\u63D2\u4EF6\u6CE8\u518C",
  "mcp.probe": "\u63A2\u6D4B",
  "mcp.restart": "\u91CD\u542F",
  "mcp.restarted": "MCP \u670D\u52A1\u5668\u5DF2\u91CD\u542F",
  "mcp.empty": "\u65E0 MCP \u670D\u52A1\u5668",
  "theme.light": "\u4E3B\u9898\uFF1A\u6D45\u8272",
  "theme.dark": "\u4E3B\u9898\uFF1A\u6DF1\u8272",
  "theme.system": "\u4E3B\u9898\uFF1A\u8DDF\u968F\u7CFB\u7EDF",
  "keys.title": "\u5FEB\u6377\u952E",
  "keys.subtitle": "\u70B9\u51FB\u7ED1\u5B9A\u540E\u6309\u4E0B\u65B0\u7EC4\u5408\u952E\uFF1BEsc \u53D6\u6D88\u3002",
  "keys.reset": "\u6062\u590D\u9ED8\u8BA4",
  "keys.press": "\u6309\u4E0B\u7EC4\u5408\u952E\u2026",
  "keys.palette": "\u547D\u4EE4\u9762\u677F",
  "keys.newThread": "\u65B0\u5EFA\u7EBF\u7A0B",
  "keys.toggleRight": "\u5207\u6362\u53D8\u66F4\u9762\u677F",
  "keys.toggleLeft": "\u5207\u6362\u7EBF\u7A0B\u5217\u8868",
  "keys.term": "\u805A\u7126\u7EC8\u7AEF",
  "keys.archiveThread": "\u5F52\u6863 / \u53D6\u6D88\u5F52\u6863\u7EBF\u7A0B",
  "keys.deleteThread": "\u5220\u9664\u7EBF\u7A0B\uFF08\u786E\u8BA4\uFF09",
  "dsh.title": "\u4ECE DSH \u4F1A\u8BDD\u4EA4\u63A5",
  "dsh.subtitle": "\u7528\u771F\u5B9E DSH \u5BF9\u8BDD\u4E0A\u4E0B\u6587\u64AD\u79CD deck \u7EBF\u7A0B\uFF08\u53EA\u8BFB\uFF09\u3002",
  "dsh.search": "\u641C\u7D22 DSH \u4F1A\u8BDD\u2026",
  "dsh.empty": "\u65E0\u5339\u914D DSH \u4F1A\u8BDD",
  "dsh.pick": "\u4EA4\u63A5",
  "dsh.menu": "\u4ECE DSH \u4F1A\u8BDD\u4EA4\u63A5",
  "resize.left": "\u8C03\u6574\u7EBF\u7A0B\u5217\u8868\u5BBD\u5EA6",
  "resize.right": "\u8C03\u6574\u53D8\u66F4\u9762\u677F\u5BBD\u5EA6",
  "diff.more": "\u66F4\u591A\u884C",
  "timeline.jump": "\u8DF3\u5230\u6700\u65B0",
  "toast.copied": "\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F",
  "timeline.turnEnd": "\u56DE\u5408\u7ED3\u675F",
  "timeline.handoff": "\u4EA4\u63A5\u7ED9",
  "timeline.system": "\u7CFB\u7EDF",
  "timeline.error": "\u9519\u8BEF",
  "diff.title": "\u53D8\u66F4",
  "diff.info": "\u8BE6\u60C5",
  "diff.refresh": "\u5237\u65B0 diff",
  "diff.empty": "\u76F8\u5BF9\u57FA\u7EBF\u6682\u65E0\u53D8\u66F4\u3002",
  "diff.loading": "\u52A0\u8F7D diff\u2026",
  "diff.notLoaded": "\u9009\u4E2D\u7EBF\u7A0B\u540E\u81EA\u52A8\u52A0\u8F7D\u53D8\u66F4\u3002",
  "diff.truncated": "Diff \u5DF2\u622A\u65AD\uFF0C\u5B8C\u6574\u8865\u4E01\u8BF7\u6253\u5F00 worktree \u67E5\u770B\u3002",
  "diff.untracked": "\u672A\u8DDF\u8E2A",
  "diff.files": "\u4E2A\u6587\u4EF6\u53D8\u66F4",
  "git.commit": "\u5168\u90E8\u63D0\u4EA4",
  "git.commitPlaceholder": "\u63D0\u4EA4\u4FE1\u606F",
  "git.push": "\u63A8\u9001\u5206\u652F",
  "git.pr": "\u5F00 PR",
  "git.prTitle": "PR \u6807\u9898",
  "git.prBody": "PR \u63CF\u8FF0",
  "git.prBase": "\u76EE\u6807\u5206\u652F\uFF08\u53EF\u9009\uFF09",
  "git.prDraft": "\u8349\u7A3F",
  "git.prCreate": "\u521B\u5EFA PR",
  "git.committed": "\u5DF2\u63D0\u4EA4",
  "git.nothing": "\u6CA1\u6709\u53EF\u63D0\u4EA4\u7684\u53D8\u66F4",
  "git.pushed": "\u5206\u652F\u5DF2\u63A8\u9001",
  "git.prOpened": "PR \u5DF2\u521B\u5EFA",
  "git.prExists": "\u5DF2\u6709 PR",
  "info.agent": "Agent",
  "info.repo": "\u4ED3\u5E93",
  "info.branch": "\u5206\u652F",
  "info.worktree": "Worktree",
  "info.base": "\u57FA\u7EBF",
  "info.session": "Agent \u4F1A\u8BDD",
  "info.created": "\u521B\u5EFA\u65F6\u95F4",
  "info.turns": "\u56DE\u5408\u6570",
  "info.stopReason": "\u6700\u8FD1\u505C\u6B62\u539F\u56E0",
  "info.lastError": "\u6700\u8FD1\u9519\u8BEF",
  "info.none": "\u2014",
  "thread.archive": "\u5F52\u6863",
  "thread.unarchive": "\u53D6\u6D88\u5F52\u6863",
  "thread.remove": "\u5220\u9664\u7EBF\u7A0B",
  "thread.removeWorktree": "\u540C\u65F6\u5220\u9664 worktree \u4E0E\u5206\u652F\uFF08\u4E0D\u53EF\u6062\u590D\uFF09",
  "thread.archiveInstead": "\u6539\u4E3A\u5F52\u6863\uFF08\u53EF\u6062\u590D\uFF09",
  "delete.runningWarning": "\u7EBF\u7A0B\u6B63\u5728\u8FD0\u884C\uFF0C\u5220\u9664\u4F1A\u4E2D\u65AD\u5F53\u524D\u56DE\u5408\u3002",
  "delete.dirtyWarning": "worktree \u6709 {n} \u4E2A\u672A\u63D0\u4EA4\u6587\u4EF6\uFF0C\u5220\u9664\u540E\u5C06\u4E22\u5931\u3002",
  "thread.handoff": "\u4EA4\u63A5\u7ED9\u5176\u4ED6 agent",
  "thread.handoffNote": "\u4EA4\u63A5\u5907\u6CE8\uFF08\u53EF\u9009\uFF09",
  "thread.handoffStart": "\u5F00\u59CB\u4EA4\u63A5",
  "thread.openPr": "\u6253\u5F00 PR",
  "dialog.title": "\u65B0\u5EFA\u7EBF\u7A0B",
  "dialog.repo": "\u4ED3\u5E93",
  "dialog.repoPick": "\u9009\u62E9\u5DF2\u6CE8\u518C\u4ED3\u5E93\uFF0C\u6216\u6DFB\u52A0\u65B0\u8DEF\u5F84",
  "dialog.agent": "Agent",
  "dialog.task": "\u4EFB\u52A1",
  "dialog.taskPlaceholder": "\u7ED9 agent \u7684\u5B8C\u6574\u72EC\u7ACB\u6307\u4EE4\u2026",
  "dialog.titleLabel": "\u6807\u9898\uFF08\u53EF\u9009\uFF09",
  "dialog.worktree": "\u5728\u65B0 worktree \u4E2D\u9694\u79BB\u8FD0\u884C",
  "dialog.base": "\u57FA\u7EBF\u7248\u672C",
  "dialog.baseDefault": "HEAD\uFF08\u9ED8\u8BA4\uFF09",
  "dialog.policy": "\u5BA1\u6279\u7B56\u7565",
  "dialog.create": "\u542F\u52A8\u7EBF\u7A0B",
  "dialog.cancel": "\u53D6\u6D88",
  "dialog.unavailable": "\u672A\u68C0\u6D4B\u5230",
  "dialog.taskRequired": "\u8BF7\u5148\u586B\u5199\u4EFB\u52A1\u3002",
  "dialog.repoRequired": "\u8BF7\u5148\u9009\u62E9\u4ED3\u5E93\u3002",
  "toast.failed": "\u64CD\u4F5C\u5931\u8D25",
  "toast.approvalWaiting": "\u6709\u5BA1\u6279\u7B49\u5F85",
  "toast.archiveRunning": "\u8BF7\u5148\u505C\u6B62\u5F53\u524D\u56DE\u5408\u518D\u5F52\u6863",
  "toast.forkRunning": "\u8BF7\u5148\u505C\u6B62\u5F53\u524D\u56DE\u5408\u518D\u5206\u53C9",
  "toast.view": "\u67E5\u770B",
  "toast.undo": "\u64A4\u9500",
  "toast.threadCreated": "\u7EBF\u7A0B\u5DF2\u542F\u52A8",
  "toast.archived": "\u7EBF\u7A0B\u5DF2\u5F52\u6863",
  "toast.unarchived": "\u7EBF\u7A0B\u5DF2\u53D6\u6D88\u5F52\u6863",
  "toast.removed": "\u7EBF\u7A0B\u5DF2\u5220\u9664",
  "toast.handoffStarted": "\u4EA4\u63A5\u5DF2\u542F\u52A8",
  "common.close": "\u5173\u95ED",
  "common.copy": "\u590D\u5236",
  "common.copied": "\u5DF2\u590D\u5236",
  "common.loading": "\u52A0\u8F7D\u4E2D\u2026",
  "time.now": "\u521A\u521A",
  "time.minutes": "\u5206\u949F\u524D",
  "time.hours": "\u5C0F\u65F6\u524D",
  "time.days": "\u5929\u524D",
  "code.copy": "\u590D\u5236",
  "code.label": "\u4EE3\u7801",
  "code.wrap": "\u81EA\u52A8\u6362\u884C",
  "code.unwrap": "\u6A2A\u5411\u6EDA\u52A8",
  "code.collapse": "\u6536\u8D77",
  "code.expand": "\u5C55\u5F00",
  "composer.hint": "Enter \u53D1\u9001",
  "composer.hintFull": "Enter \u53D1\u9001 \xB7 Shift+Enter \u6362\u884C",
  "header.running": "\u8FD0\u884C\u4E2D",
  "header.pendingApprovals": "\u5F85\u5BA1\u6279",
  "menu.label": "\u7EBF\u7A0B\u64CD\u4F5C"
};

// src/client/styles.js
var CSS = `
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
`;
var injected = null;
function injectStyles() {
  if (injected === null) {
    const style = document.createElement("style");
    style.setAttribute("data-agent-deck", "");
    style.textContent = CSS;
    document.head.appendChild(style);
    injected = style;
  }
  return () => {
    if (injected !== null) {
      injected.remove();
      injected = null;
    }
  };
}

// src/client/deck-input-source.js
var MAX_CANDIDATES = 50;
function createDeckFileSource({ api: api2, getSelectedThreadId, getThread }) {
  return {
    trigger: "@",
    name: "deck",
    order: 100,
    showGroupTitle: true,
    async candidates(_session, req = {}) {
      const threadId = getSelectedThreadId();
      if (threadId === null || threadId === void 0) return [];
      try {
        const result = await api2.files(threadId, req.query ?? "");
        if (req.signal?.aborted === true || result?.ok !== true) return [];
        const files = Array.isArray(result.body?.files) ? result.body.files : [];
        const thread = getThread(threadId);
        const cwd = typeof thread?.cwd === "string" ? thread.cwd : "";
        return files.map((file) => typeof file === "string" ? file : file?.path).filter((path) => typeof path === "string" && path !== "").slice(0, MAX_CANDIDATES).map((path) => {
          const absolute = path.startsWith("/") || cwd === "" ? path : cwd.replace(/\/$/, "") + "/" + path;
          return { name: path, label: path, value: absolute, icon: "file" };
        });
      } catch {
        return [];
      }
    },
    onPick({ candidate } = {}) {
      const value = typeof candidate?.value === "string" && candidate.value !== "" ? candidate.value : candidate?.name;
      if (typeof value !== "string" || value === "") return void 0;
      return { text: value + " " };
    }
  };
}

// src/client/DeckPage.jsx
var import_react3 = require("react");
var import_dsh_client_ui_primitives2 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/components.jsx
var import_react2 = require("react");
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/timeline.js
function foldTimeline(events) {
  const items = [];
  const tools = /* @__PURE__ */ new Map();
  const approvals = /* @__PURE__ */ new Map();
  const plans = /* @__PURE__ */ new Map();
  let agent = null;
  let thought = null;
  const flushAgent = () => {
    if (agent !== null) {
      items.push(agent);
      agent = null;
    }
  };
  const flushThought = () => {
    if (thought !== null) {
      items.push(thought);
      thought = null;
    }
  };
  const flush = () => {
    flushThought();
    flushAgent();
  };
  for (const event of events) {
    switch (event.type) {
      case "user_prompt":
        flush();
        items.push({ kind: "user", key: "u" + event.seq, text: event.text, turn: event.turn });
        break;
      case "agent_chunk": {
        flushThought();
        if (agent !== null && (agent.turn !== event.turn || agent.messageId !== (event.messageId ?? null))) flushAgent();
        if (agent === null) agent = { kind: "agent", key: "a" + event.seq, turn: event.turn, messageId: event.messageId ?? null, text: "" };
        agent.text += event.text;
        break;
      }
      case "thought_chunk": {
        flushAgent();
        if (thought !== null && thought.turn !== event.turn) flushThought();
        if (thought === null) thought = { kind: "thought", key: "th" + event.seq, turn: event.turn, text: "" };
        thought.text += event.text;
        break;
      }
      case "tool_call": {
        flush();
        const item = {
          kind: "tool",
          key: "tc" + event.seq,
          toolCallId: event.toolCallId,
          title: event.title,
          toolKind: event.kind,
          status: event.status,
          locations: event.locations ?? [],
          content: event.content ?? [],
          rawInput: event.rawInput ?? null,
          rawOutput: null,
          turn: event.turn
        };
        tools.set(event.toolCallId, item);
        items.push(item);
        break;
      }
      case "tool_update": {
        const item = tools.get(event.toolCallId);
        if (item === void 0) break;
        if (event.status !== null && event.status !== void 0) item.status = event.status;
        if (event.title !== null && event.title !== void 0) item.title = event.title;
        if (event.kind !== null && event.kind !== void 0) item.toolKind = event.kind;
        if (event.locations !== null && event.locations !== void 0) item.locations = event.locations;
        if (Array.isArray(event.content) && event.content.length > 0) item.content = item.content.concat(event.content);
        if (event.rawOutput !== null && event.rawOutput !== void 0) item.rawOutput = event.rawOutput;
        break;
      }
      case "plan": {
        flush();
        const existing = plans.get(event.turn);
        if (existing !== void 0) {
          existing.entries = event.entries;
        } else {
          const item = { kind: "plan", key: "pl" + event.seq, turn: event.turn, entries: event.entries };
          plans.set(event.turn, item);
          items.push(item);
        }
        break;
      }
      case "approval": {
        flush();
        const item = {
          kind: "approval",
          key: "ap" + event.seq,
          approvalId: event.approvalId,
          title: event.title,
          options: event.options ?? [],
          state: event.status === "pending" ? "pending" : "decided",
          auto: event.auto === true,
          optionId: event.optionId ?? null,
          toolCallId: event.toolCallId ?? null,
          rawInput: event.rawInput ?? null,
          turn: event.turn
        };
        approvals.set(event.approvalId, item);
        items.push(item);
        break;
      }
      case "approval_decided": {
        const item = approvals.get(event.approvalId);
        if (item !== void 0) {
          item.state = event.outcome === "selected" ? "decided" : "cancelled";
          item.optionId = event.optionId ?? null;
        }
        break;
      }
      case "turn_end":
        flush();
        items.push({ kind: "turn_end", key: "te" + event.seq, stopReason: event.stopReason, turn: event.turn });
        break;
      case "error":
        flush();
        items.push({ kind: "error", key: "er" + event.seq, message: event.message });
        break;
      case "system": {
        const prev = items[items.length - 1];
        if (prev !== void 0 && prev.kind === "system") {
          prev.texts.push(event.text);
          prev.text = prev.texts.join(" \xB7 ");
        } else {
          items.push({ kind: "system", key: "sy" + event.seq, text: event.text, texts: [event.text] });
        }
        break;
      }
      case "status":
        if (event.status === "exited" || event.status === "error") {
          items.push({ kind: "system", key: "st" + event.seq, text: event.status + (event.detail ? ": " + event.detail : "") });
        }
        break;
      case "git":
        items.push({ kind: "git", key: "g" + event.seq, action: event.action, ok: event.ok, detail: event.detail });
        break;
      case "handoff":
        flush();
        items.push({ kind: "handoff", key: "ho" + event.seq, from: event.from, to: event.to, note: event.note });
        break;
      default:
        break;
    }
  }
  flush();
  return items;
}
function splitPatch(patch) {
  const files = [];
  let current = null;
  for (const line of patch.split("\n")) {
    if (line.startsWith("diff --git ")) {
      const match = line.match(/ b\/(.+)$/);
      current = { path: match !== null ? match[1] : line.slice(11), lines: [] };
      files.push(current);
      current.lines.push({ kind: "meta", text: line });
    } else if (current !== null) {
      let kind = "ctx";
      if (line.startsWith("+++") || line.startsWith("---") || line.startsWith("index ") || line.startsWith("new file") || line.startsWith("deleted file") || line.startsWith("similarity") || line.startsWith("rename ") || line.startsWith("old mode") || line.startsWith("new mode")) kind = "meta";
      else if (line.startsWith("@@")) kind = "hunk";
      else if (line.startsWith("+")) kind = "add";
      else if (line.startsWith("-")) kind = "del";
      current.lines.push({ kind, text: line });
    }
  }
  return files;
}

// src/client/markdown.jsx
var import_react = require("react");
var FENCE = "```";
var INLINE_RE = new RegExp("(!\\[[^\\]]*\\]\\([^)\\s]+\\))|(\\x60[^\\x60]+\\x60)|(\\*\\*[^*]+\\*\\*)|(\\*[^*]+\\*)|(\\[[^\\]]+\\]\\([^)\\s]+\\))", "g");
var KEYWORDS = /\b(const|let|var|function|return|if|else|for|while|import|from|export|default|class|extends|new|await|async|try|catch|finally|throw|switch|case|break|continue|typeof|instanceof|of|in|def|elif|lambda|pass|with|as|yield|raise|except|fn|mut|pub|use|mod|match|impl|struct|enum|package|func|defer|go|chan|select|interface|type|map|range|nil|true|false|null|undefined|None|True|False|echo|then|fi|do|done|esac)\b/;
var TOKEN_RE = new RegExp('(\\/\\/[^\\n]*|#[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)|("(?:[^"\\\\\\n]|\\\\.)*"|\\x27(?:[^\\x27\\\\\\n]|\\\\.)*\\x27|\\x60(?:[^\\x60\\\\]|\\\\.)*\\x60)|(\\b\\d+(?:\\.\\d+)?\\b)|([A-Za-z_$][\\w$]*(?=\\s*\\())|([A-Za-z_$][\\w$]*)', "g");
function highlight(code, lang) {
  const tokens = [];
  const lines = String(code ?? "").split("\n");
  lines.forEach((line, li) => {
    if (li > 0) tokens.push({ t: "plain", text: "\n" });
    const re = new RegExp(TOKEN_RE.source, "g");
    let last = 0;
    let m;
    while ((m = re.exec(line)) !== null) {
      if (m.index > last) tokens.push({ t: "plain", text: line.slice(last, m.index) });
      if (m[1] !== void 0) tokens.push({ t: "com", text: m[1] });
      else if (m[2] !== void 0) tokens.push({ t: "str", text: m[2] });
      else if (m[3] !== void 0) tokens.push({ t: "num", text: m[3] });
      else if (m[4] !== void 0) tokens.push({ t: KEYWORDS.test(m[4]) ? "kw" : "fn", text: m[4] });
      else if (m[5] !== void 0) tokens.push({ t: KEYWORDS.test(m[5]) ? "kw" : "plain", text: m[5] });
      last = m.index + m[0].length;
    }
    if (last < line.length) tokens.push({ t: "plain", text: line.slice(last) });
  });
  return tokens;
}
var PATH_RE = /^[\w.@/-]+\.(js|jsx|ts|tsx|mjs|cjs|py|json|md|txt|sh|bash|css|html|go|rs|toml|yml|yaml|sql)$/;
function inline(text, keyBase, onPathClick, resolveImage) {
  const out = [];
  const re = new RegExp(INLINE_RE.source, "g");
  let last = 0;
  let match;
  let i = 0;
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const token = match[0];
    const key = keyBase + "-" + i++;
    if (token.startsWith("![")) {
      const m = token.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
      const src = resolveImage !== void 0 ? resolveImage(m[2]) : m[2];
      if (src !== null && src !== void 0) out.push((0, import_react.createElement)("img", { key, className: "adeck-md-img", src, alt: m[1], loading: "lazy" }));
      else out.push((0, import_react.createElement)("a", { key, href: m[2], target: "_blank", rel: "noreferrer" }, m[1] || m[2]));
    } else if (token.startsWith(FENCE[0])) {
      const body = token.slice(1, -1);
      if (onPathClick !== void 0 && PATH_RE.test(body)) {
        out.push((0, import_react.createElement)("button", { key, className: "adeck-inline adeck-inline-link", title: body, onClick: () => onPathClick(body) }, body));
      } else out.push((0, import_react.createElement)("code", { key, className: "adeck-inline" }, body));
    } else if (token.startsWith("**")) out.push((0, import_react.createElement)("strong", { key }, token.slice(2, -2)));
    else if (token.startsWith("*")) out.push((0, import_react.createElement)("em", { key }, token.slice(1, -1)));
    else {
      const m = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      out.push((0, import_react.createElement)("a", { key, href: m[2], target: "_blank", rel: "noreferrer" }, m[1]));
    }
    last = match.index + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
function CopyButton({ text, label }) {
  const [copied, setCopied] = (0, import_react.useState)(false);
  return (0, import_react.createElement)("button", {
    className: "adeck-copy",
    title: label,
    "aria-label": label,
    onClick: () => {
      if (typeof navigator !== "undefined" && navigator.clipboard !== void 0) {
        void navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }
    }
  }, copied ? "\u2713" : (0, import_react.createElement)(
    "svg",
    { width: 12, height: 12, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, "aria-hidden": true },
    (0, import_react.createElement)("rect", { x: 5, y: 5, width: 8, height: 8, rx: 1.5 }),
    (0, import_react.createElement)("path", { d: "M11 5 V3.5 A1.5 1.5 0 0 0 9.5 2 H3.5 A1.5 1.5 0 0 0 2 3.5 v6 A1.5 1.5 0 0 0 3.5 11 H5" })
  ));
}
function CodeCard({ lang, code, copyLabel }) {
  return (0, import_react.createElement)(
    "div",
    { className: "adeck-codecard" },
    (0, import_react.createElement)(
      "div",
      { className: "adeck-codecard-head" },
      (0, import_react.createElement)("span", null, lang || "code"),
      (0, import_react.createElement)(CopyButton, { text: code, label: copyLabel })
    ),
    (0, import_react.createElement)("pre", null, highlight(code, lang).map((tok, i) => (0, import_react.createElement)("span", { key: i, className: "adeck-tok-" + tok.t }, tok.text)))
  );
}
var CALLOUTS = [
  { re: /^\*\*(Warning|Caution|\u8b66\u544a|\u6ce8\u610f)[:：]?\*\*[:：]?\s*/, tone: "warn", label: "Warning" },
  { re: /^\*\*(Important|\u91cd\u8981)[:：]?\*\*[:：]?\s*/, tone: "warn", label: "Important" },
  { re: /^\*\*(Tip|\u63d0\u793a|\u5efa\u8bae)[:：]?\*\*[:：]?\s*/, tone: "tip", label: "Tip" },
  { re: /^\*\*(Note|\u8bf4\u660e|\u6ce8)[:：]?\*\*[:：]?\s*/, tone: "info", label: "Note" }
];
function Markdown({ text, onPathClick, copyLabel, resolveImage }) {
  const lines = String(text ?? "").split("\n");
  const nodes = [];
  let i = 0;
  let key = 0;
  const il = (t, kb) => inline(t, kb, onPathClick, resolveImage);
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      i++;
      continue;
    }
    if (line.startsWith(FENCE)) {
      const lang = line.slice(3).trim();
      const buf2 = [];
      i++;
      while (i < lines.length && !lines[i].startsWith(FENCE)) {
        buf2.push(lines[i]);
        i++;
      }
      i++;
      nodes.push((0, import_react.createElement)(CodeCard, { key: key++, lang, code: buf2.join("\n"), copyLabel }));
      continue;
    }
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading !== null) {
      nodes.push((0, import_react.createElement)("h" + heading[1].length, { key: key++ }, il(heading[2], "h" + key)));
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      nodes.push((0, import_react.createElement)("hr", { key: key++ }));
      i++;
      continue;
    }
    if (line.startsWith("> ")) {
      const buf2 = [];
      while (i < lines.length && lines[i].startsWith("> ")) {
        buf2.push(lines[i].slice(2));
        i++;
      }
      const joined = buf2.join(" ");
      const callout = CALLOUTS.find((c) => c.re.test(joined));
      if (callout !== void 0) {
        nodes.push((0, import_react.createElement)(
          "div",
          { key: key++, className: "adeck-callout", "data-tone": callout.tone },
          (0, import_react.createElement)("span", { className: "adeck-callout-label" }, callout.label),
          (0, import_react.createElement)("span", null, il(joined.replace(callout.re, ""), "co" + key))
        ));
      } else {
        nodes.push((0, import_react.createElement)("blockquote", { key: key++ }, il(joined, "q" + key)));
      }
      continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
        const body = lines[i].replace(/^\s*([-*]|\d+\.)\s+/, "");
        const task = body.match(/^\[( |x|X)\]\s+(.*)$/);
        if (task !== null) {
          items.push((0, import_react.createElement)(
            "li",
            { key: items.length, className: "adeck-task-item" },
            (0, import_react.createElement)("span", { className: "adeck-task", "data-done": task[1] !== " ", role: "img", "aria-label": task[1] !== " " ? "done" : "todo" }, task[1] !== " " ? "\u2713" : ""),
            il(task[2], "li" + key + "-" + items.length)
          ));
        } else {
          items.push((0, import_react.createElement)("li", { key: items.length }, il(body, "li" + key + "-" + items.length)));
        }
        i++;
      }
      nodes.push((0, import_react.createElement)(ordered ? "ol" : "ul", { key: key++ }, items));
      continue;
    }
    if (line.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1])) {
      const rows = [];
      const head = line.split("|").map((c) => c.trim()).filter((c) => c !== "");
      i += 2;
      while (i < lines.length && lines[i].includes("|")) {
        rows.push(lines[i].split("|").map((c) => c.trim()).filter((c) => c !== ""));
        i++;
      }
      nodes.push((0, import_react.createElement)(
        "table",
        { key: key++ },
        (0, import_react.createElement)("thead", null, (0, import_react.createElement)("tr", null, head.map((c, ci) => (0, import_react.createElement)("th", { key: ci }, il(c, "th" + ci))))),
        (0, import_react.createElement)("tbody", null, rows.map((r, ri) => (0, import_react.createElement)("tr", { key: ri }, r.map((c, ci) => (0, import_react.createElement)("td", { key: ci }, il(c, "td" + ri + "-" + ci))))))
      ));
      continue;
    }
    const buf = [line];
    i++;
    while (i < lines.length && lines[i].trim() !== "" && !/^(#{1,4}\s|\x60\x60\x60|>\s|\s*([-*]|\d+\.)\s)/.test(lines[i]) && !lines[i].includes("|")) {
      buf.push(lines[i]);
      i++;
    }
    nodes.push((0, import_react.createElement)("p", { key: key++ }, il(buf.join(" "), "p" + key)));
  }
  return (0, import_react.createElement)("div", { className: "adeck-md adeck-msg adeck-msg-agent" }, nodes);
}

// src/client/components.jsx
var import_jsx_runtime = require("react/jsx-runtime");
var DIFF_LABELS = (t) => ({
  codeLabel: t("code.label"),
  wrapLabel: t("code.wrap"),
  unwrapLabel: t("code.unwrap"),
  copy: t("common.copy"),
  copied: t("common.copied"),
  collapseAria: t("code.collapse"),
  expandAria: (n) => t("code.expand") + " " + n,
  collapse: t("code.collapse"),
  expand: (n) => t("code.expand") + " " + n
});
function AgentGlyph({ agent, size = 16 }) {
  const paths = {
    claude: "M8 1.5 L9.8 6.2 L14.5 8 L9.8 9.8 L8 14.5 L6.2 9.8 L1.5 8 L6.2 6.2 Z",
    codex: "M8 1.5 L13.6 4.75 L13.6 11.25 L8 14.5 L2.4 11.25 L2.4 4.75 Z",
    kimi: "M10.5 2 A6.5 6.5 0 1 0 14 10.5 A5.2 5.2 0 0 1 10.5 2 Z"
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-agent-glyph", "data-agent": paths[agent] !== void 0 ? agent : "custom", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: size, height: size, viewBox: "0 0 16 16", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: paths[agent] ?? "M2.5 2.5 h11 v11 h-11 Z", fill: "currentColor" }) }) });
}
function KindIcon({ kind }) {
  const d = {
    read: "M2 3 h12 v10 H2 Z M5 6 h6 M5 9 h6",
    edit: "M3 11 L11 3 l2 2 L5 13 H3 Z",
    execute: "M3 4 l4 4 -4 4 M9 12 h5",
    search: "M7 3 a4 4 0 1 0 0 8 a4 4 0 0 0 0 -8 M10 10 l4 4",
    think: "M8 2 a5 5 0 0 1 5 5 c0 2 -1 3 -2 4 v2 H5 v-2 c-1 -1 -2 -2 -2 -4 a5 5 0 0 1 5 -5 Z",
    fetch: "M8 2 a6 6 0 1 0 0 12 a6 6 0 0 0 0 -12 M2 8 h12 M8 2 c3 3 3 9 0 12"
  }[kind] ?? "M3 3 h10 v10 H3 Z";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d }) });
}
function Chev({ open }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { className: "adeck-chev", "data-open": open, width: "12", height: "12", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 6 l4 4 4-4" }) });
}
function RelTime({ at, t }) {
  const rel = (0, import_dsh_client_ui_primitives.relativeTime)(at, Date.now());
  if (rel.unit === "now") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("time.now") });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
    rel.n,
    " ",
    t("time." + rel.unit)
  ] });
}
function StatusTag({ status }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-status-tag", "data-status": status, children: status });
}
function Select({ value, onChange, options, label, title, size = "md", width, style }) {
  const [open, setOpen] = (0, import_react2.useState)(false);
  const [hi, setHi] = (0, import_react2.useState)(0);
  const ref = (0, import_react2.useRef)(null);
  (0, import_react2.useEffect)(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (ref.current !== null && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const current = options.find((o) => o.value === value);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "adeck-select-wrap", ref, style, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "button",
      {
        type: "button",
        className: "adeck-select",
        "data-size": size,
        "aria-label": label,
        title: title ?? label,
        "aria-haspopup": "listbox",
        "aria-expanded": open,
        style: width !== void 0 ? { width, minWidth: 0 } : void 0,
        onClick: () => {
          setOpen(!open);
          setHi(Math.max(0, options.findIndex((o) => o.value === value)));
        },
        onKeyDown: (e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            setHi((h2) => Math.min(options.length - 1, Math.max(0, h2 + (e.key === "ArrowDown" ? 1 : -1))));
          } else if (e.key === "Enter" && open) {
            e.preventDefault();
            onChange(options[hi]?.value ?? value);
            setOpen(false);
          }
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-select-value", children: current?.label ?? value }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-select-caret", "aria-hidden": "true", children: "\u25BE" })
        ]
      }
    ),
    open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-select-pop", role: "listbox", children: options.map((o, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "button",
      {
        type: "button",
        role: "option",
        "aria-selected": o.value === value,
        className: "adeck-select-opt",
        "data-hi": i === hi,
        onMouseEnter: () => setHi(i),
        onClick: () => {
          onChange(o.value);
          setOpen(false);
        },
        children: o.label
      },
      o.value
    )) })
  ] });
}
function ThreadList({ threads, approvals, repos, selectedId, onSelect, onAddRepo, onNewThread, order, onReorder, onArchive, onUnarchive, onDelete, t }) {
  const [collapsed, setCollapsed] = (0, import_react2.useState)(() => /* @__PURE__ */ new Set());
  const [ctxMenu, setCtxMenu] = (0, import_react2.useState)(null);
  const [query, setQuery] = (0, import_react2.useState)("");
  const [sort, setSort] = (0, import_react2.useState)("recent");
  const filtered = (0, import_react2.useMemo)(() => {
    const q = query.trim().toLowerCase();
    const base = q === "" ? threads : threads.filter((th) => (th.title + " " + th.agentId + " " + (th.worktree?.branch ?? "")).toLowerCase().includes(q));
    const sorted = [...base];
    if (sort === "name") sorted.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === "turns") sorted.sort((a, b) => b.turnCount - a.turnCount);
    else sorted.sort((a, b) => b.updatedAt - a.updatedAt);
    if (sort === "recent" && (order ?? []).length > 0) {
      const rank = new Map(order.map((id, i) => [id, i]));
      sorted.sort((a, b) => (rank.get(a.id) ?? 1e9) - (rank.get(b.id) ?? 1e9));
    }
    return sorted;
  }, [threads, query, sort, order]);
  const groups = (0, import_react2.useMemo)(() => {
    const map = /* @__PURE__ */ new Map();
    for (const thread of filtered) {
      const key = thread.repoPath;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(thread);
    }
    if (query.trim() === "") {
      for (const repo of repos?.registered ?? []) {
        if (!map.has(repo.path)) map.set(repo.path, []);
      }
    }
    const entries = [...map.entries()];
    entries.sort((a, b) => (a[1].length === 0 ? 0 : 1) - (b[1].length === 0 ? 0 : 1));
    return entries;
  }, [filtered, repos, query]);
  const pending = new Set(approvals.map((a) => a.threadId));
  const toggle = (repo) => setCollapsed((prev) => {
    const next = new Set(prev);
    if (next.has(repo)) next.delete(repo);
    else next.add(repo);
    return next;
  });
  const row = (thread) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "div",
    {
      className: "adeck-thread-row",
      "data-selected": thread.id === selectedId,
      title: (thread.worktree?.branch ?? thread.repoPath) + " \xB7 " + thread.turnCount + " " + t("threads.turns"),
      onClick: () => onSelect(thread.id),
      role: "button",
      tabIndex: 0,
      draggable: true,
      onDragStart: (event) => event.dataTransfer.setData("text/deck-thread", thread.id),
      onDragOver: (event) => event.preventDefault(),
      onDrop: (event) => {
        event.preventDefault();
        const from = event.dataTransfer.getData("text/deck-thread");
        if (from !== "" && from !== thread.id) onReorder(from, thread.id);
      },
      onKeyDown: (event) => {
        if (event.key === "Enter") onSelect(thread.id);
      },
      onContextMenu: (event) => {
        event.preventDefault();
        setCtxMenu({ thread, x: event.clientX, y: event.clientY });
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "adeck-row-top", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AgentGlyph, { agent: thread.agentId }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-row-title", children: thread.title }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-dot", "data-status": thread.status })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "adeck-row-meta", children: [
          thread.worktree !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", children: thread.worktree.branch }),
          pending.has(thread.id) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", "data-tone": "warn", children: t("approval.pending") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-meta-time", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RelTime, { at: thread.updatedAt, t }) })
        ] })
      ]
    },
    thread.id
  );
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-section-title", children: [
      t("threads.title"),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-count", children: threads.length }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-spacer" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        import_dsh_client_ui_primitives.Button,
        {
          variant: "ghost",
          size: "sm",
          "aria-label": t("repos.manage"),
          title: t("repos.manage"),
          onClick: onAddRepo,
          icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 3 v10 M3 8 h10" }) })
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { padding: "0 12px 6px", display: "flex", gap: 6 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input", "data-size": "sm", style: { fontSize: 12, padding: "4px 10px", flex: 1, minWidth: 0 }, placeholder: t("threads.filter"), value: query, onChange: (event) => setQuery(event.target.value) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        Select,
        {
          size: "sm",
          label: t("sort.label"),
          value: sort,
          onChange: setSort,
          width: 76,
          style: { flex: "none" },
          options: [{ value: "recent", label: t("sort.recent") }, { value: "name", label: t("sort.name") }, { value: "turns", label: t("sort.turns") }]
        }
      )
    ] }),
    ctxMenu !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { position: "fixed", inset: 0, zIndex: 39 }, onClick: () => setCtxMenu(null), onContextMenu: (event) => {
        event.preventDefault();
        setCtxMenu(null);
      } }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-menu-pop", style: { position: "fixed", left: Math.min(ctxMenu.x, window.innerWidth - 230), top: Math.min(ctxMenu.y, window.innerHeight - 130), zIndex: 40 }, children: [
        ctxMenu.thread.status === "archived" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "adeck-menu-item", onClick: () => {
          onUnarchive(ctxMenu.thread.id);
          setCtxMenu(null);
        }, children: t("thread.unarchive") }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "adeck-menu-item", onClick: () => {
          onArchive(ctxMenu.thread.id);
          setCtxMenu(null);
        }, children: t("thread.archive") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "adeck-menu-item", "data-danger": "true", onClick: () => {
          onDelete(ctxMenu.thread.id);
          setCtxMenu(null);
        }, children: t("thread.remove") })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-thread-list", children: [
      threads.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", style: { padding: "4px 10px" }, children: t("threads.empty") }),
      threads.length > 0 && filtered.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", style: { padding: "4px 10px" }, children: t("threads.noMatch") }),
      groups.map(([repo, list]) => {
        const open = !collapsed.has(repo);
        const name2 = repo.split("/").filter(Boolean).pop() ?? repo;
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-repo-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { className: "adeck-repo-head", "data-open": open, onClick: () => toggle(repo), title: repo, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chev, { open }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-repo-name", children: name2 }),
            (repos?.registered ?? []).find((r) => r.path === repo)?.isGit === false && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", "data-tone": "warn", children: t("repos.nonGit") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-count", children: list.length })
          ] }),
          open && list.filter((th) => th.status !== "archived").map(row),
          open && (() => {
            const archived = list.filter((th) => th.status === "archived");
            if (archived.length === 0) return null;
            const archOpen = collapsed.has(repo + "::arch");
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { className: "adeck-repo-head adeck-archived-head", onClick: () => toggle(repo + "::arch"), children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chev, { open: archOpen }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-repo-name", children: t("threads.archivedGroup") }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-count", children: archived.length })
              ] }),
              archOpen && archived.map(row)
            ] });
          })(),
          open && list.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-repo-empty", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("repos.empty") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: () => onNewThread(repo), children: t("header.newThread") })
          ] })
        ] }, repo);
      })
    ] })
  ] });
}
function stripFences(text) {
  const lines = String(text ?? "").split("\n");
  if (lines.length > 1 && /^\s*```[a-zA-Z0-9_-]*\s*$/.test(lines[0])) lines.shift();
  if (lines.length > 0 && /^\s*```\s*$/.test(lines[lines.length - 1])) lines.pop();
  return lines.join("\n");
}
function ToolCard({ item, t }) {
  const [open, setOpen] = (0, import_react2.useState)(false);
  const diffs = item.content.filter((c) => c.type === "diff");
  const patches = item.content.filter((c) => c.type === "patch");
  const texts = item.content.filter((c) => c.type === "text").map((c) => c.text).join("");
  const hasBody = texts !== "" || diffs.length > 0 || patches.length > 0 || item.rawOutput != null || item.rawInput != null;
  const running = item.status === "in_progress" || item.status === "pending";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-msg", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    import_dsh_client_ui_primitives.DisclosureRow,
    {
      icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KindIcon, { kind: item.toolKind }),
      title: item.title || item.toolCallId,
      open,
      expandable: hasBody,
      onToggle: () => setOpen(!open),
      running,
      expandOnRowClick: true,
      collapsedContent: item.locations.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-tool-loc", children: item.locations.map((l) => l.path).join(", ") }) : void 0,
      headerAccessory: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusTag, { status: item.status }),
      children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-tool-body", children: [
        diffs.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.DiffBlock, { diffs: diffs.map((d) => ({ path: d.path, oldText: d.oldText, newText: d.newText })), labels: DIFF_LABELS(t) }),
        patches.map((p, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "adeck-pre", children: p.text }, i)),
        texts !== "" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "adeck-pre", children: stripFences(texts) }),
        item.rawInput != null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "adeck-pre", children: JSON.stringify(item.rawInput, null, 2) }),
        item.rawOutput != null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "adeck-pre", children: typeof item.rawOutput === "string" ? stripFences(item.rawOutput) : JSON.stringify(item.rawOutput, null, 2) })
      ] })
    }
  ) });
}
function ThoughtRow({ item, t }) {
  const [open, setOpen] = (0, import_react2.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-msg", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.DisclosureRow, { icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KindIcon, { kind: "think" }), title: t("timeline.thought"), open, expandable: true, onToggle: () => setOpen(!open), expandOnRowClick: true, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-thought-body", children: item.text }) }) });
}
function CopyMsg({ text, t }) {
  const [copied, setCopied] = (0, import_react2.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "button",
    {
      className: "adeck-copy",
      title: t("code.copy"),
      "aria-label": t("code.copy"),
      onClick: () => {
        if (typeof navigator !== "undefined" && navigator.clipboard !== void 0) {
          void navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
        }
      },
      children: copied ? "\u2713" : "\u29C9"
    }
  );
}
function wordTokens(s) {
  return s.match(/\S+|\s+/g) ?? [];
}
function wordMarks(oldText, newText) {
  const a = wordTokens(oldText);
  const b = wordTokens(newText);
  const n = a.length;
  const m = b.length;
  if (n * m > 4e4) return null;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i2 = n - 1; i2 >= 0; i2--) for (let j2 = m - 1; j2 >= 0; j2--) dp[i2][j2] = a[i2] === b[j2] ? dp[i2 + 1][j2 + 1] + 1 : Math.max(dp[i2 + 1][j2], dp[i2][j2 + 1]);
  const oldMarks = [];
  const newMarks = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      oldMarks.push({ text: a[i], mark: false });
      newMarks.push({ text: b[j], mark: false });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      oldMarks.push({ text: a[i], mark: true });
      i++;
    } else {
      newMarks.push({ text: b[j], mark: true });
      j++;
    }
  }
  while (i < n) oldMarks.push({ text: a[i++], mark: true });
  while (j < m) newMarks.push({ text: b[j++], mark: true });
  return { oldMarks, newMarks };
}
function collectMarkPairs(lines) {
  const pairs = [];
  for (let k = 0; k < lines.length; k++) {
    if (lines[k].kind === "del") {
      let dEnd = k;
      while (dEnd < lines.length && lines[dEnd].kind === "del") dEnd++;
      let aEnd = dEnd;
      while (aEnd < lines.length && lines[aEnd].kind === "add") aEnd++;
      const count = Math.min(dEnd - k, aEnd - dEnd);
      for (let p = 0; p < count; p++) pairs.push({ oldKey: k + p, newKey: dEnd + p, a: lines[k + p].text.slice(1), b: lines[dEnd + p].text.slice(1) });
      k = aEnd - 1;
    }
  }
  return pairs;
}
function computeMarksSync(pairs) {
  const marks = /* @__PURE__ */ new Map();
  for (const p of pairs) {
    const wm = wordMarks(p.a, p.b);
    if (wm !== null) {
      marks.set(p.oldKey, wm.oldMarks);
      marks.set(p.newKey, wm.newMarks);
    }
  }
  return marks;
}
var marksWorker = null;
var marksSeq = 0;
var marksPending = /* @__PURE__ */ new Map();
function getMarksWorker() {
  if (marksWorker !== null) return marksWorker;
  try {
    const code = "const wordTokens = " + wordTokens.toString() + ";const wordMarks = " + wordMarks.toString() + ";self.onmessage=e=>{const {id,pairs}=e.data;const out=pairs.map(p=>wordMarks(p.a,p.b));self.postMessage({id,out})}";
    marksWorker = new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
    marksWorker.onmessage = (e) => {
      const r = marksPending.get(e.data.id);
      if (r !== void 0) {
        marksPending.delete(e.data.id);
        r(e.data.out);
      }
    };
    marksWorker.onerror = () => {
      marksWorker = null;
      for (const [id, r] of marksPending) {
        marksPending.delete(id);
        r(null);
      }
    };
  } catch {
    marksWorker = null;
  }
  return marksWorker;
}
function useWordMarks(lines) {
  const pairs = (0, import_react2.useMemo)(() => collectMarkPairs(lines), [lines]);
  const [marks, setMarks] = (0, import_react2.useState)(() => computeMarksSync(pairs));
  (0, import_react2.useEffect)(() => {
    if (pairs.length <= 40) {
      setMarks(computeMarksSync(pairs));
      return;
    }
    const worker = getMarksWorker();
    if (worker === null) {
      setMarks(computeMarksSync(pairs));
      return;
    }
    let alive = true;
    const id = ++marksSeq;
    marksPending.set(id, (out) => {
      if (!alive) return;
      if (out === null) {
        setMarks(computeMarksSync(pairs));
        return;
      }
      const m = /* @__PURE__ */ new Map();
      out.forEach((wm, i) => {
        if (wm !== null) {
          m.set(pairs[i].oldKey, wm.oldMarks);
          m.set(pairs[i].newKey, wm.newMarks);
        }
      });
      setMarks(m);
    });
    worker.postMessage({ id, pairs });
    return () => {
      alive = false;
      marksPending.delete(id);
    };
  }, [pairs]);
  return marks;
}
function DiffLines({ lines, t }) {
  const [limit, setLimit] = (0, import_react2.useState)(400);
  (0, import_react2.useEffect)(() => {
    setLimit(400);
  }, [lines]);
  const marks = useWordMarks(lines);
  let oldNum = 0;
  let newNum = 0;
  const visible = lines.slice(0, limit);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-diffview", children: [
    visible.map((line, i) => {
      if (line.kind === "hunk") {
        const m = line.text.match(/@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
        if (m !== null) {
          oldNum = Number(m[1]);
          newNum = Number(m[2]);
        }
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-diff-line", "data-kind": "hunk", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-diff-num" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-diff-text", children: line.text })
        ] }, i);
      }
      let num = "";
      if (line.kind === "add") {
        num = newNum++;
      } else if (line.kind === "del") {
        num = oldNum++;
      } else if (line.kind === "ctx") {
        num = newNum;
        oldNum++;
        newNum++;
      }
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-diff-line", "data-kind": line.kind, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-diff-num", children: line.kind === "meta" ? "" : num }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-diff-text", children: marks.has(i) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          line.text[0],
          marks.get(i).map((tok, ti) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: tok.mark ? line.kind === "del" ? "adeck-word-del" : "adeck-word-add" : void 0, children: tok.text }, ti))
        ] }) : line.kind === "add" || line.kind === "del" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          line.text[0],
          highlight(line.text.slice(1), "").map((tok, ti) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-tok-" + tok.t, children: tok.text }, ti))
        ] }) : line.text })
      ] }, i);
    }),
    lines.length > limit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: () => setLimit((l) => l + 400), children: [
      "+",
      lines.length - limit,
      " ",
      t("diff.more")
    ] })
  ] });
}
function ApprovalCard({ item, pending, onDecide, t }) {
  const [deciding, setDeciding] = (0, import_react2.useState)(false);
  const live = item.state === "pending" && pending && !deciding;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-approval adeck-msg", "data-state": item.state, id: "approval-" + item.approvalId, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-approval-title", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "15", height: "15", viewBox: "0 0 16 16", fill: "none", stroke: "var(--dsw-alias-state-warn-label)", strokeWidth: "1.5", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 1.5 L14.5 13 H1.5 Z M8 6 v3.5 M8 11.5 v.5" }) }),
      t("approval.title"),
      ": ",
      item.title
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-approval-meta", children: item.auto ? item.optionId !== null ? t("approval.auto") : t("approval.autoRejected") : live ? t("approval.pending") : item.state === "cancelled" ? t("approval.cancelled") : t("approval.decided") + (item.optionId !== null ? " \xB7 " + item.optionId : "") }),
    item.rawInput != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("pre", { className: "adeck-pre", style: { marginBottom: 9 }, children: [
      JSON.stringify(item.rawInput, null, 2).slice(0, 1200),
      JSON.stringify(item.rawInput, null, 2).length > 1200 ? t("approval.truncated") : ""
    ] }),
    live && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-approval-actions", children: item.options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      import_dsh_client_ui_primitives.Button,
      {
        variant: option.kind.includes("always") ? "outline" : option.kind.startsWith("allow") ? "primary" : option.kind.startsWith("reject") ? "outline" : "ghost",
        size: "sm",
        onClick: async () => {
          setDeciding(true);
          const result = await onDecide(item.approvalId, option.optionId);
          if (result === null || result === void 0) setDeciding(false);
        },
        children: option.name
      },
      option.optionId
    )) })
  ] });
}
function TimelineView({ events, approvals, onDecide, thread, onPathClick, resolveImage, t }) {
  const items = (0, import_react2.useMemo)(() => foldTimeline(events), [events]);
  const scrollRef = (0, import_react2.useRef)(null);
  const stickRef = (0, import_react2.useRef)(true);
  const [atBottom, setAtBottom] = (0, import_react2.useState)(true);
  (0, import_react2.useEffect)(() => {
    const node = scrollRef.current;
    if (node !== null && stickRef.current) node.scrollTop = node.scrollHeight;
  }, [items]);
  const onScroll = () => {
    const node = scrollRef.current;
    if (node !== null) {
      stickRef.current = node.scrollHeight - node.scrollTop - node.clientHeight < 90;
      setAtBottom(stickRef.current);
    }
  };
  const jumpDown = () => {
    const node = scrollRef.current;
    if (node !== null) {
      node.scrollTop = node.scrollHeight;
      stickRef.current = true;
      setAtBottom(true);
    }
  };
  const pendingIds = new Set(approvals.map((a) => a.id));
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-timeline", ref: scrollRef, onScroll, children: [
    !atBottom && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { className: "adeck-jump", onClick: jumpDown, children: [
      "\u2193 ",
      t("timeline.jump")
    ] }),
    items.map((item) => {
      switch (item.kind) {
        case "user":
          return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-msg adeck-msg-user", children: item.text }, item.key);
        case "agent":
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-agent-block", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-msg-meta", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AgentGlyph, { agent: thread?.agentId ?? "claude" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: thread?.currentModel ?? thread?.agentId ?? "" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-spacer" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CopyMsg, { text: item.text, t })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Markdown, { text: item.text, onPathClick, copyLabel: t("code.copy"), resolveImage })
          ] }, item.key);
        case "thought":
          return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThoughtRow, { item, t }, item.key);
        case "tool":
          return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToolCard, { item, t }, item.key);
        case "plan":
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-plan adeck-msg", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-section-title", style: { padding: "0 0 6px" }, children: t("timeline.plan") }),
            item.entries.map((entry, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-plan-entry", "data-status": entry.status, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-plan-mark", children: entry.status === "completed" ? "\u2713" : entry.status === "in_progress" ? "\u25B6" : "\u25CB" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-plan-text", children: entry.content })
            ] }, i))
          ] }, item.key);
        case "approval":
          return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ApprovalCard, { item, pending: pendingIds.has(item.approvalId), onDecide, t }, item.key);
        case "turn_end":
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-turn-sep", children: [
            t("timeline.turnEnd"),
            " \xB7 ",
            item.stopReason
          ] }, item.key);
        case "error":
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-error-row adeck-msg", children: [
            item.message,
            /stream disconnected|Reconnecting|error sending request/i.test(String(item.message)) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-hint", style: { marginTop: 6 }, children: t("error.endpointHint") })
          ] }, item.key);
        case "handoff":
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-turn-sep", children: [
            t("timeline.handoff"),
            " ",
            item.to,
            item.note ? " \xB7 " + item.note : ""
          ] }, item.key);
        case "git":
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-system-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u2387" }),
            item.action,
            item.detail ? ": " + item.detail : "",
            item.ok ? "" : " (failed)"
          ] }, item.key);
        case "system":
          return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", children: item.text }, item.key);
        default:
          return null;
      }
    })
  ] });
}
function Composer({ thread, draft, attachments, onSend, onCancel, onPolicy, onAttach, onRemoveAttach, onMention, t }) {
  const running = thread.status === "running" || thread.status === "starting";
  const archived = thread.status === "archived";
  const [mention, setMention] = (0, import_react2.useState)(null);
  const fileRef = (0, import_react2.useRef)(null);
  const [sending, setSending] = (0, import_react2.useState)(false);
  const submit = async () => {
    const text = (draft ?? "").trim();
    const pathAtts = (attachments ?? []).filter((a) => typeof a.path === "string");
    const imgAtts = (attachments ?? []).filter((a) => typeof a.data === "string");
    const full = text + (pathAtts.length > 0 ? "\n" + pathAtts.map((a) => "@" + a.path).join("\n") : "");
    if (text === "" && (attachments ?? []).length === 0 || running || archived || sending) return;
    setSending(true);
    try {
      await onSend(full, imgAtts);
    } finally {
      setSending(false);
    }
  };
  const readFiles = (files) => {
    for (const file of Array.from(files ?? [])) {
      if (!/^image\//.test(file.type)) {
        if (typeof file.path === "string" && file.path !== "") onAttach({ name: file.name, path: file.path });
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const url = String(reader.result ?? "");
        onAttach({ name: file.name, mimeType: file.type, data: url.slice(url.indexOf(",") + 1) });
      };
      reader.readAsDataURL(file);
    }
  };
  const pickMention = (path) => {
    onPolicy.draft((draft ?? "").replace(/@([^\s@]*)$/, "@" + path + " "));
    setMention(null);
  };
  const [metaOpen, setMetaOpen] = (0, import_react2.useState)(false);
  const [narrow, setNarrow] = (0, import_react2.useState)(false);
  const cardRef = (0, import_react2.useRef)(null);
  (0, import_react2.useEffect)(() => {
    const node = cardRef.current;
    if (node === null || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) setNarrow(entry.contentRect.width < 520);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const modeName = (thread.modes?.availableModes ?? []).find((m) => m.id === (thread.currentModeId ?? thread.mode))?.name;
  const modelOpt = (thread.configOptions ?? []).find((o) => o.category === "model" && o.type === "select");
  const metaSelects = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      Select,
      {
        size: "sm",
        width: 110,
        label: t("policy.label"),
        value: thread.policy,
        onChange: onPolicy.set,
        options: ["ask", "allow", "reject"].map((p) => ({ value: p, label: t("policy." + p) }))
      }
    ),
    (thread.modes?.availableModes ?? []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      Select,
      {
        size: "sm",
        label: t("mode.label"),
        title: t("mode.hint"),
        value: thread.currentModeId ?? thread.mode ?? "",
        onChange: onPolicy.mode,
        options: thread.modes.availableModes.map((m) => ({ value: m.id, label: m.name }))
      }
    ),
    modelOpt !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      Select,
      {
        size: "sm",
        label: t("model.label"),
        value: thread.currentModel ?? modelOpt.currentValue ?? "",
        onChange: onPolicy.model,
        options: (modelOpt.options ?? []).map((o) => ({ value: o.value, label: o.name }))
      }
    )
  ] });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-composer", children: [
    archived && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", style: { marginBottom: 6 }, children: t("composer.archived") }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-composer-card", ref: cardRef, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "textarea",
        {
          className: "adeck-textarea",
          rows: 2,
          placeholder: t("composer.placeholder"),
          title: t("composer.hintFull"),
          value: draft ?? "",
          disabled: archived,
          onChange: (event) => {
            const value = event.target.value;
            onPolicy.draft(value);
            const match = /@([^\s@]*)$/.exec(value);
            if (match !== null) {
              const query = match[1];
              void onMention(query).then((result) => {
                setMention((current) => current === null || current.query === query ? { query, items: result?.files ?? [], index: 0 } : current);
              });
            } else setMention(null);
          },
          onPaste: (event) => {
            if ((event.clipboardData?.files ?? []).length > 0) {
              event.preventDefault();
              readFiles(event.clipboardData.files);
            }
          },
          onKeyDown: (event) => {
            if (mention !== null && mention.items.length > 0) {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setMention({ ...mention, index: (mention.index + 1) % mention.items.length });
                return;
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setMention({ ...mention, index: (mention.index - 1 + mention.items.length) % mention.items.length });
                return;
              }
              if (event.key === "Enter" || event.key === "Tab") {
                event.preventDefault();
                pickMention(mention.items[mention.index]);
                return;
              }
              if (event.key === "Escape") {
                setMention(null);
                return;
              }
            }
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit();
            }
          }
        }
      ),
      mention !== null && mention.items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-mention-pop", children: mention.items.map((path, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          className: "adeck-mention-item",
          "data-active": i === mention.index,
          onMouseDown: (event) => {
            event.preventDefault();
            pickMention(path);
          },
          children: path
        },
        path
      )) }),
      (attachments ?? []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-attach-row", children: attachments.map((att) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "adeck-attach-chip", title: att.path ?? att.name, children: [
        att.path !== void 0 ? "\u{1F4C4} " : "",
        att.name,
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { "aria-label": t("composer.removeAttach"), onClick: () => onRemoveAttach(att.name), children: "\xD7" })
      ] }, att.name)) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-composer-row", children: [
        narrow ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "adeck-composer-compact", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            import_dsh_client_ui_primitives.Button,
            {
              variant: "toolbar",
              size: "sm",
              "aria-expanded": metaOpen,
              title: t("composer.meta"),
              onClick: () => setMetaOpen(!metaOpen),
              icon: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: "12", height: "12", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", "aria-hidden": "true", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M3 5 h10 M3 8 h10 M3 11 h10" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "6", cy: "5", r: "1.4", fill: "currentColor" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "10", cy: "8", r: "1.4", fill: "currentColor" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "7", cy: "11", r: "1.4", fill: "currentColor" })
              ] }),
              children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-compact-label", children: t("policy." + thread.policy) + " \xB7 " + (modeName ?? t("mode.default")) + " \xB7 " + (thread.currentModel ?? "auto") })
            }
          ),
          metaOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-composer-pop", children: metaSelects })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-composer-meta", title: t("policy.label"), children: metaSelects }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          import_dsh_client_ui_primitives.Button,
          {
            variant: "ghost",
            size: "sm",
            "aria-label": t("composer.attach"),
            title: t("composer.attach"),
            onClick: () => fileRef.current?.click(),
            icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M13 7.5 l-5.5 5.5 a3 3 0 0 1 -4.2 -4.2 l6-6 a2 2 0 0 1 2.8 2.8 l-6 6 a1 1 0 0 1 -1.4 -1.4 l5.5-5.5" }) })
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            ref: fileRef,
            type: "file",
            accept: "image/png,image/jpeg,image/webp,image/gif,.txt,.md,.js,.ts,.jsx,.tsx,.json,.py,.go,.rs,.java,.sh,.yaml,.yml,.toml,.csv,.log",
            multiple: true,
            style: { display: "none" },
            onChange: (event) => {
              readFiles(event.target.files);
              event.target.value = "";
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-spacer" }),
        running ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", onClick: onCancel, icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "12", height: "12", viewBox: "0 0 16 16", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { x: "3", y: "3", width: "10", height: "10", rx: "2", fill: "currentColor" }) }), children: t("composer.cancel") }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "primary", size: "sm", disabled: archived || sending || (draft ?? "").trim() === "", onClick: submit, icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "12", height: "12", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 13 V3 M4 7 l4 -4 4 4" }) }), children: t("composer.send") })
      ] })
    ] })
  ] });
}
function FolderPicker({ initialPath, browse, onChange, t }) {
  const [current, setCurrent] = (0, import_react2.useState)(initialPath);
  const [data, setData] = (0, import_react2.useState)(null);
  const [showHidden, setShowHidden] = (0, import_react2.useState)(false);
  const [error, setError] = (0, import_react2.useState)(null);
  (0, import_react2.useEffect)(() => {
    let alive = true;
    setData(null);
    setError(null);
    void browse(current).then((result) => {
      if (!alive) return;
      if (result === null || result === void 0) setError(t("picker.failed"));
      else setData(result);
    });
    return () => {
      alive = false;
    };
  }, [current, browse, t]);
  const crumbRef = (0, import_react2.useRef)(null);
  (0, import_react2.useEffect)(() => {
    if (crumbRef.current !== null) crumbRef.current.scrollLeft = crumbRef.current.scrollWidth;
  }, [current]);
  const go = (path) => {
    setCurrent(path);
    onChange(path);
  };
  const segments = current.split("/").filter(Boolean);
  const dirs = (data?.dirs ?? []).filter((d) => showHidden || !d.hidden);
  const up = current.slice(0, current.lastIndexOf("/")) || "/";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-picker", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-picker-bar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", "aria-label": t("picker.up"), title: t("picker.up"), disabled: current === "/", onClick: () => go(up), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 13 V3 M4 7 l4 -4 4 4" }) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "adeck-picker-crumbs", ref: crumbRef, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: () => go("/"), children: "/" }),
        segments.map((seg, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 2 }, children: [
          i > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-sep", children: "/" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: () => go("/" + segments.slice(0, i + 1).join("/")), children: seg })
        ] }, i))
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "adeck-check", style: { marginLeft: "auto", flex: "none" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked: showHidden, onChange: (event) => setShowHidden(event.target.checked) }),
        t("picker.hidden")
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-picker-list", children: [
      error !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-error", children: error }),
      data === null && error === null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", children: t("picker.loading") }),
      data !== null && dirs.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", children: t("picker.empty") }),
      dirs.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { className: "adeck-picker-row", onClick: () => go(d.path), title: d.path, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M2 4.5 h4 l1.5 1.5 h6.5 v7 a1 1 0 0 1 -1 1 h-10 a1 1 0 0 1 -1 -1 z" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: d.name })
      ] }, d.path))
    ] })
  ] });
}
function WorkspaceDialog({ repos, threads, onClose, onAdd, onCreate, onRemove, browse, loadRepos, t }) {
  const [liveRepos, setLiveRepos] = (0, import_react2.useState)(repos);
  (0, import_react2.useEffect)(() => {
    let alive = true;
    const attempt = async (tries) => {
      for (let i = 0; i < tries && alive; i++) {
        try {
          const r = await fetch("/agent-deck/api/repos");
          const body = r.ok ? await r.json() : null;
          if (body !== null && Array.isArray(body.registered) && body.registered.length > 0) {
            setLiveRepos(body);
            return;
          }
        } catch {
        }
        await new Promise((res) => setTimeout(res, 1500));
      }
    };
    void attempt(6);
    return () => {
      alive = false;
    };
  }, []);
  const [dir, setDir] = (0, import_react2.useState)(() => {
    const first = repos?.registered?.[0]?.path;
    return first !== void 0 ? first.slice(0, first.lastIndexOf("/")) || "/" : "/";
  });
  const [name2, setName] = (0, import_react2.useState)("");
  const [gitInit, setGitInit] = (0, import_react2.useState)(true);
  const [error, setError] = (0, import_react2.useState)(null);
  const [busy, setBusy] = (0, import_react2.useState)(false);
  const [openReg, setOpenReg] = (0, import_react2.useState)(false);
  const [openDsh, setOpenDsh] = (0, import_react2.useState)(false);
  const [openBrowse, setOpenBrowse] = (0, import_react2.useState)(false);
  const pickRef = (0, import_react2.useRef)(null);
  const counts = /* @__PURE__ */ new Map();
  for (const thread of threads) counts.set(thread.repoPath, (counts.get(thread.repoPath) ?? 0) + 1);
  const derivedWs = [];
  for (const thread of threads ?? []) {
    if (typeof thread.repoPath === "string" && thread.repoPath !== "" && !derivedWs.some((r) => r.path === thread.repoPath)) {
      derivedWs.push({ path: thread.repoPath, name: thread.repoPath.split("/").filter(Boolean).pop() ?? thread.repoPath, isGit: thread.isGit });
    }
  }
  const wsList = (liveRepos?.registered ?? []).length > 0 ? liveRepos.registered : derivedWs;
  const add = async (path) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await onAdd(path);
    setBusy(false);
    if (result === null || result === void 0) setError(t("repos.addFailed"));
  };
  const create = async () => {
    if (name2.trim() === "" || busy) return;
    setBusy(true);
    setError(null);
    const result = await onCreate({ name: name2.trim(), parent: dir, gitInit });
    setBusy(false);
    if (result === null || result === void 0) setError(t("workspace.createFailed"));
    else setName("");
  };
  const onPicked = (event) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    const first = files[0];
    const absolute = first?.path;
    const relative = first?.webkitRelativePath ?? "";
    if (typeof absolute === "string" && absolute !== "" && relative !== "") {
      setDir(absolute.slice(0, absolute.length - relative.length).replace(/\/$/, "") || "/");
    } else if (files.length > 0) {
      setOpenBrowse(true);
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Modal, { open: true, onClose, title: t("workspace.title"), description: t("workspace.subtitle"), closeLabel: t("dialog.cancel"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-body", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "adeck-ws-card", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-ws-title", children: t("workspace.browse") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-hint", children: t("workspace.pickHint") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          import_dsh_client_ui_primitives.Button,
          {
            variant: "primary",
            size: "sm",
            onClick: () => pickRef.current?.click(),
            icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M2 4.5 h4 l1.5 1.5 h6.5 v7 a1 1 0 0 1 -1 1 h-10 a1 1 0 0 1 -1 -1 z" }) }),
            children: t("workspace.pick")
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { className: "adeck-ws-path", title: dir, children: dir }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", disabled: busy, onClick: () => void add(dir), children: t("workspace.addSelected") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { ref: pickRef, type: "file", multiple: true, style: { display: "none" }, ...{ webkitdirectory: "" }, onChange: onPicked }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "adeck-linklike", onClick: () => setOpenBrowse(!openBrowse), children: openBrowse ? t("workspace.hideBrowse") : t("workspace.showBrowse") }),
      openBrowse && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderPicker, { initialPath: dir, browse, onChange: setDir, t })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "adeck-ws-card", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-ws-title", children: t("workspace.create") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-hint", children: t("workspace.createHint") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-create", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            className: "adeck-input",
            placeholder: t("workspace.namePlaceholder"),
            value: name2,
            onChange: (event) => setName(event.target.value),
            onKeyDown: (event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void create();
              }
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "adeck-check", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked: gitInit, onChange: (event) => setGitInit(event.target.checked) }),
          t("workspace.gitInit")
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", disabled: busy || name2.trim() === "", onClick: () => void create(), children: t("workspace.createBtn") })
      ] })
    ] }),
    error !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-error", children: error }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      import_dsh_client_ui_primitives.DisclosureRow,
      {
        icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", children: wsList.length }),
        title: t("repos.registered"),
        open: openReg,
        expandable: true,
        onToggle: () => setOpenReg(!openReg),
        children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-list", children: [
          wsList.map((repo) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row-main", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-ws-name", children: repo.name }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { className: "adeck-ws-row-path", title: repo.path, children: repo.path })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row-side", children: [
              repo.isGit === false && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", "data-tone": "warn", children: t("repos.nonGit") }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "adeck-chip", children: [
                counts.get(repo.path) ?? 0,
                " ",
                t("threads.turns")
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", className: "adeck-ws-remove", "aria-label": t("workspace.remove"), title: t("workspace.remove"), onClick: () => void onRemove(repo.path), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M3 4.5 h10 M6.5 4.5 V3 h3 v1.5 M4.5 4.5 l.7 8.5 h5.6 l.7 -8.5 M6.5 7 v4 M9.5 7 v4" }) }) })
            ] })
          ] }, repo.path)),
          wsList.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", children: t("repos.none") })
        ] })
      }
    ),
    (liveRepos?.suggestions ?? []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      import_dsh_client_ui_primitives.DisclosureRow,
      {
        icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", children: (liveRepos?.suggestions ?? []).length }),
        title: t("repos.fromDsh"),
        open: openDsh,
        expandable: true,
        onToggle: () => setOpenDsh(!openDsh),
        children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-ws-chips", children: (liveRepos?.suggestions ?? []).map((path) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { className: "adeck-ws-chip", title: path, onClick: () => void add(path), children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M2 4.5 h4 l1.5 1.5 h6.5 v7 a1 1 0 0 1 -1 1 h-10 a1 1 0 0 1 -1 -1 z" }) }),
          path.split("/").filter(Boolean).pop() ?? path
        ] }, path)) })
      }
    )
  ] }) });
}
function DshSessionsDialog({ sessions, query, onQuery, onClose, onPick, t }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_dsh_client_ui_primitives.Modal, { open: true, onClose, title: t("dsh.title"), description: t("dsh.subtitle"), closeLabel: t("dialog.cancel"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "input",
      {
        className: "adeck-input",
        autoFocus: true,
        placeholder: t("dsh.search"),
        value: query,
        onChange: (event) => onQuery(event.target.value)
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-list", style: { marginTop: 10 }, children: [
      (sessions ?? []).map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row", style: { cursor: "pointer" }, onClick: () => onPick(s), children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row-main", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-ws-name", children: s.title ?? s.id }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { className: "adeck-ws-row-path", title: s.cwd ?? "", children: s.cwd ?? "" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row-side", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "adeck-chip", children: [
            s.turns ?? 0,
            " ",
            t("threads.turns")
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", onClick: (event) => {
            event.stopPropagation();
            onPick(s);
          }, children: t("dsh.pick") })
        ] })
      ] }, s.id)),
      (sessions ?? []).length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", children: t("dsh.empty") })
    ] })
  ] });
}
function InstallDialog({ catalog, busyId, log, onClose, onInstall, onUninstall, t }) {
  const [scope, setScope] = (0, import_react2.useState)("local");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_dsh_client_ui_primitives.Modal, { open: true, onClose, title: t("install.title"), description: t("install.subtitle"), closeLabel: t("dialog.cancel"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-git-row", style: { marginBottom: 8 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-hint", children: t("install.scope") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "adeck-check", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "radio", name: "install-scope", checked: scope === "local", onChange: () => setScope("local") }),
        t("install.localScope")
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "adeck-check", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "radio", name: "install-scope", checked: scope === "global", onChange: () => setScope("global") }),
        t("install.globalScope")
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-install-list", children: (Array.isArray(catalog) ? catalog : []).map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-install-card", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-install-main", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-ws-name", children: a.name }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-hint", children: a.desc }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { className: "adeck-ws-row-path", children: a.pkg })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row-side", children: [
        a.experimental && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", "data-tone": "warn", children: t("install.experimental") }),
        a.localInstalled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", children: t("install.local") }),
        a.systemInstalled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", children: t("install.global") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", "data-tone": a.available ? "ok" : "warn", children: a.available ? t("install.ready") : t("install.missing") }),
        a.localInstalled || a.systemInstalled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", disabled: busyId === a.id, onClick: () => onUninstall(a.id, a.localInstalled ? "local" : "global"), children: t("install.uninstall") }) : a.manual ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { className: "adeck-inline-link", href: a.home, target: "_blank", rel: "noreferrer", children: t("install.official") }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "primary", size: "sm", disabled: busyId === a.id, onClick: () => onInstall(a.id, scope), children: busyId === a.id ? t("install.busy") : t("install.install") })
      ] })
    ] }, a.id)) }),
    log !== null && log !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "adeck-pre adeck-install-log", children: log })
  ] });
}
function maskSecrets(text) {
  return text.replace(/("(?:[^"]*(?:TOKEN|KEY|SECRET|PASSWORD|PASSWD|CREDENTIAL)[^"]*)"\s*:\s*)"((?:[^"\\]|\\.)*)"/gi, (m, k) => k + '"\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"').replace(/^((?:[A-Z0-9_]*(?:TOKEN|KEY|SECRET|PASSWORD|PASSWD|CREDENTIAL)[A-Z0-9_]*)\s*=\s*)(.+)$/gim, (m, k) => k + "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022");
}
function AgentConfigDialog({ agents, initialAgent, onClose, loadConfigs, readConfig, saveConfig, restoreConfig, copyPath, t }) {
  const [agentId, setAgentId] = (0, import_react2.useState)(initialAgent ?? agents[0]?.id ?? "claude");
  const [configs, setConfigs] = (0, import_react2.useState)(null);
  const [editing, setEditing] = (0, import_react2.useState)(null);
  const [busy, setBusy] = (0, import_react2.useState)(false);
  const [error, setError] = (0, import_react2.useState)(null);
  (0, import_react2.useEffect)(() => {
    let alive = true;
    setConfigs(null);
    setEditing(null);
    setError(null);
    void loadConfigs(agentId).then((result) => {
      if (alive) setConfigs(result?.configs ?? []);
    });
    return () => {
      alive = false;
    };
  }, [agentId, loadConfigs]);
  const startEdit = async (path) => {
    setBusy(true);
    setError(null);
    const result = await readConfig(agentId, path);
    setBusy(false);
    if (result === null || result === void 0) setError(t("config.readFailed"));
    else setEditing({ path, content: maskSecrets(result.content), original: result.content, revealed: false });
  };
  const save = async () => {
    if (editing === null || busy || !editing.revealed) return;
    if (/\.json$/.test(editing.path)) {
      try {
        JSON.parse(editing.content);
      } catch {
        setError(t("config.invalidJson"));
        return;
      }
    }
    setBusy(true);
    setError(null);
    const result = await saveConfig(agentId, editing.path, editing.content);
    setBusy(false);
    if (result === null || result === void 0) setError(t("config.saveFailed"));
    else {
      setEditing({ ...editing, original: editing.content });
      void loadConfigs(agentId).then((result2) => setConfigs(result2?.configs ?? []));
    }
  };
  const restore = async () => {
    if (editing === null || busy) return;
    setBusy(true);
    const result = await restoreConfig(agentId, editing.path);
    setBusy(false);
    if (result !== null && result !== void 0) {
      const fresh = await readConfig(agentId, editing.path);
      if (fresh !== null && fresh !== void 0) setEditing({ path: editing.path, content: editing.revealed ? fresh.content : maskSecrets(fresh.content), original: fresh.content, revealed: editing.revealed });
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_dsh_client_ui_primitives.Modal, { open: true, onClose, title: t("config.title"), description: t("config.subtitle"), closeLabel: t("dialog.cancel"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "Agent" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, { label: t("agentconfig.agent"), value: agentId, onChange: setAgentId, options: agents.map((a) => ({ value: a.id, label: a.name })) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-list", style: { marginTop: 10 }, children: [
      (configs ?? []).map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "div",
        {
          className: "adeck-ws-row",
          style: { cursor: c.exists ? "pointer" : "default" },
          onClick: () => {
            if (c.exists && !busy) void startEdit(c.path);
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row-main", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-ws-name", children: c.label }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { className: "adeck-ws-row-path", title: c.path, children: c.path })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row-side", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", "data-tone": c.exists ? "ok" : "warn", children: c.exists ? t("config.exists") : t("config.missing") }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", disabled: busy || !c.exists, onClick: (event) => {
                event.stopPropagation();
                void startEdit(c.path);
              }, children: t("config.edit") }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: (event) => {
                event.stopPropagation();
                copyPath(c.path);
              }, children: t("config.copy") })
            ] })
          ]
        },
        c.path
      )),
      configs !== null && configs.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", children: t("config.none") })
    ] }),
    error !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-error", children: error }),
    editing !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-config-editor", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-ws-title", children: editing.path }),
        editing.content !== editing.original && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", "data-tone": "warn", children: t("config.dirty") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "textarea",
        {
          className: "adeck-textarea adeck-config-textarea",
          rows: 14,
          value: editing.content,
          onChange: (event) => setEditing({ ...editing, content: event.target.value })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-git-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: () => setEditing({ ...editing, content: editing.revealed ? maskSecrets(editing.original) : editing.original, revealed: !editing.revealed }), children: editing.revealed ? t("config.hideSecrets") : t("config.showSecrets") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "primary", size: "sm", disabled: busy || !editing.revealed || editing.content === editing.original, title: editing.revealed ? void 0 : t("config.revealToSave"), onClick: () => void save(), children: t("config.save") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", disabled: busy, onClick: () => void restore(), children: t("config.restore") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: () => setEditing(null), children: t("dialog.cancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-hint", children: t("config.backupHint") })
      ] })
    ] })
  ] });
}
function CommandPalette({ threads, actions, onClose, onThread, t }) {
  const [query, setQuery] = (0, import_react2.useState)("");
  const [index, setIndex] = (0, import_react2.useState)(0);
  const q = query.trim().toLowerCase();
  const items = [
    ...actions.filter((a) => a.label.toLowerCase().includes(q)).map((a) => ({ kind: "action", id: a.id, label: a.label, run: a.run })),
    ...threads.filter((th) => th.title.toLowerCase().includes(q)).slice(0, 8).map((th) => ({ kind: "thread", id: th.id, label: th.title, run: () => onThread(th.id) }))
  ];
  const active = items[Math.min(index, Math.max(items.length - 1, 0))];
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_dsh_client_ui_primitives.Modal, { open: true, onClose, title: t("palette.title"), closeLabel: t("dialog.cancel"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "input",
      {
        className: "adeck-input",
        autoFocus: true,
        placeholder: t("palette.placeholder"),
        value: query,
        onChange: (event) => {
          setQuery(event.target.value);
          setIndex(0);
        },
        onKeyDown: (event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setIndex((i) => Math.min(i + 1, items.length - 1));
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setIndex((i) => Math.max(i - 1, 0));
          } else if (event.key === "Enter" && active !== void 0) {
            event.preventDefault();
            active.run();
            onClose();
          }
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-palette-list", children: [
      items.map((item, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          className: "adeck-palette-item",
          "data-active": i === index,
          onMouseEnter: () => setIndex(i),
          onClick: () => {
            item.run();
            onClose();
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", children: item.kind === "action" ? t("palette.action") : t("palette.thread") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: item.label })
          ]
        },
        item.kind + item.id
      )),
      items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", children: t("palette.empty") })
    ] })
  ] });
}
function SplitDiff({ lines, t }) {
  const marks = useWordMarks(lines);
  let oldNum = 0;
  let newNum = 0;
  const rows = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.kind === "hunk") {
      const m = line.text.match(/@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
      if (m !== null) {
        oldNum = Number(m[1]);
        newNum = Number(m[2]);
      }
      rows.push({ hunk: line.text });
      i++;
      continue;
    }
    if (line.kind === "del") {
      let dEnd = i;
      while (dEnd < lines.length && lines[dEnd].kind === "del") dEnd++;
      let aEnd = dEnd;
      while (aEnd < lines.length && lines[aEnd].kind === "add") aEnd++;
      const n = Math.max(dEnd - i, aEnd - dEnd);
      for (let p = 0; p < n; p++) {
        const dl = i + p < dEnd ? lines[i + p] : null;
        const al = dEnd + p < aEnd ? lines[dEnd + p] : null;
        rows.push({ old: dl, nw: al, oldNum: dl !== null ? oldNum++ : null, newNum: al !== null ? newNum++ : null, mo: marks.get(i + p), mn: marks.get(dEnd + p) });
      }
      i = aEnd;
      continue;
    }
    if (line.kind === "add") {
      rows.push({ old: null, nw: line, oldNum: null, newNum: newNum++, mn: marks.get(i) });
      i++;
      continue;
    }
    rows.push({ old: line, nw: line, oldNum: oldNum++, newNum: newNum++, ctx: true });
    i++;
  }
  const cell = (line, num, marksArr, side) => {
    if (line === null || line === void 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-diff-line", "data-kind": "empty", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-diff-num" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-diff-text" })
    ] });
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-diff-line", "data-kind": line.kind, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-diff-num", children: num ?? "" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-diff-text", children: marksArr !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        line.text[0],
        marksArr.map((tok, ti) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: tok.mark ? side === "old" ? "adeck-word-del" : "adeck-word-add" : void 0, children: tok.text }, ti))
      ] }) : line.text })
    ] });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-split", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-split-col", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-split-head", children: "old" }),
      rows.map((r, ri) => r.hunk !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-diff-line", "data-kind": "hunk", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-diff-num" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-diff-text", children: r.hunk })
      ] }, ri) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: cell(r.old, r.oldNum, r.mo, "old") }, ri))
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-split-col", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-split-head", children: "new" }),
      rows.map((r, ri) => r.hunk !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-diff-line", "data-kind": "hunk", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-diff-num" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-diff-text", children: r.hunk })
      ] }, ri) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: cell(r.nw, r.newNum, r.mn, "new") }, ri))
    ] })
  ] });
}
function TerminalPanel({ text, running, error, onWrite, onKill, onClear, t }) {
  const [input, setInput] = (0, import_react2.useState)("");
  const preRef = (0, import_react2.useRef)(null);
  (0, import_react2.useEffect)(() => {
    const node = preRef.current;
    if (node !== null) node.scrollTop = node.scrollHeight;
  }, [text]);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-term", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "adeck-term-pre", ref: preRef, children: text === "" ? t("term.empty") : text }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", { className: "adeck-term-row", onSubmit: (event) => {
      event.preventDefault();
      if (input.trim() !== "") {
        onWrite(input);
        setInput("");
      }
    }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input adeck-term-input", autoFocus: true, placeholder: t("term.placeholder"), value: input, onChange: (event) => setInput(event.target.value) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "primary", size: "sm", type: "submit", children: t("term.run") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-git-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: onClear, children: t("term.clear") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", onClick: onKill, children: t("term.kill") }),
      error === true ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", "data-tone": "warn", children: t("term.error") }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-hint", children: running ? "running" : "idle" })
    ] })
  ] });
}
function BranchBar({ branch, onSwitch, t }) {
  const [sel, setSel] = (0, import_react2.useState)("");
  const [creating, setCreating] = (0, import_react2.useState)(false);
  const [name2, setName] = (0, import_react2.useState)("");
  if (branch === null || branch === void 0 || branch.current === null) return null;
  const current = sel === "" ? branch.current : sel;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-branch-bar", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", title: t("branch.label"), children: branch.current }),
    !creating && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, { size: "sm", width: 130, label: t("branch.label"), value: current, onChange: setSel, options: (branch.branches ?? []).map((b) => ({ value: b, label: b })) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", disabled: current === branch.current, onClick: () => onSwitch(current, false), children: t("branch.switch") })
    ] }),
    creating && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input", style: { width: 130 }, placeholder: t("branch.create"), value: name2, onChange: (event) => setName(event.target.value) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "primary", size: "sm", disabled: name2.trim() === "", onClick: () => {
        onSwitch(name2.trim(), true);
        setCreating(false);
        setName("");
      }, children: t("branch.create") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: () => setCreating(!creating), children: creating ? t("dialog.cancel") : t("branch.create") })
  ] });
}
function RemoteDialog({ connections, onClose, onAdd, onRemove, onExec, onBrowse, t }) {
  const [form, setForm] = (0, import_react2.useState)({ name: "", host: "", port: "22", user: "", keyPath: "" });
  const [sel, setSel] = (0, import_react2.useState)("");
  const [cmd, setCmd] = (0, import_react2.useState)("");
  const [out, setOut] = (0, import_react2.useState)(null);
  const valid = form.name !== "" && form.host !== "";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_dsh_client_ui_primitives.Modal, { open: true, onClose, title: t("remote.title"), description: t("remote.subtitle"), closeLabel: t("dialog.cancel"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-list", children: [
      (connections ?? []).map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row-main", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-ws-name", children: c.name }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("code", { className: "adeck-ws-row-path", children: [
            c.user,
            "@",
            c.host,
            ":",
            c.port
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row-side", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: () => setSel(c.id), children: t("remote.use") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", onClick: () => onRemove(c.id), children: t("remote.remove") })
        ] })
      ] }, c.id)),
      (connections ?? []).length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", children: t("remote.empty") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-git-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input", placeholder: t("remote.name"), value: form.name, onChange: (e) => setForm({ ...form, name: e.target.value }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input", placeholder: t("remote.host"), value: form.host, onChange: (e) => setForm({ ...form, host: e.target.value }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input", placeholder: "22", value: form.port, onChange: (e) => setForm({ ...form, port: e.target.value }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-git-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input", placeholder: t("remote.user"), value: form.user, onChange: (e) => setForm({ ...form, user: e.target.value }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input", placeholder: t("remote.keyPath"), value: form.keyPath, onChange: (e) => setForm({ ...form, keyPath: e.target.value }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "primary", size: "sm", disabled: !valid, onClick: async () => {
        await onAdd({ ...form, port: Number(form.port) || 22 });
        setForm({ name: "", host: "", port: "22", user: "", keyPath: "" });
      }, children: t("remote.add") })
    ] }),
    sel !== "" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-term-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input adeck-term-input", placeholder: t("remote.command"), value: cmd, onChange: (e) => setCmd(e.target.value) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "primary", size: "sm", disabled: cmd === "", onClick: async () => setOut(await onExec(sel, cmd)), children: t("remote.run") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", onClick: async () => setOut((await onBrowse(sel, ".")).join("\n")), children: t("remote.browse") })
      ] }),
      out !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "adeck-pre adeck-install-log", children: String(out).slice(0, 3e3) })
    ] })
  ] });
}
function IssuesDialog({ servers, onClose, onTools, onCall, onSeed, t }) {
  const [server, setServer] = (0, import_react2.useState)("");
  const [tools, setTools] = (0, import_react2.useState)([]);
  const [tool, setTool] = (0, import_react2.useState)("");
  const [query, setQuery] = (0, import_react2.useState)("");
  const [results, setResults] = (0, import_react2.useState)(null);
  const configured = (servers ?? []).filter((s) => s.configured === true);
  (0, import_react2.useEffect)(() => {
    if (server === "") return;
    let alive = true;
    void onTools(server).then((list) => {
      if (alive) {
        setTools(list);
        setTool(list[0]?.name ?? "");
      }
    });
    return () => {
      alive = false;
    };
  }, [server, onTools]);
  const textOf = (r) => (r?.content ?? []).map((c) => c.text ?? "").join("\n");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_dsh_client_ui_primitives.Modal, { open: true, onClose, title: t("issues.title"), description: t("issues.subtitle"), closeLabel: t("dialog.cancel"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: t("issues.server") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, { label: t("issues.server"), value: server, onChange: setServer, options: [{ value: "", label: t("issues.pick") }, ...configured.map((s) => ({ value: s.name, label: s.name }))] })
    ] }),
    configured.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", children: t("issues.none") }),
    server !== "" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: t("issues.tool") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, { label: t("issues.tool"), value: tool, onChange: setTool, options: tools.map((x) => ({ value: x.name, label: x.name })) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-term-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input adeck-term-input", placeholder: t("issues.query"), value: query, onChange: (event) => setQuery(event.target.value) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "primary", size: "sm", disabled: tool === "", onClick: async () => setResults(await onCall(server, tool, { query })), children: t("issues.fetch") })
      ] }),
      results !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "adeck-pre adeck-install-log", children: textOf(results).slice(0, 1500) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", onClick: () => onSeed(server + " / " + tool + "\n" + textOf(results).slice(0, 1200)), children: t("issues.seed") })
      ] })
    ] })
  ] });
}
function CredentialsDialog({ onClose, onDescribe, onResolve, onSet, onUnset, t }) {
  const [ref, setRef] = (0, import_react2.useState)("");
  const [value, setValue] = (0, import_react2.useState)("");
  const [info, setInfo] = (0, import_react2.useState)(null);
  const valid = /^[\w.-]{1,80}$/.test(ref);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_dsh_client_ui_primitives.Modal, { open: true, onClose, title: t("cred.title"), description: t("cred.subtitle"), closeLabel: t("dialog.cancel"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: t("cred.ref") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input", placeholder: "ANTHROPIC_API_KEY", value: ref, onChange: (event) => {
        setRef(event.target.value);
        setInfo(null);
      } })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: t("cred.value") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input", type: "password", value, onChange: (event) => setValue(event.target.value) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-git-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "primary", size: "sm", disabled: !valid || value === "", onClick: () => void onSet(ref, value), children: t("cred.set") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", disabled: !valid, onClick: () => void onUnset(ref), children: t("cred.unset") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", disabled: !valid, onClick: async () => setInfo({ describe: await onDescribe(ref), resolve: await onResolve(ref) }), children: t("cred.inspect") })
    ] }),
    info !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "adeck-pre adeck-install-log", children: JSON.stringify(info, null, 1) })
  ] });
}
function McpDialog({ servers, onClose, onRestart, onProbe, t }) {
  const [probeResult, setProbeResult] = (0, import_react2.useState)(null);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_dsh_client_ui_primitives.Modal, { open: true, onClose, title: t("mcp.title"), description: t("mcp.subtitle"), closeLabel: t("dialog.cancel"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-list", children: [
      (servers ?? []).map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row-main", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-ws-name", children: s.name }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { className: "adeck-ws-row-path", children: s.configured ? t("mcp.configured") : t("mcp.runtime") })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-ws-row-side", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", "data-tone": s.status?.state === "connected" ? "ok" : "warn", children: s.status?.state ?? "unknown" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: async () => setProbeResult(await onProbe(s.name)), children: t("mcp.probe") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", onClick: () => onRestart(s.name), children: t("mcp.restart") })
        ] })
      ] }, s.name)),
      (servers ?? []).length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", children: t("mcp.empty") })
    ] }),
    probeResult !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { className: "adeck-pre adeck-install-log", children: JSON.stringify(probeResult, null, 1).slice(0, 1200) })
  ] });
}
function KeybindingsDialog({ keymap, defaults, onRebind, onReset, onClose, t }) {
  const [capturing, setCapturing] = (0, import_react2.useState)(null);
  (0, import_react2.useEffect)(() => {
    if (capturing === null) return;
    const onKey = (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === "Escape") {
        setCapturing(null);
        return;
      }
      const mods = [];
      if (event.metaKey) mods.push("Cmd");
      if (event.ctrlKey) mods.push("Ctrl");
      if (event.altKey) mods.push("Alt");
      if (event.shiftKey) mods.push("Shift");
      const key = event.key.length === 1 ? event.key.toUpperCase() : event.key;
      onRebind(capturing, [...mods, key].join("+"));
      setCapturing(null);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [capturing, onRebind]);
  const ids = ["palette", "newThread", "toggleRight", "toggleLeft", "term", "archiveThread", "deleteThread"];
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    import_dsh_client_ui_primitives.Modal,
    {
      open: true,
      onClose,
      title: t("keys.title"),
      description: t("keys.subtitle"),
      closeLabel: t("dialog.cancel"),
      footer: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: onReset, children: t("keys.reset") }),
      children: ids.map((id) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-keys-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("keys." + id) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", className: "adeck-keys-combo", onClick: () => setCapturing(id), children: capturing === id ? t("keys.press") : keymap[id] ?? defaults[id] })
      ] }, id))
    }
  );
}
function ChangesPanel({ thread, diff, loading, pr, onRefresh, onCommit, onPush, onPr, onRange, onRollback, busy, t, view, onView, branch, onBranch }) {
  const [confirmRollback, setConfirmRollback] = (0, import_react2.useState)(false);
  const [file, setFile] = (0, import_react2.useState)(null);
  const [message, setMessage] = (0, import_react2.useState)("");
  const [prOpen, setPrOpen] = (0, import_react2.useState)(false);
  const [prTitle, setPrTitle] = (0, import_react2.useState)(thread.title);
  const [prBody, setPrBody] = (0, import_react2.useState)("");
  const [prBase, setPrBase] = (0, import_react2.useState)("");
  const [prDraft, setPrDraft] = (0, import_react2.useState)(false);
  const files = (0, import_react2.useMemo)(() => diff !== void 0 ? splitPatch(diff.patch) : [], [diff]);
  const selected = files.find((f) => f.path === file) ?? files[0] ?? null;
  const untracked = diff?.untracked ?? [];
  const total = (diff?.files.length ?? 0) + untracked.length;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-right-body", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-panel-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "adeck-section-title", children: [
        t("diff.title"),
        total > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-count", children: total })
      ] }),
      (diff?.turns ?? []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        Select,
        {
          size: "sm",
          width: 110,
          style: { flex: "none" },
          label: t("diff.rangeWhole"),
          value: diff?.range ? String(diff.range.to) : "",
          onChange: (v) => onRange(v === "" ? null : { to: Number(v), from: Number(v) > 1 ? Number(v) - 1 : null }),
          options: [{ value: "", label: t("diff.rangeWhole") }, ...diff.turns.map((turn) => ({ value: String(turn), label: t("diff.rangeTurn") + " " + turn }))]
        }
      ),
      diff?.range != null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", onClick: () => setConfirmRollback(true), children: t("rollback.button") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: onRefresh, disabled: loading, children: t("diff.refresh") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: () => onView(view === "split" ? "unified" : "split"), children: view === "split" ? t("diff.unified") : t("diff.split") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BranchBar, { branch, onSwitch: onBranch, t })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      import_dsh_client_ui_primitives.Modal,
      {
        open: confirmRollback,
        onClose: () => setConfirmRollback(false),
        title: t("rollback.title"),
        tone: "warning",
        closeLabel: t("dialog.cancel"),
        footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: () => setConfirmRollback(false), children: t("dialog.cancel") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "primary", size: "sm", onClick: () => {
            setConfirmRollback(false);
            onRollback(diff.range.to);
          }, children: t("rollback.confirm") })
        ] }),
        children: t("rollback.body")
      }
    ),
    loading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", children: t("diff.loading") }),
    !loading && diff === void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", children: t("diff.notLoaded") }),
    !loading && diff?.notGit === true && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", style: { padding: "10px 4px" }, children: t("diff.notGit") }),
    !loading && diff !== void 0 && total === 0 && diff.notGit !== true && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-system-row", style: { flexDirection: "column", alignItems: "center", gap: 8, padding: "18px 0" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: "40", height: "32", viewBox: "0 0 40 32", fill: "none", stroke: "var(--dsw-alias-label-tertiary)", strokeWidth: "1.5", "aria-hidden": "true", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M10 6 v14 M10 20 a6 6 0 0 0 6 6 h8", strokeLinecap: "round" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "10", cy: "5", r: "3" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "28", cy: "26", r: "3" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M24 10 h8 M28 6 v8", strokeLinecap: "round", opacity: "0.6" })
      ] }),
      t("diff.empty")
    ] }),
    diff !== void 0 && diff.files.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-file-row", "data-active": selected?.path === entry.path, onClick: () => setFile(entry.path), children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.FileTypeIcon, { path: entry.path, size: 14 }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-file-path", children: entry.path }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "adeck-file-stat", children: [
        entry.additions !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "adeck-add", children: [
          "+",
          entry.additions,
          " "
        ] }),
        entry.deletions !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "adeck-del", children: [
          "-",
          entry.deletions
        ] })
      ] })
    ] }, entry.path)),
    untracked.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-file-row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.FileTypeIcon, { path: entry.path, size: 14 }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-file-path", children: entry.path }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", "data-tone": "warn", children: t("diff.untracked") })
    ] }, "u" + entry.path)),
    selected !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-diffview-head", style: { position: "static", borderRadius: "var(--dsw-radius-sm)" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: selected.path }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CopyMsg, { text: selected.path, t })
      ] }),
      view === "split" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SplitDiff, { lines: selected.lines, t }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DiffLines, { lines: selected.lines, t })
    ] }),
    diff?.truncated && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-system-row", children: t("diff.truncated") }),
    pr != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-pr-card", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
        t("git.prExists"),
        " \xB7 ",
        pr.state
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { className: "adeck-pr-link", href: pr.url, target: "_blank", rel: "noreferrer", children: pr.title })
    ] }),
    !diff?.notGit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-git-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input", placeholder: t("git.commitPlaceholder"), value: message, onChange: (event) => setMessage(event.target.value) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-git-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", disabled: busy.commit, onClick: async () => {
          const r = await onCommit(message);
          if (r?.ok) setMessage("");
        }, children: t("git.commit") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", disabled: busy.push, onClick: onPush, children: t("git.push") })
      ] }),
      !prOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: () => setPrOpen(true), children: t("git.pr") }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input", placeholder: t("git.prTitle"), value: prTitle, onChange: (event) => setPrTitle(event.target.value) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { className: "adeck-textarea", placeholder: t("git.prBody"), value: prBody, onChange: (event) => setPrBody(event.target.value) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-git-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input", placeholder: t("git.prBase"), value: prBase, onChange: (event) => setPrBase(event.target.value) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "adeck-check", style: { flex: "none" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked: prDraft, onChange: (event) => setPrDraft(event.target.checked) }),
            t("git.prDraft")
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-git-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "primary", size: "sm", disabled: busy.pr, onClick: async () => {
            const r = await onPr({ title: prTitle, body: prBody, base: prBase || void 0, draft: prDraft });
            if (r) setPrOpen(false);
          }, children: t("git.prCreate") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: () => setPrOpen(false), children: t("common.close") })
        ] })
      ] })
    ] })
  ] });
}
function InfoPanel({ thread, agents, onPolicy, onArchive, onUnarchive, onRemove, onHandoff, t }) {
  const rows = [
    [t("info.agent"), (thread.agentInfo?.name ?? thread.agentId) + (thread.agentInfo?.version ? " " + thread.agentInfo.version : ""), true],
    [t("info.repo"), thread.repoPath, false],
    [t("info.mode"), thread.currentModeId ?? thread.mode ?? "\u2014", false],
    [t("info.model"), thread.currentModel ?? "\u2014", false],
    [t("info.branch"), thread.worktree?.branch ?? "\u2014", false],
    [t("info.worktree"), thread.worktree?.path ?? t("info.none"), false],
    [t("info.base"), thread.worktree?.base ?? t("info.none"), false],
    [t("info.session"), thread.remoteSessionId ?? t("info.none"), false],
    [t("info.created"), new Date(thread.createdAt).toLocaleString(), true],
    [t("info.turns"), String(thread.turnCount), true],
    [t("info.stopReason"), thread.lastStopReason ?? t("info.none"), true]
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-right-body", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dl", { className: "adeck-info-grid", children: rows.map(([key, value, plain]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FragmentRow, { label: key, value, plain }, key)) }),
    thread.lastError !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-error-row", children: [
      t("info.lastError"),
      ": ",
      thread.lastError
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: t("policy.label") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-seg", children: ["ask", "allow", "reject"].map((policy) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { "data-active": thread.policy === policy, onClick: () => onPolicy(policy), children: t("policy." + policy) }, policy)) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-git-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", onClick: onHandoff, children: t("thread.handoff") }),
      thread.status === "archived" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: onUnarchive, children: t("thread.unarchive") }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", size: "sm", onClick: onArchive, children: t("thread.archive") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", onClick: onRemove, children: t("thread.remove") })
    ] })
  ] });
}
function FragmentRow({ label, value, plain }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: label }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { className: plain ? "adeck-plain" : void 0, children: value })
  ] });
}
function NewThreadDialog({ repos, agents, threads, initialRepo, initialTask, onClose, onCreate, onAddRepo, loadBranches, loadRepos, t }) {
  const [liveRepos, setLiveRepos] = (0, import_react2.useState)(repos);
  (0, import_react2.useEffect)(() => {
    let alive = true;
    const attempt = async (tries) => {
      for (let i = 0; i < tries && alive; i++) {
        try {
          const r = await fetch("/agent-deck/api/repos");
          const body = r.ok ? await r.json() : null;
          if (body !== null && Array.isArray(body.registered) && body.registered.length > 0) {
            setLiveRepos(body);
            return;
          }
        } catch {
        }
        await new Promise((res) => setTimeout(res, 1500));
      }
    };
    void attempt(6);
    return () => {
      alive = false;
    };
  }, []);
  const initialRepoPath = typeof initialRepo === "string" ? initialRepo : initialRepo?.path ?? "";
  const [repoPath, setRepoPath] = (0, import_react2.useState)(initialRepoPath !== "" ? initialRepoPath : repos.registered[0]?.path ?? "");
  const [newRepo, setNewRepo] = (0, import_react2.useState)("");
  (0, import_react2.useEffect)(() => {
    if (repoPath === "" && repoList[0] !== void 0) setRepoPath(repoList[0].path);
  }, [liveRepos, repoPath, threads]);
  const [agentId, setAgentId] = (0, import_react2.useState)(agents.find((a) => a.available)?.id ?? agents[0]?.id ?? "");
  const [task, setTask] = (0, import_react2.useState)(initialTask ?? "");
  const [title, setTitle] = (0, import_react2.useState)("");
  const [worktree, setWorktree] = (0, import_react2.useState)(true);
  const snapRepos = typeof window !== "undefined" && window.__adeck !== void 0 ? window.__adeck.getSnapshot() : null;
  const effThreads = (threads ?? []).length > 0 ? threads : snapRepos?.threads ?? [];
  const derivedRepos = [];
  for (const th of effThreads) {
    if (typeof th.repoPath === "string" && th.repoPath !== "" && !derivedRepos.some((r) => r.path === th.repoPath)) {
      derivedRepos.push({ path: th.repoPath, name: th.repoPath.split("/").filter(Boolean).pop() ?? th.repoPath, isGit: th.isGit });
    }
  }
  const repoList = (liveRepos?.registered ?? []).length > 0 ? liveRepos.registered : (snapRepos?.repos?.registered ?? []).length > 0 ? snapRepos.repos.registered : derivedRepos;
  const effectiveRepo = typeof repoPath === "string" && repoPath !== "" ? repoPath : repoList[0]?.path ?? "";
  const selectedRepo = repoList.find((r) => r.path === effectiveRepo);
  const nonGit = selectedRepo?.isGit === false;
  const dataLens = repoList.length + "/" + (threads ?? []).length + "/" + (liveRepos?.registered ?? []).length + "/" + (snapRepos?.repos?.registered ?? []).length + "/" + (snapRepos?.threads ?? []).length;
  const [base, setBase] = (0, import_react2.useState)("");
  const [branches, setBranches] = (0, import_react2.useState)(null);
  const [policy, setPolicy] = (0, import_react2.useState)("ask");
  const [mode, setMode] = (0, import_react2.useState)("");
  const [error, setError] = (0, import_react2.useState)(null);
  const [creating, setCreating] = (0, import_react2.useState)(false);
  const agentModes = agents.find((a) => a.id === agentId)?.modes ?? (threads ?? []).find((th) => th.agentId === agentId && th.modes != null)?.modes ?? null;
  (0, import_react2.useEffect)(() => {
    setBase("");
  }, [effectiveRepo]);
  (0, import_react2.useEffect)(() => {
    setMode("");
  }, [agentId]);
  (0, import_react2.useEffect)(() => {
    if (effectiveRepo === "" || !worktree) {
      setBranches(null);
      return;
    }
    let alive = true;
    loadBranches(effectiveRepo).then((result) => {
      if (alive && result.ok) setBranches(result.body);
    });
    return () => {
      alive = false;
    };
  }, [effectiveRepo, worktree]);
  const submit = async () => {
    if (effectiveRepo === "") {
      setError(t("dialog.repoRequired"));
      return;
    }
    if (task.trim() === "") {
      setError(t("dialog.taskRequired"));
      return;
    }
    setCreating(true);
    try {
      const body = await onCreate({ repoPath: effectiveRepo, agentId, task, title: title || void 0, worktree: worktree && !nonGit, base: base || void 0, policy, mode: mode || void 0 });
      if (body === null) setError(t("toast.failed"));
    } finally {
      setCreating(false);
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    import_dsh_client_ui_primitives.Modal,
    {
      open: true,
      onClose,
      title: t("dialog.title"),
      closeLabel: t("common.close"),
      footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-dialog-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", onClick: onClose, children: t("dialog.cancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "primary", disabled: creating, onClick: submit, children: t("dialog.create") })
      ] }),
      children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-dialog-body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: t("dialog.repo") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            Select,
            {
              label: t("dialog.repo"),
              value: effectiveRepo,
              onChange: setRepoPath,
              options: [{ value: "", label: t("dialog.repoPick") }, ...repoList.map((r) => ({ value: r.path, label: r.name + " \xB7 " + r.path })), ...(liveRepos?.suggestions ?? []).map((p) => ({ value: p, label: p }))]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-git-row", style: { marginTop: 2 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input", placeholder: t("repos.placeholder"), value: newRepo, onChange: (event) => setNewRepo(event.target.value) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", size: "sm", style: { flex: "none" }, onClick: async () => {
              if (newRepo.trim() === "") return;
              const added = await onAddRepo(newRepo.trim());
              if (added !== null) {
                setRepoPath(added.path);
                setNewRepo("");
              }
            }, children: t("repos.add") })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: t("dialog.agent") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-agent-pick", children: agents.map((agent) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            "button",
            {
              className: "adeck-agent-option",
              "data-selected": agent.id === agentId,
              "data-available": agent.available,
              disabled: !agent.available,
              onClick: () => setAgentId(agent.id),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AgentGlyph, { agent: agent.id }),
                agent.name
              ]
            },
            agent.id
          )) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: t("dialog.titleLabel") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { className: "adeck-input", value: title, onChange: (event) => setTitle(event.target.value) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: t("dialog.policy") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, { label: t("dialog.policy"), value: policy, onChange: setPolicy, options: ["ask", "allow", "reject"].map((p) => ({ value: p, label: t("policy." + p) })) })
          ] }),
          agentModes !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: t("mode.label") }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, { label: t("mode.label"), value: mode, onChange: setMode, options: [{ value: "", label: t("mode.default") }, ...agentModes.availableModes.map((m) => ({ value: m.id, label: m.name }))] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: t("dialog.task") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { className: "adeck-textarea", rows: 5, placeholder: t("dialog.taskPlaceholder"), value: task, onChange: (event) => setTask(event.target.value) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "adeck-check", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked: worktree && !nonGit, disabled: nonGit, onChange: (event) => setWorktree(event.target.checked) }),
          t("dialog.worktree"),
          nonGit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "adeck-hint", children: [
            "\uFF08",
            t("repos.nonGit"),
            "\uFF09"
          ] })
        ] }),
        worktree && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: t("dialog.base") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Select, { label: t("dialog.base"), value: base, onChange: setBase, options: [{ value: "", label: t("dialog.baseDefault") }, ...(branches?.local ?? []).map((b) => ({ value: b, label: b }))] })
        ] }),
        error !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-error-row", children: error })
      ] })
    }
  );
}
function HandoffDialog({ thread, agents, onClose, onHandoff, t }) {
  const candidates = agents.filter((a) => a.available && a.id !== thread.agentId);
  const [agentId, setAgentId] = (0, import_react2.useState)(candidates[0]?.id ?? "");
  const [note, setNote] = (0, import_react2.useState)("");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    import_dsh_client_ui_primitives.Modal,
    {
      open: true,
      onClose,
      title: t("thread.handoff"),
      closeLabel: t("common.close"),
      footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-dialog-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", onClick: onClose, children: t("dialog.cancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "primary", disabled: agentId === "", onClick: () => {
          onHandoff(agentId, note || void 0);
          onClose();
        }, children: t("thread.handoffStart") })
      ] }),
      children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-dialog-body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: t("dialog.agent") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-agent-pick", children: candidates.map((agent) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { className: "adeck-agent-option", "data-selected": agent.id === agentId, onClick: () => setAgentId(agent.id), children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AgentGlyph, { agent: agent.id }),
            agent.name
          ] }, agent.id)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: t("thread.handoffNote") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { className: "adeck-textarea", rows: 3, value: note, onChange: (event) => setNote(event.target.value) })
        ] })
      ] })
    }
  );
}
function ConfirmDeleteDialog({ thread, diff, onClose, onConfirm, onArchive, t }) {
  const [removeWorktree, setRemoveWorktree] = (0, import_react2.useState)(false);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    import_dsh_client_ui_primitives.Modal,
    {
      open: true,
      onClose,
      title: t("thread.remove"),
      closeLabel: t("common.close"),
      tone: "warning",
      description: thread.title,
      footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-dialog-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", onClick: onClose, children: t("dialog.cancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", onClick: () => {
          onArchive();
          onClose();
        }, children: t("thread.archiveInstead") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "outline", "data-danger": "true", disabled: thread.status === "running" || thread.status === "starting", onClick: () => {
          onConfirm(!removeWorktree);
          onClose();
        }, children: t("thread.remove") })
      ] }),
      children: [
        (thread.status === "running" || thread.status === "starting") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-error-row", children: t("delete.runningWarning") }),
        (diff?.files?.length ?? 0) + (diff?.untracked?.length ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-error-row", children: t("delete.dirtyWarning").replace("{n}", String((diff?.files?.length ?? 0) + (diff?.untracked?.length ?? 0))) }),
        thread.worktree !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "adeck-check", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked: removeWorktree, onChange: (event) => setRemoveWorktree(event.target.checked) }),
          t("thread.removeWorktree")
        ] })
      ]
    }
  );
}
function Toast({ toast }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-toast", "data-tone": toast.tone, children: toast.text });
}
function ToastStack({ toasts, onDismiss, onSnooze, t }) {
  (0, import_react2.useEffect)(() => {
    if ((toasts ?? []).length === 0) return;
    const timer = setTimeout(() => {
      for (const x of toasts) {
        if (x.tone !== "error") onDismiss(x.id);
      }
    }, 5e3);
    return () => clearTimeout(timer);
  }, [toasts, onDismiss]);
  if ((toasts ?? []).length === 0) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-toast-stack", children: [
    toasts.map((x) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-toast", "data-tone": x.tone, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: x.text }),
      x.action !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "adeck-toast-action", onClick: () => {
        x.action.run();
        onDismiss(x.id);
      }, children: x.action.label }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "adeck-toast-x", "aria-label": t("toast.dismiss"), onClick: () => onDismiss(x.id), children: "\xD7" })
    ] }, x.id)),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { className: "adeck-toast-snooze", onClick: () => onSnooze(10), children: t("toast.snooze") })
  ] });
}
function EmptyState({ agents, onNewThread, onRefreshAgents, t }) {
  const anyAvailable = agents.some((a) => a.available);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-empty", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { className: "adeck-empty-art", width: "120", height: "96", viewBox: "0 0 128 100", fill: "none", "aria-hidden": "true", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M64 8 L104 28 L64 48 L24 28 Z", fill: "var(--dsw-alias-brand-primary)", opacity: "0.85" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M24 50 L64 70 L104 50", stroke: "var(--dsw-alias-brand-primary)", strokeWidth: "7", strokeLinejoin: "round", strokeLinecap: "round", opacity: "0.5" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M24 72 L64 92 L104 72", stroke: "var(--dsw-alias-brand-primary)", strokeWidth: "7", strokeLinejoin: "round", strokeLinecap: "round", opacity: "0.25" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: t("empty.title") }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("empty.body") }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-empty-steps", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", children: t("empty.step1") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", children: t("empty.step2") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-chip", children: t("empty.step3") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "adeck-empty-agents", children: agents.map((agent) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "adeck-empty-agent", "data-available": agent.available, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AgentGlyph, { agent: agent.id, size: 20 }),
      agent.name,
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "adeck-hint", children: agent.available ? t("status.idle") : t("dialog.unavailable") })
    ] }, agent.id)) }),
    !anyAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "adeck-error-row", children: t("empty.noAgents") }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "adeck-git-row", style: { flex: "none" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "primary", onClick: onNewThread, children: t("header.newThread") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Button, { variant: "ghost", onClick: onRefreshAgents, children: t("header.refreshAgents") })
    ] })
  ] });
}

// src/client/DeckPage.jsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function DeckPage(props) {
  const t = props.t;
  const connection = props.useStore((s) => s.connection);
  const threads = props.useStore((s) => s.threads);
  const agents = props.useStore((s) => s.agents);
  const repos = props.useStore((s) => s.repos);
  const approvals = props.useStore((s) => s.approvals);
  const selectedId = props.useStore((s) => s.selectedThreadId);
  const events = props.useStore((s) => s.selectedThreadId !== null ? s.events[s.selectedThreadId] : void 0);
  const rightTab = props.useStore((s) => s.rightTab);
  const diffView = props.useStore((s) => s.diffView);
  const keymap = props.useStore((s) => s.keymap);
  const [term, setTerm] = (0, import_react3.useState)({ text: "", offset: 0, running: false });
  const [branch, setBranch] = (0, import_react3.useState)(null);
  const diff = props.useStore((s) => s.selectedThreadId !== null ? s.diff[s.selectedThreadId] : void 0);
  const diffLoading = props.useStore((s) => s.selectedThreadId !== null ? s.diffLoading[s.selectedThreadId] === true : false);
  const pr = props.useStore((s) => s.selectedThreadId !== null ? s.pr[s.selectedThreadId] : void 0);
  const draft = props.useStore((s) => s.selectedThreadId !== null ? s.composer[s.selectedThreadId] ?? "" : "");
  const dialog = props.useStore((s) => s.dialog);
  const leftOpen = props.useStore((s) => s.leftOpen);
  const leftWidth = props.useStore((s) => s.leftWidth);
  const rightWidth = props.useStore((s) => s.rightWidth);
  const rightOpen = props.useStore((s) => s.rightOpen);
  const paletteOpen = props.useStore((s) => s.paletteOpen);
  const attachments = props.useStore((s) => s.attachments);
  const toast = props.useStore((s) => s.toast);
  const toasts = props.useStore((s) => s.toasts);
  const threadOrder = props.useStore((s) => s.threadOrder);
  const historyIndex = props.useStore((s) => s.historyIndex);
  const historyLen = props.useStore((s) => s.history.length);
  const thread = threads.find((x) => x.id === selectedId) ?? null;
  const dragRef = (0, import_react3.useRef)(null);
  (0, import_react3.useEffect)(() => {
    try {
      localStorage.setItem("adeck-widths", JSON.stringify({ left: leftWidth, right: rightWidth }));
    } catch {
    }
  }, [leftWidth, rightWidth]);
  (0, import_react3.useEffect)(() => {
    if (dialog === null) return;
    void props.loadRepos().then((repos2) => {
      if (repos2 !== null && repos2 !== void 0) props.healRepos(repos2);
    });
  }, [dialog]);
  const startDrag = (side) => (event) => {
    event.preventDefault();
    const node = rootRef.current;
    if (node === null) return;
    const rect = node.getBoundingClientRect();
    dragRef.current = { side, rect };
    document.body.setAttribute("data-resizing", side);
    const move = (ev) => {
      const d = dragRef.current;
      if (d === null) return;
      if (d.side === "left") props.setLeftWidth(Math.min(480, Math.max(220, ev.clientX - d.rect.left)));
      else props.setRightWidth(Math.min(560, Math.max(300, d.rect.right - ev.clientX)));
    };
    const up = () => {
      dragRef.current = null;
      document.body.removeAttribute("data-resizing");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const [menuOpen, setMenuOpen] = (0, import_react3.useState)(false);
  const [gitBusy, setGitBusy] = (0, import_react3.useState)({});
  const [installBusy, setInstallBusy] = (0, import_react3.useState)(null);
  const [installLog, setInstallLog] = (0, import_react3.useState)(null);
  const [catalog, setCatalog] = (0, import_react3.useState)(null);
  const [mcpServers, setMcpServers] = (0, import_react3.useState)([]);
  const [remoteConns, setRemoteConns] = (0, import_react3.useState)([]);
  const [dshQuery, setDshQuery] = (0, import_react3.useState)("");
  const [dshSessions, setDshSessions] = (0, import_react3.useState)([]);
  const [paletteDsh, setPaletteDsh] = (0, import_react3.useState)([]);
  (0, import_react3.useEffect)(() => {
    if (dialog?.kind !== "dsh-sessions") return;
    let alive = true;
    const timer = setTimeout(() => {
      void props.searchDsh(dshQuery).then((list) => {
        if (alive) setDshSessions(list);
      });
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [dialog, dshQuery, props]);
  (0, import_react3.useEffect)(() => {
    if (!paletteOpen) return;
    let alive = true;
    void props.searchDsh("").then((list) => {
      if (alive) setPaletteDsh(list.slice(0, 6));
    });
    return () => {
      alive = false;
    };
  }, [paletteOpen, props]);
  const pickDshSession = async (session) => {
    const detail = await props.dshSeed(session.id);
    const seed = detail?.seed ?? "Continue work from DSH session: " + (session.title ?? session.id);
    let repo = session.cwd ?? void 0;
    if (repo !== void 0 && !(repos?.registered ?? []).some((r) => r.path === repo)) {
      const added = await props.addRepo(repo);
      if (added === null || added === void 0) repo = void 0;
    }
    props.setDialog({ kind: "new-thread", repo, task: seed });
  };
  (0, import_react3.useEffect)(() => {
    if (dialog?.kind === "install") void props.catalog().then(setCatalog);
    if (dialog?.kind === "mcp" || dialog?.kind === "issues") void props.mcpServers().then(setMcpServers);
    if (dialog?.kind === "remote") void props.remoteList().then(setRemoteConns);
  }, [dialog, props]);
  const rootRef = (0, import_react3.useRef)(null);
  const swipeRef = (0, import_react3.useRef)(null);
  const [compact, setCompact] = (0, import_react3.useState)(false);
  const keyDefaults = { palette: "Cmd+Shift+K", newThread: "Cmd+Shift+N", toggleRight: "Cmd+Shift+R", toggleLeft: "Cmd+Shift+L", term: "Cmd+Shift+T", archiveThread: "Backspace", deleteThread: "Cmd+Backspace" };
  (0, import_react3.useEffect)(() => {
    try {
      localStorage.setItem("adeck-keymap", JSON.stringify(keymap));
    } catch {
    }
  }, [keymap]);
  (0, import_react3.useEffect)(() => {
    const comboOf = (event) => {
      const mods = [];
      if (event.metaKey) mods.push("Cmd");
      if (event.ctrlKey) mods.push("Ctrl");
      if (event.altKey) mods.push("Alt");
      if (event.shiftKey) mods.push("Shift");
      const key = event.key.length === 1 ? event.key.toUpperCase() : event.key;
      return [...mods, key].join("+");
    };
    const onKey = (event) => {
      const combo = comboOf(event);
      const bind = (id) => keymap[id] ?? keyDefaults[id];
      if (combo === bind("palette")) {
        event.preventDefault();
        props.setPaletteOpen(true);
      } else if (combo === bind("newThread")) {
        event.preventDefault();
        props.openNewThread();
      } else if (combo === bind("toggleRight")) {
        event.preventDefault();
        props.setRightOpen(!rightOpen);
      } else if (combo === bind("toggleLeft")) {
        event.preventDefault();
        props.toggleLeft();
      } else if (combo === bind("term")) {
        event.preventDefault();
        props.setRightOpen(true);
        props.setRightTab("term");
      } else if (thread !== null && !(event.target instanceof HTMLElement && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA" || event.target.tagName === "SELECT" || event.target.isContentEditable))) {
        if (combo === bind("deleteThread")) {
          event.preventDefault();
          props.openConfirmDelete();
        } else if (combo === bind("archiveThread")) {
          event.preventDefault();
          if (thread.status === "archived") props.unarchive(thread.id);
          else props.archive(thread.id);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [props, keymap, rightOpen, thread]);
  (0, import_react3.useEffect)(() => {
    setTerm({ text: "", offset: 0, running: false, error: false });
  }, [thread?.id]);
  (0, import_react3.useEffect)(() => {
    if (rightTab !== "term" || thread === null) return;
    let alive = true;
    let offset = 0;
    const tick = async () => {
      const body = await props.termRead(thread.id, offset);
      if (body === null || body === void 0) return;
      if (body.error === true) {
        if (alive) setTerm((prev) => ({ ...prev, error: true, running: false }));
        return;
      }
      offset = body.offset;
      if (alive && body.text !== "") setTerm((prev) => ({ text: prev.text + body.text, offset: body.offset, running: body.running, error: false }));
      else if (alive) setTerm((prev) => ({ ...prev, running: body.running, error: false }));
    };
    void tick();
    const timer = setInterval(() => void tick(), 900);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [rightTab, thread?.id, props]);
  (0, import_react3.useEffect)(() => {
    if (thread === null) {
      setBranch(null);
      return;
    }
    let alive = true;
    void props.branchInfo(thread.id).then((body) => {
      if (alive) setBranch(body);
    });
    return () => {
      alive = false;
    };
  }, [thread, props]);
  (0, import_react3.useEffect)(() => {
    const node = rootRef.current;
    if (node === null || typeof ResizeObserver === "undefined") return void 0;
    const measure = () => setCompact(node.getBoundingClientRect().left < 80);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const runningCount = threads.filter((x) => x.status === "running" || x.status === "starting").length;
  const runGit = async (key, fn) => {
    setGitBusy((prev) => ({ ...prev, [key]: true }));
    try {
      await fn();
    } finally {
      setGitBusy((prev) => ({ ...prev, [key]: false }));
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "adeck-page", ref: rootRef, "data-left": leftOpen ? "open" : "closed", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "adeck-header", "data-compact": compact ? "true" : "false", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.Button, { variant: "ghost", size: "sm", className: "adeck-left-toggle", "aria-label": t("left.toggle"), onClick: props.toggleLeft, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M2 4 h12 M2 8 h12 M2 12 h12" }) }) }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        import_dsh_client_ui_primitives2.Button,
        {
          variant: "ghost",
          size: "sm",
          "aria-label": t("palette.title"),
          title: t("palette.title") + " (Cmd+Shift+K)",
          onClick: () => props.setPaletteOpen(true),
          icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", "aria-hidden": "true", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M5 5 h6 M5 8 h6 M5 11 h4" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("rect", { x: "2", y: "2", width: "12", height: "12", rx: "3" })
          ] })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "adeck-brand", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "adeck-brand-mark", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("svg", { width: "15", height: "15", viewBox: "0 0 128 128", "aria-hidden": "true", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M64 22 L104 42 L64 62 L24 42 Z", fill: "currentColor" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M24 64 L64 84 L104 64 M24 86 L64 106 L104 86", fill: "none", stroke: "currentColor", strokeWidth: "10", strokeLinejoin: "round", strokeLinecap: "round", opacity: "0.7" })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h1", { children: t("panel") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "adeck-sub", children: t("header.subtitle") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "adeck-spacer" }),
      approvals.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { className: "adeck-stat adeck-approval-stat", onClick: () => {
        props.selectThread(approvals[0].threadId);
        setTimeout(() => document.getElementById("approval-" + approvals[0].id)?.scrollIntoView({ block: "center", behavior: "smooth" }), 350);
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("b", { children: approvals.length }),
        " ",
        t("header.pendingApprovals")
      ] }),
      runningCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "adeck-stat", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("b", { children: runningCount }),
        " ",
        t("header.running")
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "adeck-conn", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "adeck-conn-dot", "data-state": connection }),
        t("connection." + connection)
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.Button, { variant: "primary", size: "sm", onClick: () => props.openNewThread(), children: t("header.newThread") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "adeck-body", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("aside", { className: "adeck-left", style: { "--adeck-left-w": leftWidth + "px" }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          ThreadList,
          {
            threads,
            approvals,
            repos,
            selectedId,
            onSelect: props.selectThread,
            onAddRepo: () => props.openAddRepo(),
            onNewThread: (repo) => props.openNewThread(repo),
            order: threadOrder,
            onReorder: (from, to) => {
              const ids = threads.map((x) => x.id);
              const a = ids.indexOf(from);
              const b = ids.indexOf(to);
              if (a < 0 || b < 0) return;
              ids.splice(a, 1);
              ids.splice(b, 0, from);
              props.setThreadOrder(ids);
              try {
                localStorage.setItem("adeck-order", JSON.stringify(ids));
              } catch {
              }
            },
            onArchive: (id) => props.archive(id),
            onUnarchive: (id) => props.unarchive(id),
            onDelete: (id) => {
              props.selectThread(id);
              props.openConfirmDelete();
            },
            t
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "adeck-left-footer", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "adeck-agent-chips", children: agents.map((agent) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "button",
            {
              className: "adeck-agent-chip",
              "data-available": agent.available,
              title: agent.available ? agent.path ?? agent.name : agent.error ?? agent.name,
              onClick: () => props.openAgentConfig(agent.id),
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(AgentGlyph, { agent: agent.id, size: 12 }),
                agent.name
              ]
            },
            agent.id
          )) }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            import_dsh_client_ui_primitives2.Button,
            {
              variant: "ghost",
              size: "sm",
              "aria-label": t("install.title"),
              title: t("install.title"),
              onClick: props.openInstall,
              icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M8 3 v10 M3 8 h10" }) })
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.Button, { variant: "ghost", size: "sm", onClick: props.refreshAgents, children: t("header.refreshAgents") })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "div",
        {
          className: "adeck-resizer",
          role: "separator",
          "aria-orientation": "vertical",
          "aria-label": t("resize.left"),
          tabIndex: 0,
          onPointerDown: startDrag("left"),
          onDoubleClick: () => props.setLeftWidth(288),
          onKeyDown: (event) => {
            if (event.key === "ArrowLeft") props.setLeftWidth(Math.max(220, leftWidth - 16));
            if (event.key === "ArrowRight") props.setLeftWidth(Math.min(480, leftWidth + 16));
          }
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("main", { className: "adeck-center", onTouchStart: (event) => {
        const t2 = event.touches[0];
        swipeRef.current = { x: t2.clientX, y: t2.clientY, edge: t2.clientX < 28 || t2.clientX > window.innerWidth - 28 };
      }, onTouchEnd: (event) => {
        const start = swipeRef.current;
        if (start?.edge !== true) return;
        const dx = event.changedTouches[0].clientX - start.x;
        const dy = event.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2) props.goHistory(dx < 0 ? 1 : -1);
      }, children: thread === null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(EmptyState, { agents, onNewThread: () => props.openNewThread(), onRefreshAgents: props.refreshAgents, t }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "adeck-thread-head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(AgentGlyph, { agent: thread.agentId, size: 18 }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "adeck-title", children: thread.title }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "adeck-chip", "data-tone": "brand", children: thread.agentId }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "adeck-status-pill", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "adeck-dot", "data-status": thread.status }),
            t("status." + thread.status)
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.Button, { variant: "ghost", size: "sm", "aria-label": t("history.back"), title: t("history.back"), disabled: historyIndex <= 0, onClick: () => props.goHistory(-1), children: "\u2190" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.Button, { variant: "ghost", size: "sm", "aria-label": t("history.forward"), title: t("history.forward"), disabled: historyIndex >= historyLen - 1, onClick: () => props.goHistory(1), children: "\u2192" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "adeck-menu", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.Button, { variant: "ghost", size: "sm", onClick: () => setMenuOpen(!menuOpen), "aria-label": t("menu.label"), children: "\u22EF" }),
            menuOpen && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { position: "fixed", inset: 0, zIndex: 30 }, onClick: () => setMenuOpen(false) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "adeck-menu-pop", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { className: "adeck-menu-item", onClick: () => {
                  setMenuOpen(false);
                  props.fork(thread.id);
                }, children: t("menu.fork") }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { className: "adeck-menu-item", onClick: () => {
                  setMenuOpen(false);
                  props.openHandoff();
                }, children: t("thread.handoff") }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { className: "adeck-menu-item", onClick: () => {
                  setMenuOpen(false);
                  props.setDialog({ kind: "dsh-sessions" });
                }, children: t("dsh.menu") }),
                thread.status === "archived" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { className: "adeck-menu-item", onClick: () => {
                  setMenuOpen(false);
                  props.unarchive(thread.id);
                }, children: t("thread.unarchive") }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { className: "adeck-menu-item", onClick: () => {
                  setMenuOpen(false);
                  props.archive(thread.id);
                }, children: t("thread.archive") }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { className: "adeck-menu-item", "data-danger": "true", onClick: () => {
                  setMenuOpen(false);
                  props.openConfirmDelete();
                }, children: t("thread.remove") })
              ] })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          TimelineView,
          {
            events: events ?? [],
            approvals,
            onDecide: props.decide,
            thread,
            onPathClick: props.copyPath,
            resolveImage: (url) => props.resolveImage(url, thread?.cwd),
            t
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          Composer,
          {
            thread,
            draft,
            attachments: attachments[thread.id] ?? [],
            onAttach: (att) => props.addAttachment(thread.id, att),
            onRemoveAttach: (name2) => props.removeAttachment(thread.id, name2),
            onMention: (query) => props.listFiles(thread.id, query),
            onSend: (text, atts) => props.sendPrompt(thread.id, text, atts),
            onCancel: () => props.cancel(thread.id),
            onPolicy: {
              draft: (text) => props.setComposer(thread.id, text),
              set: (policy) => props.setPolicy(thread.id, policy),
              mode: (modeId) => props.setMode(thread.id, modeId),
              model: (value) => props.setModel(thread.id, value)
            },
            t
          }
        )
      ] }) }),
      thread !== null && rightOpen && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "div",
        {
          className: "adeck-resizer",
          role: "separator",
          "aria-orientation": "vertical",
          "aria-label": t("resize.right"),
          tabIndex: 0,
          onPointerDown: startDrag("right"),
          onDoubleClick: () => props.setRightWidth(400),
          onKeyDown: (event) => {
            if (event.key === "ArrowLeft") props.setRightWidth(Math.min(560, rightWidth + 16));
            if (event.key === "ArrowRight") props.setRightWidth(Math.max(300, rightWidth - 16));
          }
        }
      ),
      thread !== null && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("aside", { className: "adeck-right", "data-collapsed": rightOpen ? "false" : "true", style: { "--adeck-right-w": rightWidth + "px" }, children: [
        !rightOpen && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { className: "adeck-right-rail", "aria-label": t("right.expand"), title: t("right.expand"), onClick: () => props.setRightOpen(true), children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M10 3 L5 8 l5 5" }) }),
          (diff?.files ?? []).length + (diff?.untracked ?? []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "adeck-count", children: diff.files.length + diff.untracked.length })
        ] }),
        rightOpen && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "adeck-tabs", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { className: "adeck-tab", "data-active": rightTab === "changes", onClick: () => props.setRightTab("changes"), children: t("diff.title") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { className: "adeck-tab", "data-active": rightTab === "info", onClick: () => props.setRightTab("info"), children: t("diff.info") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { className: "adeck-tab", "data-active": rightTab === "term", onClick: () => props.setRightTab("term"), children: t("term.title") }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "adeck-spacer" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.Button, { variant: "ghost", size: "sm", "aria-label": t("right.collapse"), title: t("right.collapse"), onClick: () => props.setRightOpen(false), children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M6 3 l5 5 -5 5" }) }) })
          ] }),
          rightTab === "changes" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            ChangesPanel,
            {
              thread,
              diff,
              loading: diffLoading,
              pr,
              busy: gitBusy,
              onRefresh: () => props.loadDiff(thread.id),
              onRange: (range) => props.loadDiffRange(thread.id, range),
              onRollback: (turn) => props.rollback(thread.id, turn),
              view: diffView,
              onView: (v) => props.setDiffView(v),
              branch,
              onBranch: async (name2, create) => {
                await props.switchBranch(thread.id, name2, create);
                void props.branchInfo(thread.id).then(setBranch);
                void props.loadDiff(thread.id);
              },
              onCommit: (message) => runGit("commit", () => props.commit(thread.id, message || void 0)),
              onPush: () => runGit("push", () => props.push(thread.id)),
              onPr: (body) => runGit("pr", () => props.openPr(thread.id, body)),
              t
            },
            thread.id
          ) : rightTab === "term" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            TerminalPanel,
            {
              text: term.text,
              running: term.running,
              error: term.error,
              onWrite: (line) => void props.termWrite(thread.id, line),
              onKill: () => {
                void props.termKill(thread.id);
                setTerm({ text: "", offset: 0, running: false });
              },
              onClear: () => setTerm((prev) => ({ ...prev, text: "" })),
              t
            }
          ) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            InfoPanel,
            {
              thread,
              agents,
              onPolicy: (policy) => props.setPolicy(thread.id, policy),
              onArchive: () => props.archive(thread.id),
              onUnarchive: () => props.unarchive(thread.id),
              onRemove: () => props.openConfirmDelete(),
              onHandoff: () => props.openHandoff(),
              t
            }
          )
        ] })
      ] })
    ] }),
    dialog?.kind === "new-thread" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      NewThreadDialog,
      {
        repos,
        agents,
        threads,
        initialRepo: dialog?.repo ?? void 0,
        initialTask: dialog?.task ?? void 0,
        onClose: props.closeDialog,
        onCreate: props.createThread,
        onAddRepo: props.addRepo,
        loadBranches: props.loadBranches,
        loadRepos: props.loadRepos,
        t
      }
    ),
    dialog?.kind === "handoff" && thread !== null && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      HandoffDialog,
      {
        thread,
        agents,
        onClose: props.closeDialog,
        onHandoff: (agentId, note) => props.handoff(thread.id, agentId, note),
        t
      }
    ),
    dialog?.kind === "confirm-delete" && thread !== null && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      ConfirmDeleteDialog,
      {
        thread,
        diff,
        onClose: props.closeDialog,
        onConfirm: (keepWorktree) => props.remove(thread.id, keepWorktree),
        onArchive: () => props.archive(thread.id),
        t
      }
    ),
    dialog?.kind === "remote" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      RemoteDialog,
      {
        connections: remoteConns,
        onClose: props.closeDialog,
        onAdd: async (conn) => {
          await props.remoteAdd(conn);
          setRemoteConns(await props.remoteList());
        },
        onRemove: async (id) => {
          await props.remoteRemove(id);
          setRemoteConns(await props.remoteList());
        },
        onExec: (id, cmd) => props.remoteExec(id, cmd),
        onBrowse: (id, p) => props.remoteBrowse(id, p),
        t
      }
    ),
    dialog?.kind === "issues" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      IssuesDialog,
      {
        servers: mcpServers,
        onClose: props.closeDialog,
        onTools: (s) => props.mcpTools(s),
        onCall: (s, tool, args) => props.mcpCall(s, tool, args),
        onSeed: (seed) => props.setDialog({ kind: "new-thread", task: seed }),
        t
      }
    ),
    dialog?.kind === "credentials" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      CredentialsDialog,
      {
        onClose: props.closeDialog,
        onDescribe: (ref) => props.credDescribe(ref),
        onResolve: (ref) => props.credResolve(ref),
        onSet: (ref, value) => props.credSet(ref, value),
        onUnset: (ref) => props.credUnset(ref),
        t
      }
    ),
    dialog?.kind === "mcp" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      McpDialog,
      {
        servers: mcpServers,
        onClose: props.closeDialog,
        onRestart: (name2) => void props.mcpRestart(name2).then(() => props.mcpServers().then(setMcpServers)),
        onProbe: (name2) => props.mcpProbe(name2),
        t
      }
    ),
    dialog?.kind === "keybindings" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      KeybindingsDialog,
      {
        keymap,
        defaults: keyDefaults,
        onRebind: (id, combo) => {
          const next = { ...keymap, [id]: combo };
          for (const other of Object.keys(next)) {
            if (other !== id && next[other] === combo) delete next[other];
          }
          props.setKeymap(next);
        },
        onReset: () => props.setKeymap({}),
        onClose: props.closeDialog,
        t
      }
    ),
    dialog?.kind === "dsh-sessions" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      DshSessionsDialog,
      {
        sessions: dshSessions,
        query: dshQuery,
        onQuery: setDshQuery,
        onClose: props.closeDialog,
        onPick: (s) => void pickDshSession(s),
        t
      }
    ),
    dialog?.kind === "install" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      InstallDialog,
      {
        catalog,
        busyId: installBusy,
        log: installLog,
        onClose: props.closeDialog,
        t,
        onInstall: async (id, scope) => {
          setInstallBusy(id);
          setInstallLog(null);
          const result = await props.installAgent(id, scope);
          setInstallLog(result?.log ?? null);
          setInstallBusy(null);
          void props.refreshAgents();
          void props.catalog().then(setCatalog);
        },
        onUninstall: async (id, scope) => {
          setInstallBusy(id);
          await props.uninstallAgent(id, scope);
          setInstallBusy(null);
          void props.refreshAgents();
          void props.catalog().then(setCatalog);
        }
      }
    ),
    dialog?.kind === "agent-config" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      AgentConfigDialog,
      {
        agents,
        initialAgent: dialog.agent,
        onClose: props.closeDialog,
        t,
        loadConfigs: props.loadConfigs,
        readConfig: props.readConfig,
        saveConfig: props.saveConfig,
        restoreConfig: props.restoreConfig,
        copyPath: props.copyPath
      }
    ),
    dialog?.kind === "add-repo" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      WorkspaceDialog,
      {
        repos,
        threads,
        onClose: props.closeDialog,
        onAdd: props.addRepo,
        loadRepos: props.loadRepos,
        onCreate: props.createWorkspace,
        onRemove: props.removeRepo,
        browse: props.browse,
        t
      }
    ),
    paletteOpen && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      CommandPalette,
      {
        threads,
        t,
        onClose: () => props.setPaletteOpen(false),
        onThread: (id) => props.selectThread(id),
        actions: [
          { id: "new", label: t("palette.newThread"), run: () => props.openNewThread() },
          { id: "install", label: t("install.title"), run: () => props.openInstall() },
          { id: "config", label: t("config.title"), run: () => props.openAgentConfig(thread?.agentId) },
          { id: "dsh", label: t("dsh.title"), run: () => props.setDialog({ kind: "dsh-sessions" }) },
          { id: "keys", label: t("keys.title"), run: () => props.setDialog({ kind: "keybindings" }) },
          { id: "mcp", label: t("mcp.title"), run: () => props.setDialog({ kind: "mcp" }) },
          { id: "cred", label: t("cred.title"), run: () => props.setDialog({ kind: "credentials" }) },
          { id: "issues", label: t("issues.title"), run: () => props.setDialog({ kind: "issues" }) },
          { id: "remote", label: t("remote.title"), run: () => props.setDialog({ kind: "remote" }) },
          { id: "theme-light", label: t("theme.light"), run: () => props.setTheme("light") },
          { id: "theme-dark", label: t("theme.dark"), run: () => props.setTheme("dark") },
          { id: "theme-system", label: t("theme.system"), run: () => props.setTheme("system") },
          ...paletteDsh.map((s) => ({ id: "dsh-" + s.id, label: (s.title ?? s.id) + " \xB7 DSH", run: () => void pickDshSession(s) })),
          { id: "right", label: t("palette.toggleRight"), run: () => props.setRightOpen(!rightOpen) },
          { id: "left", label: t("palette.toggleLeft"), run: () => props.toggleLeft() },
          ...thread !== null ? [
            { id: "refresh", label: t("palette.refreshDiff"), run: () => props.loadDiff(thread.id) },
            { id: "fork", label: t("menu.fork"), run: () => props.fork(thread.id) },
            { id: "archive", label: thread.status === "archived" ? t("thread.unarchive") : t("thread.archive"), run: () => thread.status === "archived" ? props.unarchive(thread.id) : props.archive(thread.id) }
          ] : []
        ]
      }
    ),
    toast !== null && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Toast, { toast }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(ToastStack, { toasts, onDismiss: (id) => props.dismissToast(id), onSnooze: (m) => props.snoozeToasts(m), t })
  ] });
}

// src/client/entry.jsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var name = "@wilshi/dsh-agent-deck";
var inject = ["slots", "locale", "layout", "theme"];
var PANEL_ID = "agent-deck";
function DeckPanelIcon({ size }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("svg", { width: size, height: size, viewBox: "0 0 128 128", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("path", { d: "M64 22 L104 42 L64 62 L24 42 Z", fill: "currentColor", opacity: "0.9" }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("path", { d: "M24 64 L64 84 L104 64", fill: "none", stroke: "currentColor", strokeWidth: "9", strokeLinejoin: "round", strokeLinecap: "round", opacity: "0.65" }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("path", { d: "M24 86 L64 106 L104 86", fill: "none", stroke: "currentColor", strokeWidth: "9", strokeLinejoin: "round", strokeLinecap: "round", opacity: "0.4" })
  ] });
}
function apply(ctx) {
  const t = ctx.locale.bind(NS);
  ctx.effect(() => ctx.locale.register(NS, { en, zh }), "agent-deck: dictionaries");
  ctx.effect(injectStyles, "agent-deck: stylesheet");
  const handle = createDeckStore();
  const instance = handle.create();
  if (typeof window !== "undefined" && window.__adeck === void 0) window.__adeck = instance;
  const store = { ...handle, create: () => instance };
  const actions = instance.actions;
  const lastSeq = /* @__PURE__ */ new Map();
  const noteSeq = (id, events) => {
    for (const event of events) lastSeq.set(id, Math.max(lastSeq.get(id) ?? 0, event.seq));
  };
  const refresh = async () => {
    const result = await api.state();
    if (result.ok) actions.setSnapshot(result.body);
  };
  const loadHistory = async (id) => {
    const result = await api.events(id, 0);
    if (result.ok) {
      actions.setEvents(id, result.body.events);
      noteSeq(id, result.body.events);
    }
  };
  const fillGap = async (id) => {
    const from = (lastSeq.get(id) ?? 0) + 1;
    const result = await api.events(id, from);
    if (result.ok && result.body.events.length > 0) {
      actions.appendEvents(id, result.body.events);
      noteSeq(id, result.body.events);
    }
  };
  const onFrame = (frame) => {
    switch (frame.kind) {
      case "hello":
        void refresh().then(() => {
          for (const id of Object.keys(instance.getSnapshot().loaded)) void fillGap(id);
        });
        break;
      case "event":
        actions.appendEvents(frame.threadId, [frame.event]);
        noteSeq(frame.threadId, [frame.event]);
        if (frame.event.type === "turn_end" || frame.event.type === "git") {
          void loadDiff(frame.threadId);
          void api.prStatus(frame.threadId).then((result) => {
            if (result.ok) actions.setPr(frame.threadId, result.body.pr);
          });
        }
        break;
      case "thread":
        actions.upsertThread(frame.thread);
        break;
      case "thread-removed":
        actions.removeThread(frame.threadId);
        break;
      case "approvals": {
        const previous = new Set(instance.getSnapshot().approvals.map((a) => a.id));
        actions.setApprovals(frame.approvals);
        for (const approval of frame.approvals) {
          if (!previous.has(approval.id)) {
            actions.pushToast({ text: t("toast.approvalWaiting") + ": " + approval.title, tone: "warn", action: { label: t("toast.view"), run: () => {
              face.selectThread(approval.threadId);
              setTimeout(() => document.getElementById("approval-" + approval.approvalId)?.scrollIntoView({ block: "center", behavior: "smooth" }), 350);
            } } });
          }
        }
        break;
      }
      case "repos":
        actions.setRepos(frame.repos);
        break;
      case "shutdown":
        actions.setConnection("offline");
        break;
      default:
        break;
    }
  };
  ctx.effect(() => {
    void refresh();
    const stream = openEventStream(onFrame, (state) => actions.setConnection(state));
    return () => stream.close();
  }, "agent-deck: live stream");
  const loadingHistory = /* @__PURE__ */ new Set();
  const ensureHistory = (id) => {
    if (id === null || loadingHistory.has(id)) return;
    if (instance.getSnapshot().loaded[id]) return;
    loadingHistory.add(id);
    void loadHistory(id).finally(() => loadingHistory.delete(id));
  };
  const loadingDiff = /* @__PURE__ */ new Set();
  const ensureDiff = (id) => {
    if (id === null || loadingDiff.has(id)) return;
    const snap = instance.getSnapshot();
    if (snap.diff[id] !== void 0 || snap.diffLoading[id] === true) return;
    loadingDiff.add(id);
    void loadDiff(id).finally(() => loadingDiff.delete(id));
  };
  const loadingPr = /* @__PURE__ */ new Set();
  const ensurePr = (id) => {
    if (id === null || loadingPr.has(id)) return;
    if (instance.getSnapshot().pr[id] !== void 0) return;
    loadingPr.add(id);
    void api.prStatus(id).then((result) => {
      if (result.ok) actions.setPr(id, result.body.pr);
    }).finally(() => loadingPr.delete(id));
  };
  ctx.effect(
    () => instance.subscribe(() => {
      const id = instance.getSnapshot().selectedThreadId;
      ensureHistory(id);
      ensureDiff(id);
      ensurePr(id);
    }),
    "agent-deck: history self-heal"
  );
  const toast = (text, tone = "info") => {
    actions.pushToast({ text, tone });
  };
  const forkBusy = /* @__PURE__ */ new Set();
  const guard = async (fn, okText) => {
    const result = await fn();
    if (!result.ok) {
      toast(result.body?.error ?? t("toast.failed"), "error");
      return null;
    }
    if (okText !== void 0) toast(okText);
    return result.body;
  };
  const loadDiff = async (id, range) => {
    actions.setDiffLoading(id, true);
    const result = await api.diff(id, range);
    if (result.ok) actions.setDiff(id, result.body);
    else {
      actions.setDiffLoading(id, false);
      toast(result.body?.error ?? t("toast.failed"), "error");
    }
  };
  const face = {
    openNewThread: (repo) => actions.setDialog({ kind: "new-thread", repo: repo ?? null }),
    openAddRepo: () => actions.setDialog({ kind: "add-repo" }),
    browse: (path) => api.fsChildren(path).then((result) => result.ok ? result.body : null),
    resolveImage: (url, cwd) => {
      if (/^https?:\/\//.test(url)) return url;
      const abs = url.startsWith("/") ? url : (cwd ?? "") + "/" + url;
      return "/agent-deck/api/fs/file?path=" + encodeURIComponent(abs);
    },
    copyPath: (path) => {
      if (typeof navigator !== "undefined" && navigator.clipboard !== void 0) void navigator.clipboard.writeText(path);
      toast(t("toast.copied"), "ok");
    },
    createWorkspace: (body) => guard(() => api.createWorkspace(body), t("workspace.created")),
    removeRepo: (path) => guard(() => api.removeRepo(path), t("workspace.removed")),
    openHandoff: () => actions.setDialog({ kind: "handoff" }),
    openConfirmDelete: () => actions.setDialog({ kind: "confirm-delete" }),
    closeDialog: () => actions.setDialog(null),
    selectThread: (id) => {
      actions.select(id);
      if (!instance.getSnapshot().loaded[id]) void loadHistory(id);
      void loadDiff(id);
      void api.prStatus(id).then((result) => {
        if (result.ok) actions.setPr(id, result.body.pr);
      });
    },
    createThread: async (request) => {
      const body = await guard(() => api.createThread(request), t("toast.threadCreated"));
      if (body !== null) {
        actions.setDialog(null);
        actions.select(body.thread.id);
        void loadHistory(body.thread.id);
        void loadDiff(body.thread.id);
        void api.prStatus(body.thread.id).then((result) => {
          if (result.ok) actions.setPr(body.thread.id, result.body.pr);
        });
      }
      return body;
    },
    sendPrompt: async (id, text, attachments) => {
      const body = await guard(() => api.prompt(id, text, attachments));
      if (body !== null) {
        actions.setComposer(id, "");
        actions.clearAttachments(id);
      }
      return body;
    },
    rollback: (id, turn) => guard(() => api.rollback(id, turn), t("rollback.done")).then((body) => {
      if (body !== null) void loadDiff(id);
      return body;
    }),
    fork: (id) => {
      if (forkBusy.has(id)) return Promise.resolve(null);
      const th = instance.getSnapshot().threads.find((x) => x.id === id);
      if (th?.status === "running" || th?.status === "starting") {
        toast(t("toast.forkRunning"), "error");
        return Promise.resolve(null);
      }
      forkBusy.add(id);
      return guard(async () => {
        const body = await api.fork(id);
        if (body !== null) {
          actions.select(body.thread.id);
          void loadHistory(body.thread.id);
          toast(t("fork.done"), "ok");
        }
        return body;
      }).finally(() => forkBusy.delete(id));
    },
    listFiles: (id, query) => api.files(id, query).then((result) => result.ok ? result.body : { files: [] }),
    setPaletteOpen: (open) => actions.setPaletteOpen(open),
    setDialog: (dialog) => actions.setDialog(dialog),
    setTheme: (pref) => {
      const theme = ctx.get("theme");
      if (theme !== void 0) theme.setTheme(pref);
    },
    setLeftWidth: (width) => actions.setLeftWidth(width),
    setDiffView: (view) => actions.setDiffView(view),
    setKeymap: (map) => actions.setKeymap(map),
    dismissToast: (id) => actions.dismissToast(id),
    snoozeToasts: (minutes) => actions.snoozeToasts(minutes),
    setThreadOrder: (order) => actions.setThreadOrder(order),
    goHistory: (delta) => actions.goHistory(delta),
    setRightWidth: (width) => actions.setRightWidth(width),
    addAttachment: (id, att) => actions.addAttachment(id, att),
    removeAttachment: (id, name2) => actions.removeAttachment(id, name2),
    cancel: (id) => guard(() => api.cancel(id)),
    setPolicy: (id, policy) => guard(() => api.policy(id, policy)),
    setMode: (id, modeId) => guard(() => api.setMode(id, modeId)),
    setModel: (id, value) => guard(() => api.setModel(id, value)),
    toggleLeft: () => actions.setLeftOpen(!instance.getSnapshot().leftOpen),
    setRightOpen: (open) => actions.setRightOpen(open),
    decide: (approvalId, optionId) => guard(() => api.decide(approvalId, optionId)),
    archive: (id) => {
      const th = instance.getSnapshot().threads.find((x) => x.id === id);
      if (th?.status === "running" || th?.status === "starting") {
        toast(t("toast.archiveRunning"), "error");
        return Promise.resolve(null);
      }
      return guard(async () => {
        const result = await api.archive(id);
        if (result.ok) {
          actions.pushToast({
            text: t("toast.archived"),
            tone: "info",
            action: { label: t("toast.undo"), run: () => {
              void api.unarchive(id).then(() => actions.pushToast({ text: t("toast.unarchived"), tone: "ok" }));
            } }
          });
        }
        return result;
      });
    },
    unarchive: (id) => guard(() => api.unarchive(id), t("toast.unarchived")),
    remove: (id, keepWorktree) => guard(() => api.remove(id, keepWorktree), t("toast.removed")),
    handoff: (id, agentId, note) => guard(() => api.handoff(id, agentId, note), t("toast.handoffStarted")),
    loadDiff,
    loadDiffRange: (id, range) => loadDiff(id, range),
    commit: async (id, message) => {
      const result = await api.commit(id, message);
      if (!result.ok) {
        toast(result.body?.error ?? t("toast.failed"), "error");
        return null;
      }
      if (result.body.ok) {
        toast(t("git.committed") + " " + String(result.body.hash).slice(0, 7));
        void loadDiff(id);
      } else toast(t("git.nothing"));
      return result.body;
    },
    push: (id) => guard(() => api.push(id), t("git.pushed")),
    openPr: async (id, body) => {
      const created = await guard(() => api.pr(id, body), t("git.prOpened"));
      if (created !== null) {
        void api.prStatus(id).then((result) => {
          if (result.ok) actions.setPr(id, result.body.pr);
        });
      }
      return created;
    },
    refreshAgents: () => guard(() => api.refreshAgents()),
    catalog: () => api.catalog().then((result) => result.ok ? result.body.catalog ?? [] : null),
    loadRepos: () => api.repos().then((result) => result.ok ? result.body : null),
    termRead: (id, from) => api.termRead(id, from).then((result) => result.ok ? result.body : { error: true, text: "", offset: from, running: false }),
    termWrite: (id, line) => guard(() => api.termWrite(id, line)).then((result) => {
      if (result !== null) setTimeout(() => {
        void loadDiff(id);
      }, 700);
      return result;
    }),
    termKill: (id) => guard(() => api.termKill(id)),
    branchInfo: (id) => api.branchInfo(id).then((result) => result.ok ? result.body : null),
    switchBranch: (id, name2, create) => guard(() => api.switchBranch(id, name2, create), t("branch.switched")),
    searchDsh: (q) => api.dshSessions(q).then((result) => result.ok ? result.body.sessions ?? [] : []),
    mcpServers: () => api.mcpServers().then((result) => result.ok ? result.body.servers ?? [] : []),
    credDescribe: (ref) => api.credDescribe(ref).then((result) => result.ok ? result.body : null),
    credResolve: (ref) => api.credResolve(ref).then((result) => result.ok ? result.body : null),
    credSet: (ref, value) => guard(() => api.credSet(ref, value), t("cred.saved")),
    credUnset: (ref) => guard(() => api.credUnset(ref), t("cred.removed")),
    mcpRestart: (name2) => guard(() => api.mcpRestart(name2), t("mcp.restarted")),
    mcpProbe: (name2) => api.mcpProbe(name2).then((result) => result.ok ? result.body.status : null),
    mcpTools: (server) => api.mcpTools(server).then((result) => result.ok ? result.body.tools ?? [] : []),
    remoteList: () => api.remoteList().then((result) => result.ok ? result.body.connections ?? [] : []),
    remoteAdd: (conn) => guard(() => api.remoteAdd(conn), t("remote.added")),
    remoteRemove: (id) => guard(() => api.remoteRemove(id), t("remote.removed")),
    remoteExec: (id, command) => api.remoteExec(id, command).then((result) => result.ok ? result.body.output : result.body?.error ?? "error"),
    remoteBrowse: (id, path) => api.remoteBrowse(id, path).then((result) => result.ok ? result.body.entries ?? [] : []),
    mcpCall: (server, tool, args) => guard(() => api.mcpCall(server, tool, args)),
    dshSeed: (id) => api.dshSession(id).then((result) => result.ok ? result.body : null),
    healRepos: (repos) => actions.setRepos(repos),
    installAgent: (id, scope) => guard(() => api.installAgent(id, scope), t("install.done")),
    uninstallAgent: (id, scope) => guard(() => api.uninstallAgent(id, scope), t("install.removed")),
    loadConfigs: (id) => api.agentConfigs(id).then((result) => result.ok ? result.body : null),
    readConfig: (id, path) => api.agentConfigRead(id, path).then((result) => result.ok ? result.body : null),
    saveConfig: (id, path, content) => guard(() => api.agentConfigSave(id, path, content), t("config.saved")),
    restoreConfig: (id, path) => guard(() => api.agentConfigRestore(id, path), t("config.restored")),
    openInstall: () => actions.setDialog({ kind: "install" }),
    openAgentConfig: (agent) => actions.setDialog({ kind: "agent-config", agent }),
    addRepo: (path) => guard(() => api.addRepo(path), t("repos.added")),
    loadBranches: (path) => api.branches(path),
    setComposer: (id, text) => actions.setComposer(id, text),
    setRightTab: (tab) => actions.setRightTab(tab),
    toast
  };
  const deckFileSource = createDeckFileSource({
    api,
    getSelectedThreadId: () => instance.getSnapshot().selectedThreadId,
    getThread: (id) => instance.getSnapshot().threads.find((thread) => thread.id === id) ?? null
  });
  const attachDeckFileSource = (scope) => {
    const triggers = scope.get?.("inputTriggers") ?? ctx.get("inputTriggers");
    if (triggers === void 0 || typeof triggers.registerSource !== "function") return;
    try {
      scope.effect(() => triggers.registerSource(deckFileSource), "agent-deck: file trigger source");
    } catch {
    }
  };
  if (typeof ctx.inject === "function") {
    ctx.inject(["inputTriggers"], attachDeckFileSource);
  } else {
    ctx.effect(() => attachDeckFileSource(ctx), "agent-deck: file trigger source (legacy)");
  }
  ctx.effect(
    () => ctx.slots.inject("main", () => ctx.slots.register({
      name: "main",
      key: PANEL_ID,
      locale: NS,
      store,
      inject: () => face
    }, DeckPage)),
    "agent-deck: console page"
  );
  ctx.effect(
    () => ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
      name: "sidebar.panellist",
      id: PANEL_ID,
      order: 30,
      label: () => t("panel"),
      locale: NS
    }, DeckPanelIcon)),
    "agent-deck: sidebar entry"
  );
}
    return module.exports;
  }
});
