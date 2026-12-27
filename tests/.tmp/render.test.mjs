// tests/client/render.test.jsx
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToString } from "react-dom/server";

// src/client/store.js
import { defineStore } from "@deepseek-ai/dsh-client-store";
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
  return defineStore({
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
        if (draft.selectedThreadId !== null && !draft.threads.some((t2) => t2.id === draft.selectedThreadId)) {
          draft.selectedThreadId = draft.threads[0]?.id ?? null;
        }
        if (draft.selectedThreadId === null && draft.threads.length > 0) {
          draft.selectedThreadId = draft.threads[0].id;
        }
      },
      setConnection: (draft, state) => {
        draft.connection = state;
      },
      upsertThread: (draft, thread2) => {
        const index = draft.threads.findIndex((t2) => t2.id === thread2.id);
        if (index === -1) draft.threads.unshift(thread2);
        else draft.threads[index] = thread2;
        draft.threads.sort((a, b) => b.updatedAt - a.updatedAt);
      },
      removeThread: (draft, id) => {
        draft.threads = draft.threads.filter((t2) => t2.id !== id);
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
      removeAttachment: (draft, id, name) => {
        draft.attachments[id] = (draft.attachments[id] ?? []).filter((a) => a.name !== name);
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

// src/client/DeckPage.jsx
import { useEffect as useEffect2, useRef as useRef2, useState as useState3 } from "react";

// tests/client/primitives-stub.jsx
import { createElement as h } from "react";
function Button({ children, variant, size, icon, ...rest }) {
  return h("button", { ...rest, "data-variant": variant, "data-size": size }, icon, children);
}
function Modal({ open, onClose, title, closeLabel, footer, children, description }) {
  if (!open) return null;
  return h(
    "div",
    { className: "adeck-modal-stub", role: "dialog", "aria-label": title },
    h("h2", null, title),
    description ? h("p", null, description) : null,
    children,
    footer
  );
}
function DisclosureRow({ icon, title, open, expandable, onToggle, running, collapsedContent, headerAccessory, children }) {
  return h(
    "div",
    { className: "adeck-disclosure-stub" },
    h("button", { onClick: onToggle, "data-running": running }, icon, title, headerAccessory),
    !open && collapsedContent,
    open ? children : null
  );
}
function DiffBlock({ diffs }) {
  return h("div", { className: "adeck-diffblock-stub" }, diffs.map((d, i) => h("pre", { key: i }, d.path + "\n-" + (d.oldText ?? "") + "\n+" + d.newText)));
}
function FileTypeIcon({ path }) {
  return h("span", { className: "adeck-fileicon-stub" }, path.split(".").pop());
}
function relativeTime(at, now) {
  const diff = Math.max(0, now - at);
  if (diff < 6e4) return { unit: "now", n: 0 };
  if (diff < 36e5) return { unit: "minutes", n: Math.floor(diff / 6e4) };
  if (diff < 864e5) return { unit: "hours", n: Math.floor(diff / 36e5) };
  return { unit: "days", n: Math.floor(diff / 864e5) };
}

// src/client/components.jsx
import { useMemo, useRef, useState as useState2, useEffect } from "react";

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
import { createElement as h2, Fragment, useState } from "react";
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
      if (src !== null && src !== void 0) out.push(h2("img", { key, className: "adeck-md-img", src, alt: m[1], loading: "lazy" }));
      else out.push(h2("a", { key, href: m[2], target: "_blank", rel: "noreferrer" }, m[1] || m[2]));
    } else if (token.startsWith(FENCE[0])) {
      const body = token.slice(1, -1);
      if (onPathClick !== void 0 && PATH_RE.test(body)) {
        out.push(h2("button", { key, className: "adeck-inline adeck-inline-link", title: body, onClick: () => onPathClick(body) }, body));
      } else out.push(h2("code", { key, className: "adeck-inline" }, body));
    } else if (token.startsWith("**")) out.push(h2("strong", { key }, token.slice(2, -2)));
    else if (token.startsWith("*")) out.push(h2("em", { key }, token.slice(1, -1)));
    else {
      const m = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      out.push(h2("a", { key, href: m[2], target: "_blank", rel: "noreferrer" }, m[1]));
    }
    last = match.index + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false);
  return h2("button", {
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
  }, copied ? "\u2713" : h2(
    "svg",
    { width: 12, height: 12, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, "aria-hidden": true },
    h2("rect", { x: 5, y: 5, width: 8, height: 8, rx: 1.5 }),
    h2("path", { d: "M11 5 V3.5 A1.5 1.5 0 0 0 9.5 2 H3.5 A1.5 1.5 0 0 0 2 3.5 v6 A1.5 1.5 0 0 0 3.5 11 H5" })
  ));
}
function CodeCard({ lang, code, copyLabel }) {
  return h2(
    "div",
    { className: "adeck-codecard" },
    h2(
      "div",
      { className: "adeck-codecard-head" },
      h2("span", null, lang || "code"),
      h2(CopyButton, { text: code, label: copyLabel })
    ),
    h2("pre", null, highlight(code, lang).map((tok, i) => h2("span", { key: i, className: "adeck-tok-" + tok.t }, tok.text)))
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
  const il = (t2, kb) => inline(t2, kb, onPathClick, resolveImage);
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
      nodes.push(h2(CodeCard, { key: key++, lang, code: buf2.join("\n"), copyLabel }));
      continue;
    }
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading !== null) {
      nodes.push(h2("h" + heading[1].length, { key: key++ }, il(heading[2], "h" + key)));
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      nodes.push(h2("hr", { key: key++ }));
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
        nodes.push(h2(
          "div",
          { key: key++, className: "adeck-callout", "data-tone": callout.tone },
          h2("span", { className: "adeck-callout-label" }, callout.label),
          h2("span", null, il(joined.replace(callout.re, ""), "co" + key))
        ));
      } else {
        nodes.push(h2("blockquote", { key: key++ }, il(joined, "q" + key)));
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
          items.push(h2(
            "li",
            { key: items.length, className: "adeck-task-item" },
            h2("span", { className: "adeck-task", "data-done": task[1] !== " ", role: "img", "aria-label": task[1] !== " " ? "done" : "todo" }, task[1] !== " " ? "\u2713" : ""),
            il(task[2], "li" + key + "-" + items.length)
          ));
        } else {
          items.push(h2("li", { key: items.length }, il(body, "li" + key + "-" + items.length)));
        }
        i++;
      }
      nodes.push(h2(ordered ? "ol" : "ul", { key: key++ }, items));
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
      nodes.push(h2(
        "table",
        { key: key++ },
        h2("thead", null, h2("tr", null, head.map((c, ci) => h2("th", { key: ci }, il(c, "th" + ci))))),
        h2("tbody", null, rows.map((r, ri) => h2("tr", { key: ri }, r.map((c, ci) => h2("td", { key: ci }, il(c, "td" + ri + "-" + ci))))))
      ));
      continue;
    }
    const buf = [line];
    i++;
    while (i < lines.length && lines[i].trim() !== "" && !/^(#{1,4}\s|\x60\x60\x60|>\s|\s*([-*]|\d+\.)\s)/.test(lines[i]) && !lines[i].includes("|")) {
      buf.push(lines[i]);
      i++;
    }
    nodes.push(h2("p", { key: key++ }, il(buf.join(" "), "p" + key)));
  }
  return h2("div", { className: "adeck-md adeck-msg adeck-msg-agent" }, nodes);
}

// src/client/components.jsx
import { Fragment as Fragment2, jsx, jsxs } from "react/jsx-runtime";
var DIFF_LABELS = (t2) => ({
  codeLabel: t2("code.label"),
  wrapLabel: t2("code.wrap"),
  unwrapLabel: t2("code.unwrap"),
  copy: t2("common.copy"),
  copied: t2("common.copied"),
  collapseAria: t2("code.collapse"),
  expandAria: (n) => t2("code.expand") + " " + n,
  collapse: t2("code.collapse"),
  expand: (n) => t2("code.expand") + " " + n
});
function AgentGlyph({ agent, size = 16 }) {
  const paths = {
    claude: "M8 1.5 L9.8 6.2 L14.5 8 L9.8 9.8 L8 14.5 L6.2 9.8 L1.5 8 L6.2 6.2 Z",
    codex: "M8 1.5 L13.6 4.75 L13.6 11.25 L8 14.5 L2.4 11.25 L2.4 4.75 Z",
    kimi: "M10.5 2 A6.5 6.5 0 1 0 14 10.5 A5.2 5.2 0 0 1 10.5 2 Z"
  };
  return /* @__PURE__ */ jsx("span", { className: "adeck-agent-glyph", "data-agent": paths[agent] !== void 0 ? agent : "custom", children: /* @__PURE__ */ jsx("svg", { width: size, height: size, viewBox: "0 0 16 16", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: paths[agent] ?? "M2.5 2.5 h11 v11 h-11 Z", fill: "currentColor" }) }) });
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
  return /* @__PURE__ */ jsx("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d }) });
}
function Chev({ open }) {
  return /* @__PURE__ */ jsx("svg", { className: "adeck-chev", "data-open": open, width: "12", height: "12", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M4 6 l4 4 4-4" }) });
}
function RelTime({ at, t: t2 }) {
  const rel = relativeTime(at, Date.now());
  if (rel.unit === "now") return /* @__PURE__ */ jsx("span", { children: t2("time.now") });
  return /* @__PURE__ */ jsxs("span", { children: [
    rel.n,
    " ",
    t2("time." + rel.unit)
  ] });
}
function StatusTag({ status }) {
  return /* @__PURE__ */ jsx("span", { className: "adeck-status-tag", "data-status": status, children: status });
}
function Select({ value, onChange, options, label, title, size = "md", width, style }) {
  const [open, setOpen] = useState2(false);
  const [hi, setHi] = useState2(0);
  const ref = useRef(null);
  useEffect(() => {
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
  return /* @__PURE__ */ jsxs("span", { className: "adeck-select-wrap", ref, style, children: [
    /* @__PURE__ */ jsxs(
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
            setHi((h3) => Math.min(options.length - 1, Math.max(0, h3 + (e.key === "ArrowDown" ? 1 : -1))));
          } else if (e.key === "Enter" && open) {
            e.preventDefault();
            onChange(options[hi]?.value ?? value);
            setOpen(false);
          }
        },
        children: [
          /* @__PURE__ */ jsx("span", { className: "adeck-select-value", children: current?.label ?? value }),
          /* @__PURE__ */ jsx("span", { className: "adeck-select-caret", "aria-hidden": "true", children: "\u25BE" })
        ]
      }
    ),
    open && /* @__PURE__ */ jsx("span", { className: "adeck-select-pop", role: "listbox", children: options.map((o, i) => /* @__PURE__ */ jsx(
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
function ThreadList({ threads, approvals, repos, selectedId, onSelect, onAddRepo, onNewThread, order, onReorder, onArchive, onUnarchive, onDelete, t: t2 }) {
  const [collapsed, setCollapsed] = useState2(() => /* @__PURE__ */ new Set());
  const [ctxMenu, setCtxMenu] = useState2(null);
  const [query, setQuery] = useState2("");
  const [sort, setSort] = useState2("recent");
  const filtered = useMemo(() => {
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
  const groups = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    for (const thread2 of filtered) {
      const key = thread2.repoPath;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(thread2);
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
  const row = (thread2) => /* @__PURE__ */ jsxs(
    "div",
    {
      className: "adeck-thread-row",
      "data-selected": thread2.id === selectedId,
      title: (thread2.worktree?.branch ?? thread2.repoPath) + " \xB7 " + thread2.turnCount + " " + t2("threads.turns"),
      onClick: () => onSelect(thread2.id),
      role: "button",
      tabIndex: 0,
      draggable: true,
      onDragStart: (event) => event.dataTransfer.setData("text/deck-thread", thread2.id),
      onDragOver: (event) => event.preventDefault(),
      onDrop: (event) => {
        event.preventDefault();
        const from = event.dataTransfer.getData("text/deck-thread");
        if (from !== "" && from !== thread2.id) onReorder(from, thread2.id);
      },
      onKeyDown: (event) => {
        if (event.key === "Enter") onSelect(thread2.id);
      },
      onContextMenu: (event) => {
        event.preventDefault();
        setCtxMenu({ thread: thread2, x: event.clientX, y: event.clientY });
      },
      children: [
        /* @__PURE__ */ jsxs("span", { className: "adeck-row-top", children: [
          /* @__PURE__ */ jsx(AgentGlyph, { agent: thread2.agentId }),
          /* @__PURE__ */ jsx("span", { className: "adeck-row-title", children: thread2.title }),
          /* @__PURE__ */ jsx("span", { className: "adeck-dot", "data-status": thread2.status })
        ] }),
        /* @__PURE__ */ jsxs("span", { className: "adeck-row-meta", children: [
          thread2.worktree !== null && /* @__PURE__ */ jsx("span", { className: "adeck-chip", children: thread2.worktree.branch }),
          pending.has(thread2.id) && /* @__PURE__ */ jsx("span", { className: "adeck-chip", "data-tone": "warn", children: t2("approval.pending") }),
          /* @__PURE__ */ jsx("span", { className: "adeck-meta-time", children: /* @__PURE__ */ jsx(RelTime, { at: thread2.updatedAt, t: t2 }) })
        ] })
      ]
    },
    thread2.id
  );
  return /* @__PURE__ */ jsxs(Fragment2, { children: [
    /* @__PURE__ */ jsxs("div", { className: "adeck-section-title", children: [
      t2("threads.title"),
      /* @__PURE__ */ jsx("span", { className: "adeck-count", children: threads.length }),
      /* @__PURE__ */ jsx("span", { className: "adeck-spacer" }),
      /* @__PURE__ */ jsx(
        Button,
        {
          variant: "ghost",
          size: "sm",
          "aria-label": t2("repos.manage"),
          title: t2("repos.manage"),
          onClick: onAddRepo,
          icon: /* @__PURE__ */ jsx("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M8 3 v10 M3 8 h10" }) })
        }
      )
    ] }),
    /* @__PURE__ */ jsxs("div", { style: { padding: "0 12px 6px", display: "flex", gap: 6 }, children: [
      /* @__PURE__ */ jsx("input", { className: "adeck-input", "data-size": "sm", style: { fontSize: 12, padding: "4px 10px", flex: 1, minWidth: 0 }, placeholder: t2("threads.filter"), value: query, onChange: (event) => setQuery(event.target.value) }),
      /* @__PURE__ */ jsx(
        Select,
        {
          size: "sm",
          label: t2("sort.label"),
          value: sort,
          onChange: setSort,
          width: 76,
          style: { flex: "none" },
          options: [{ value: "recent", label: t2("sort.recent") }, { value: "name", label: t2("sort.name") }, { value: "turns", label: t2("sort.turns") }]
        }
      )
    ] }),
    ctxMenu !== null && /* @__PURE__ */ jsxs(Fragment2, { children: [
      /* @__PURE__ */ jsx("div", { style: { position: "fixed", inset: 0, zIndex: 39 }, onClick: () => setCtxMenu(null), onContextMenu: (event) => {
        event.preventDefault();
        setCtxMenu(null);
      } }),
      /* @__PURE__ */ jsxs("div", { className: "adeck-menu-pop", style: { position: "fixed", left: Math.min(ctxMenu.x, window.innerWidth - 230), top: Math.min(ctxMenu.y, window.innerHeight - 130), zIndex: 40 }, children: [
        ctxMenu.thread.status === "archived" ? /* @__PURE__ */ jsx("button", { className: "adeck-menu-item", onClick: () => {
          onUnarchive(ctxMenu.thread.id);
          setCtxMenu(null);
        }, children: t2("thread.unarchive") }) : /* @__PURE__ */ jsx("button", { className: "adeck-menu-item", onClick: () => {
          onArchive(ctxMenu.thread.id);
          setCtxMenu(null);
        }, children: t2("thread.archive") }),
        /* @__PURE__ */ jsx("button", { className: "adeck-menu-item", "data-danger": "true", onClick: () => {
          onDelete(ctxMenu.thread.id);
          setCtxMenu(null);
        }, children: t2("thread.remove") })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "adeck-thread-list", children: [
      threads.length === 0 && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", style: { padding: "4px 10px" }, children: t2("threads.empty") }),
      threads.length > 0 && filtered.length === 0 && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", style: { padding: "4px 10px" }, children: t2("threads.noMatch") }),
      groups.map(([repo, list]) => {
        const open = !collapsed.has(repo);
        const name = repo.split("/").filter(Boolean).pop() ?? repo;
        return /* @__PURE__ */ jsxs("div", { className: "adeck-repo-group", children: [
          /* @__PURE__ */ jsxs("button", { className: "adeck-repo-head", "data-open": open, onClick: () => toggle(repo), title: repo, children: [
            /* @__PURE__ */ jsx(Chev, { open }),
            /* @__PURE__ */ jsx("span", { className: "adeck-repo-name", children: name }),
            (repos?.registered ?? []).find((r) => r.path === repo)?.isGit === false && /* @__PURE__ */ jsx("span", { className: "adeck-chip", "data-tone": "warn", children: t2("repos.nonGit") }),
            /* @__PURE__ */ jsx("span", { className: "adeck-count", children: list.length })
          ] }),
          open && list.filter((th) => th.status !== "archived").map(row),
          open && (() => {
            const archived = list.filter((th) => th.status === "archived");
            if (archived.length === 0) return null;
            const archOpen = collapsed.has(repo + "::arch");
            return /* @__PURE__ */ jsxs(Fragment2, { children: [
              /* @__PURE__ */ jsxs("button", { className: "adeck-repo-head adeck-archived-head", onClick: () => toggle(repo + "::arch"), children: [
                /* @__PURE__ */ jsx(Chev, { open: archOpen }),
                /* @__PURE__ */ jsx("span", { className: "adeck-repo-name", children: t2("threads.archivedGroup") }),
                /* @__PURE__ */ jsx("span", { className: "adeck-count", children: archived.length })
              ] }),
              archOpen && archived.map(row)
            ] });
          })(),
          open && list.length === 0 && /* @__PURE__ */ jsxs("div", { className: "adeck-repo-empty", children: [
            /* @__PURE__ */ jsx("span", { children: t2("repos.empty") }),
            /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: () => onNewThread(repo), children: t2("header.newThread") })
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
function ToolCard({ item, t: t2 }) {
  const [open, setOpen] = useState2(false);
  const diffs = item.content.filter((c) => c.type === "diff");
  const patches = item.content.filter((c) => c.type === "patch");
  const texts = item.content.filter((c) => c.type === "text").map((c) => c.text).join("");
  const hasBody = texts !== "" || diffs.length > 0 || patches.length > 0 || item.rawOutput != null || item.rawInput != null;
  const running = item.status === "in_progress" || item.status === "pending";
  return /* @__PURE__ */ jsx("div", { className: "adeck-msg", children: /* @__PURE__ */ jsx(
    DisclosureRow,
    {
      icon: /* @__PURE__ */ jsx(KindIcon, { kind: item.toolKind }),
      title: item.title || item.toolCallId,
      open,
      expandable: hasBody,
      onToggle: () => setOpen(!open),
      running,
      expandOnRowClick: true,
      collapsedContent: item.locations.length > 0 ? /* @__PURE__ */ jsx("span", { className: "adeck-tool-loc", children: item.locations.map((l) => l.path).join(", ") }) : void 0,
      headerAccessory: /* @__PURE__ */ jsx(StatusTag, { status: item.status }),
      children: /* @__PURE__ */ jsxs("div", { className: "adeck-tool-body", children: [
        diffs.length > 0 && /* @__PURE__ */ jsx(DiffBlock, { diffs: diffs.map((d) => ({ path: d.path, oldText: d.oldText, newText: d.newText })), labels: DIFF_LABELS(t2) }),
        patches.map((p, i) => /* @__PURE__ */ jsx("pre", { className: "adeck-pre", children: p.text }, i)),
        texts !== "" && /* @__PURE__ */ jsx("pre", { className: "adeck-pre", children: stripFences(texts) }),
        item.rawInput != null && /* @__PURE__ */ jsx("pre", { className: "adeck-pre", children: JSON.stringify(item.rawInput, null, 2) }),
        item.rawOutput != null && /* @__PURE__ */ jsx("pre", { className: "adeck-pre", children: typeof item.rawOutput === "string" ? stripFences(item.rawOutput) : JSON.stringify(item.rawOutput, null, 2) })
      ] })
    }
  ) });
}
function ThoughtRow({ item, t: t2 }) {
  const [open, setOpen] = useState2(false);
  return /* @__PURE__ */ jsx("div", { className: "adeck-msg", children: /* @__PURE__ */ jsx(DisclosureRow, { icon: /* @__PURE__ */ jsx(KindIcon, { kind: "think" }), title: t2("timeline.thought"), open, expandable: true, onToggle: () => setOpen(!open), expandOnRowClick: true, children: /* @__PURE__ */ jsx("div", { className: "adeck-thought-body", children: item.text }) }) });
}
function CopyMsg({ text, t: t2 }) {
  const [copied, setCopied] = useState2(false);
  return /* @__PURE__ */ jsx(
    "button",
    {
      className: "adeck-copy",
      title: t2("code.copy"),
      "aria-label": t2("code.copy"),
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
  const pairs = useMemo(() => collectMarkPairs(lines), [lines]);
  const [marks, setMarks] = useState2(() => computeMarksSync(pairs));
  useEffect(() => {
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
function DiffLines({ lines, t: t2 }) {
  const [limit, setLimit] = useState2(400);
  useEffect(() => {
    setLimit(400);
  }, [lines]);
  const marks = useWordMarks(lines);
  let oldNum = 0;
  let newNum = 0;
  const visible = lines.slice(0, limit);
  return /* @__PURE__ */ jsxs("div", { className: "adeck-diffview", children: [
    visible.map((line, i) => {
      if (line.kind === "hunk") {
        const m = line.text.match(/@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
        if (m !== null) {
          oldNum = Number(m[1]);
          newNum = Number(m[2]);
        }
        return /* @__PURE__ */ jsxs("div", { className: "adeck-diff-line", "data-kind": "hunk", children: [
          /* @__PURE__ */ jsx("span", { className: "adeck-diff-num" }),
          /* @__PURE__ */ jsx("span", { className: "adeck-diff-text", children: line.text })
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
      return /* @__PURE__ */ jsxs("div", { className: "adeck-diff-line", "data-kind": line.kind, children: [
        /* @__PURE__ */ jsx("span", { className: "adeck-diff-num", children: line.kind === "meta" ? "" : num }),
        /* @__PURE__ */ jsx("span", { className: "adeck-diff-text", children: marks.has(i) ? /* @__PURE__ */ jsxs(Fragment2, { children: [
          line.text[0],
          marks.get(i).map((tok, ti) => /* @__PURE__ */ jsx("span", { className: tok.mark ? line.kind === "del" ? "adeck-word-del" : "adeck-word-add" : void 0, children: tok.text }, ti))
        ] }) : line.kind === "add" || line.kind === "del" ? /* @__PURE__ */ jsxs(Fragment2, { children: [
          line.text[0],
          highlight(line.text.slice(1), "").map((tok, ti) => /* @__PURE__ */ jsx("span", { className: "adeck-tok-" + tok.t, children: tok.text }, ti))
        ] }) : line.text })
      ] }, i);
    }),
    lines.length > limit && /* @__PURE__ */ jsxs(Button, { variant: "ghost", size: "sm", onClick: () => setLimit((l) => l + 400), children: [
      "+",
      lines.length - limit,
      " ",
      t2("diff.more")
    ] })
  ] });
}
function ApprovalCard({ item, pending, onDecide, t: t2 }) {
  const [deciding, setDeciding] = useState2(false);
  const live = item.state === "pending" && pending && !deciding;
  return /* @__PURE__ */ jsxs("div", { className: "adeck-approval adeck-msg", "data-state": item.state, id: "approval-" + item.approvalId, children: [
    /* @__PURE__ */ jsxs("div", { className: "adeck-approval-title", children: [
      /* @__PURE__ */ jsx("svg", { width: "15", height: "15", viewBox: "0 0 16 16", fill: "none", stroke: "var(--dsw-alias-state-warn-label)", strokeWidth: "1.5", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M8 1.5 L14.5 13 H1.5 Z M8 6 v3.5 M8 11.5 v.5" }) }),
      t2("approval.title"),
      ": ",
      item.title
    ] }),
    /* @__PURE__ */ jsx("div", { className: "adeck-approval-meta", children: item.auto ? item.optionId !== null ? t2("approval.auto") : t2("approval.autoRejected") : live ? t2("approval.pending") : item.state === "cancelled" ? t2("approval.cancelled") : t2("approval.decided") + (item.optionId !== null ? " \xB7 " + item.optionId : "") }),
    item.rawInput != null && /* @__PURE__ */ jsxs("pre", { className: "adeck-pre", style: { marginBottom: 9 }, children: [
      JSON.stringify(item.rawInput, null, 2).slice(0, 1200),
      JSON.stringify(item.rawInput, null, 2).length > 1200 ? t2("approval.truncated") : ""
    ] }),
    live && /* @__PURE__ */ jsx("div", { className: "adeck-approval-actions", children: item.options.map((option) => /* @__PURE__ */ jsx(
      Button,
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
function TimelineView({ events, approvals, onDecide, thread: thread2, onPathClick, resolveImage, t: t2 }) {
  const items = useMemo(() => foldTimeline(events), [events]);
  const scrollRef = useRef(null);
  const stickRef = useRef(true);
  const [atBottom, setAtBottom] = useState2(true);
  useEffect(() => {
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
  return /* @__PURE__ */ jsxs("div", { className: "adeck-timeline", ref: scrollRef, onScroll, children: [
    !atBottom && /* @__PURE__ */ jsxs("button", { className: "adeck-jump", onClick: jumpDown, children: [
      "\u2193 ",
      t2("timeline.jump")
    ] }),
    items.map((item) => {
      switch (item.kind) {
        case "user":
          return /* @__PURE__ */ jsx("div", { className: "adeck-msg adeck-msg-user", children: item.text }, item.key);
        case "agent":
          return /* @__PURE__ */ jsxs("div", { className: "adeck-agent-block", children: [
            /* @__PURE__ */ jsxs("div", { className: "adeck-msg-meta", children: [
              /* @__PURE__ */ jsx(AgentGlyph, { agent: thread2?.agentId ?? "claude" }),
              /* @__PURE__ */ jsx("span", { children: thread2?.currentModel ?? thread2?.agentId ?? "" }),
              /* @__PURE__ */ jsx("span", { className: "adeck-spacer" }),
              /* @__PURE__ */ jsx(CopyMsg, { text: item.text, t: t2 })
            ] }),
            /* @__PURE__ */ jsx(Markdown, { text: item.text, onPathClick, copyLabel: t2("code.copy"), resolveImage })
          ] }, item.key);
        case "thought":
          return /* @__PURE__ */ jsx(ThoughtRow, { item, t: t2 }, item.key);
        case "tool":
          return /* @__PURE__ */ jsx(ToolCard, { item, t: t2 }, item.key);
        case "plan":
          return /* @__PURE__ */ jsxs("div", { className: "adeck-plan adeck-msg", children: [
            /* @__PURE__ */ jsx("div", { className: "adeck-section-title", style: { padding: "0 0 6px" }, children: t2("timeline.plan") }),
            item.entries.map((entry, i) => /* @__PURE__ */ jsxs("div", { className: "adeck-plan-entry", "data-status": entry.status, children: [
              /* @__PURE__ */ jsx("span", { className: "adeck-plan-mark", children: entry.status === "completed" ? "\u2713" : entry.status === "in_progress" ? "\u25B6" : "\u25CB" }),
              /* @__PURE__ */ jsx("span", { className: "adeck-plan-text", children: entry.content })
            ] }, i))
          ] }, item.key);
        case "approval":
          return /* @__PURE__ */ jsx(ApprovalCard, { item, pending: pendingIds.has(item.approvalId), onDecide, t: t2 }, item.key);
        case "turn_end":
          return /* @__PURE__ */ jsxs("div", { className: "adeck-turn-sep", children: [
            t2("timeline.turnEnd"),
            " \xB7 ",
            item.stopReason
          ] }, item.key);
        case "error":
          return /* @__PURE__ */ jsxs("div", { className: "adeck-error-row adeck-msg", children: [
            item.message,
            /stream disconnected|Reconnecting|error sending request/i.test(String(item.message)) && /* @__PURE__ */ jsx("div", { className: "adeck-hint", style: { marginTop: 6 }, children: t2("error.endpointHint") })
          ] }, item.key);
        case "handoff":
          return /* @__PURE__ */ jsxs("div", { className: "adeck-turn-sep", children: [
            t2("timeline.handoff"),
            " ",
            item.to,
            item.note ? " \xB7 " + item.note : ""
          ] }, item.key);
        case "git":
          return /* @__PURE__ */ jsxs("div", { className: "adeck-system-row", children: [
            /* @__PURE__ */ jsx("span", { children: "\u2387" }),
            item.action,
            item.detail ? ": " + item.detail : "",
            item.ok ? "" : " (failed)"
          ] }, item.key);
        case "system":
          return /* @__PURE__ */ jsx("div", { className: "adeck-system-row", children: item.text }, item.key);
        default:
          return null;
      }
    })
  ] });
}
function Composer({ thread: thread2, draft, attachments, onSend, onCancel, onPolicy, onAttach, onRemoveAttach, onMention, t: t2 }) {
  const running = thread2.status === "running" || thread2.status === "starting";
  const archived = thread2.status === "archived";
  const [mention, setMention] = useState2(null);
  const fileRef = useRef(null);
  const [sending, setSending] = useState2(false);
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
  const [metaOpen, setMetaOpen] = useState2(false);
  const [narrow, setNarrow] = useState2(false);
  const cardRef = useRef(null);
  useEffect(() => {
    const node = cardRef.current;
    if (node === null || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) setNarrow(entry.contentRect.width < 520);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const modeName = (thread2.modes?.availableModes ?? []).find((m) => m.id === (thread2.currentModeId ?? thread2.mode))?.name;
  const modelOpt = (thread2.configOptions ?? []).find((o) => o.category === "model" && o.type === "select");
  const metaSelects = /* @__PURE__ */ jsxs(Fragment2, { children: [
    /* @__PURE__ */ jsx(
      Select,
      {
        size: "sm",
        width: 110,
        label: t2("policy.label"),
        value: thread2.policy,
        onChange: onPolicy.set,
        options: ["ask", "allow", "reject"].map((p) => ({ value: p, label: t2("policy." + p) }))
      }
    ),
    (thread2.modes?.availableModes ?? []).length > 0 && /* @__PURE__ */ jsx(
      Select,
      {
        size: "sm",
        label: t2("mode.label"),
        title: t2("mode.hint"),
        value: thread2.currentModeId ?? thread2.mode ?? "",
        onChange: onPolicy.mode,
        options: thread2.modes.availableModes.map((m) => ({ value: m.id, label: m.name }))
      }
    ),
    modelOpt !== void 0 && /* @__PURE__ */ jsx(
      Select,
      {
        size: "sm",
        label: t2("model.label"),
        value: thread2.currentModel ?? modelOpt.currentValue ?? "",
        onChange: onPolicy.model,
        options: (modelOpt.options ?? []).map((o) => ({ value: o.value, label: o.name }))
      }
    )
  ] });
  return /* @__PURE__ */ jsxs("div", { className: "adeck-composer", children: [
    archived && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", style: { marginBottom: 6 }, children: t2("composer.archived") }),
    /* @__PURE__ */ jsxs("div", { className: "adeck-composer-card", ref: cardRef, children: [
      /* @__PURE__ */ jsx(
        "textarea",
        {
          className: "adeck-textarea",
          rows: 2,
          placeholder: t2("composer.placeholder"),
          title: t2("composer.hintFull"),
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
      mention !== null && mention.items.length > 0 && /* @__PURE__ */ jsx("div", { className: "adeck-mention-pop", children: mention.items.map((path, i) => /* @__PURE__ */ jsx(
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
      (attachments ?? []).length > 0 && /* @__PURE__ */ jsx("div", { className: "adeck-attach-row", children: attachments.map((att) => /* @__PURE__ */ jsxs("span", { className: "adeck-attach-chip", title: att.path ?? att.name, children: [
        att.path !== void 0 ? "\u{1F4C4} " : "",
        att.name,
        /* @__PURE__ */ jsx("button", { "aria-label": t2("composer.removeAttach"), onClick: () => onRemoveAttach(att.name), children: "\xD7" })
      ] }, att.name)) }),
      /* @__PURE__ */ jsxs("div", { className: "adeck-composer-row", children: [
        narrow ? /* @__PURE__ */ jsxs("span", { className: "adeck-composer-compact", children: [
          /* @__PURE__ */ jsx(
            Button,
            {
              variant: "toolbar",
              size: "sm",
              "aria-expanded": metaOpen,
              title: t2("composer.meta"),
              onClick: () => setMetaOpen(!metaOpen),
              icon: /* @__PURE__ */ jsxs("svg", { width: "12", height: "12", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", "aria-hidden": "true", children: [
                /* @__PURE__ */ jsx("path", { d: "M3 5 h10 M3 8 h10 M3 11 h10" }),
                /* @__PURE__ */ jsx("circle", { cx: "6", cy: "5", r: "1.4", fill: "currentColor" }),
                /* @__PURE__ */ jsx("circle", { cx: "10", cy: "8", r: "1.4", fill: "currentColor" }),
                /* @__PURE__ */ jsx("circle", { cx: "7", cy: "11", r: "1.4", fill: "currentColor" })
              ] }),
              children: /* @__PURE__ */ jsx("span", { className: "adeck-compact-label", children: t2("policy." + thread2.policy) + " \xB7 " + (modeName ?? t2("mode.default")) + " \xB7 " + (thread2.currentModel ?? "auto") })
            }
          ),
          metaOpen && /* @__PURE__ */ jsx("div", { className: "adeck-composer-pop", children: metaSelects })
        ] }) : /* @__PURE__ */ jsx("span", { className: "adeck-composer-meta", title: t2("policy.label"), children: metaSelects }),
        /* @__PURE__ */ jsx(
          Button,
          {
            variant: "ghost",
            size: "sm",
            "aria-label": t2("composer.attach"),
            title: t2("composer.attach"),
            onClick: () => fileRef.current?.click(),
            icon: /* @__PURE__ */ jsx("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M13 7.5 l-5.5 5.5 a3 3 0 0 1 -4.2 -4.2 l6-6 a2 2 0 0 1 2.8 2.8 l-6 6 a1 1 0 0 1 -1.4 -1.4 l5.5-5.5" }) })
          }
        ),
        /* @__PURE__ */ jsx(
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
        /* @__PURE__ */ jsx("span", { className: "adeck-spacer" }),
        running ? /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", onClick: onCancel, icon: /* @__PURE__ */ jsx("svg", { width: "12", height: "12", viewBox: "0 0 16 16", "aria-hidden": "true", children: /* @__PURE__ */ jsx("rect", { x: "3", y: "3", width: "10", height: "10", rx: "2", fill: "currentColor" }) }), children: t2("composer.cancel") }) : /* @__PURE__ */ jsx(Button, { variant: "primary", size: "sm", disabled: archived || sending || (draft ?? "").trim() === "", onClick: submit, icon: /* @__PURE__ */ jsx("svg", { width: "12", height: "12", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M8 13 V3 M4 7 l4 -4 4 4" }) }), children: t2("composer.send") })
      ] })
    ] })
  ] });
}
function FolderPicker({ initialPath, browse, onChange, t: t2 }) {
  const [current, setCurrent] = useState2(initialPath);
  const [data, setData] = useState2(null);
  const [showHidden, setShowHidden] = useState2(false);
  const [error, setError] = useState2(null);
  useEffect(() => {
    let alive = true;
    setData(null);
    setError(null);
    void browse(current).then((result) => {
      if (!alive) return;
      if (result === null || result === void 0) setError(t2("picker.failed"));
      else setData(result);
    });
    return () => {
      alive = false;
    };
  }, [current, browse, t2]);
  const crumbRef = useRef(null);
  useEffect(() => {
    if (crumbRef.current !== null) crumbRef.current.scrollLeft = crumbRef.current.scrollWidth;
  }, [current]);
  const go = (path) => {
    setCurrent(path);
    onChange(path);
  };
  const segments = current.split("/").filter(Boolean);
  const dirs = (data?.dirs ?? []).filter((d) => showHidden || !d.hidden);
  const up = current.slice(0, current.lastIndexOf("/")) || "/";
  return /* @__PURE__ */ jsxs("div", { className: "adeck-picker", children: [
    /* @__PURE__ */ jsxs("div", { className: "adeck-picker-bar", children: [
      /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", "aria-label": t2("picker.up"), title: t2("picker.up"), disabled: current === "/", onClick: () => go(up), children: /* @__PURE__ */ jsx("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M8 13 V3 M4 7 l4 -4 4 4" }) }) }),
      /* @__PURE__ */ jsxs("span", { className: "adeck-picker-crumbs", ref: crumbRef, children: [
        /* @__PURE__ */ jsx("button", { onClick: () => go("/"), children: "/" }),
        segments.map((seg, i) => /* @__PURE__ */ jsxs("span", { style: { display: "inline-flex", alignItems: "center", gap: 2 }, children: [
          i > 0 && /* @__PURE__ */ jsx("span", { className: "adeck-sep", children: "/" }),
          /* @__PURE__ */ jsx("button", { onClick: () => go("/" + segments.slice(0, i + 1).join("/")), children: seg })
        ] }, i))
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "adeck-check", style: { marginLeft: "auto", flex: "none" }, children: [
        /* @__PURE__ */ jsx("input", { type: "checkbox", checked: showHidden, onChange: (event) => setShowHidden(event.target.checked) }),
        t2("picker.hidden")
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "adeck-picker-list", children: [
      error !== null && /* @__PURE__ */ jsx("div", { className: "adeck-error", children: error }),
      data === null && error === null && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", children: t2("picker.loading") }),
      data !== null && dirs.length === 0 && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", children: t2("picker.empty") }),
      dirs.map((d) => /* @__PURE__ */ jsxs("button", { className: "adeck-picker-row", onClick: () => go(d.path), title: d.path, children: [
        /* @__PURE__ */ jsx("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M2 4.5 h4 l1.5 1.5 h6.5 v7 a1 1 0 0 1 -1 1 h-10 a1 1 0 0 1 -1 -1 z" }) }),
        /* @__PURE__ */ jsx("span", { children: d.name })
      ] }, d.path))
    ] })
  ] });
}
function WorkspaceDialog({ repos, threads, onClose, onAdd, onCreate, onRemove, browse, loadRepos, t: t2 }) {
  const [liveRepos, setLiveRepos] = useState2(repos);
  useEffect(() => {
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
  const [dir, setDir] = useState2(() => {
    const first = repos?.registered?.[0]?.path;
    return first !== void 0 ? first.slice(0, first.lastIndexOf("/")) || "/" : "/";
  });
  const [name, setName] = useState2("");
  const [gitInit, setGitInit] = useState2(true);
  const [error, setError] = useState2(null);
  const [busy, setBusy] = useState2(false);
  const [openReg, setOpenReg] = useState2(false);
  const [openDsh, setOpenDsh] = useState2(false);
  const [openBrowse, setOpenBrowse] = useState2(false);
  const pickRef = useRef(null);
  const counts = /* @__PURE__ */ new Map();
  for (const thread2 of threads) counts.set(thread2.repoPath, (counts.get(thread2.repoPath) ?? 0) + 1);
  const derivedWs = [];
  for (const thread2 of threads ?? []) {
    if (typeof thread2.repoPath === "string" && thread2.repoPath !== "" && !derivedWs.some((r) => r.path === thread2.repoPath)) {
      derivedWs.push({ path: thread2.repoPath, name: thread2.repoPath.split("/").filter(Boolean).pop() ?? thread2.repoPath, isGit: thread2.isGit });
    }
  }
  const wsList = (liveRepos?.registered ?? []).length > 0 ? liveRepos.registered : derivedWs;
  const add = async (path) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await onAdd(path);
    setBusy(false);
    if (result === null || result === void 0) setError(t2("repos.addFailed"));
  };
  const create = async () => {
    if (name.trim() === "" || busy) return;
    setBusy(true);
    setError(null);
    const result = await onCreate({ name: name.trim(), parent: dir, gitInit });
    setBusy(false);
    if (result === null || result === void 0) setError(t2("workspace.createFailed"));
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
  return /* @__PURE__ */ jsx(Modal, { open: true, onClose, title: t2("workspace.title"), description: t2("workspace.subtitle"), closeLabel: t2("dialog.cancel"), children: /* @__PURE__ */ jsxs("div", { className: "adeck-ws-body", children: [
    /* @__PURE__ */ jsxs("section", { className: "adeck-ws-card", children: [
      /* @__PURE__ */ jsxs("div", { className: "adeck-ws-head", children: [
        /* @__PURE__ */ jsx("span", { className: "adeck-ws-title", children: t2("workspace.browse") }),
        /* @__PURE__ */ jsx("span", { className: "adeck-hint", children: t2("workspace.pickHint") })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "adeck-ws-actions", children: [
        /* @__PURE__ */ jsx(
          Button,
          {
            variant: "primary",
            size: "sm",
            onClick: () => pickRef.current?.click(),
            icon: /* @__PURE__ */ jsx("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M2 4.5 h4 l1.5 1.5 h6.5 v7 a1 1 0 0 1 -1 1 h-10 a1 1 0 0 1 -1 -1 z" }) }),
            children: t2("workspace.pick")
          }
        ),
        /* @__PURE__ */ jsx("code", { className: "adeck-ws-path", title: dir, children: dir }),
        /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", disabled: busy, onClick: () => void add(dir), children: t2("workspace.addSelected") })
      ] }),
      /* @__PURE__ */ jsx("input", { ref: pickRef, type: "file", multiple: true, style: { display: "none" }, ...{ webkitdirectory: "" }, onChange: onPicked }),
      /* @__PURE__ */ jsx("button", { className: "adeck-linklike", onClick: () => setOpenBrowse(!openBrowse), children: openBrowse ? t2("workspace.hideBrowse") : t2("workspace.showBrowse") }),
      openBrowse && /* @__PURE__ */ jsx(FolderPicker, { initialPath: dir, browse, onChange: setDir, t: t2 })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: "adeck-ws-card", children: [
      /* @__PURE__ */ jsxs("div", { className: "adeck-ws-head", children: [
        /* @__PURE__ */ jsx("span", { className: "adeck-ws-title", children: t2("workspace.create") }),
        /* @__PURE__ */ jsx("span", { className: "adeck-hint", children: t2("workspace.createHint") })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "adeck-ws-create", children: [
        /* @__PURE__ */ jsx(
          "input",
          {
            className: "adeck-input",
            placeholder: t2("workspace.namePlaceholder"),
            value: name,
            onChange: (event) => setName(event.target.value),
            onKeyDown: (event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void create();
              }
            }
          }
        ),
        /* @__PURE__ */ jsxs("label", { className: "adeck-check", children: [
          /* @__PURE__ */ jsx("input", { type: "checkbox", checked: gitInit, onChange: (event) => setGitInit(event.target.checked) }),
          t2("workspace.gitInit")
        ] }),
        /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", disabled: busy || name.trim() === "", onClick: () => void create(), children: t2("workspace.createBtn") })
      ] })
    ] }),
    error !== null && /* @__PURE__ */ jsx("div", { className: "adeck-error", children: error }),
    /* @__PURE__ */ jsx(
      DisclosureRow,
      {
        icon: /* @__PURE__ */ jsx("span", { className: "adeck-chip", children: wsList.length }),
        title: t2("repos.registered"),
        open: openReg,
        expandable: true,
        onToggle: () => setOpenReg(!openReg),
        children: /* @__PURE__ */ jsxs("div", { className: "adeck-ws-list", children: [
          wsList.map((repo) => /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row", children: [
            /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row-main", children: [
              /* @__PURE__ */ jsx("span", { className: "adeck-ws-name", children: repo.name }),
              /* @__PURE__ */ jsx("code", { className: "adeck-ws-row-path", title: repo.path, children: repo.path })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row-side", children: [
              repo.isGit === false && /* @__PURE__ */ jsx("span", { className: "adeck-chip", "data-tone": "warn", children: t2("repos.nonGit") }),
              /* @__PURE__ */ jsxs("span", { className: "adeck-chip", children: [
                counts.get(repo.path) ?? 0,
                " ",
                t2("threads.turns")
              ] }),
              /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", className: "adeck-ws-remove", "aria-label": t2("workspace.remove"), title: t2("workspace.remove"), onClick: () => void onRemove(repo.path), children: /* @__PURE__ */ jsx("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M3 4.5 h10 M6.5 4.5 V3 h3 v1.5 M4.5 4.5 l.7 8.5 h5.6 l.7 -8.5 M6.5 7 v4 M9.5 7 v4" }) }) })
            ] })
          ] }, repo.path)),
          wsList.length === 0 && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", children: t2("repos.none") })
        ] })
      }
    ),
    (liveRepos?.suggestions ?? []).length > 0 && /* @__PURE__ */ jsx(
      DisclosureRow,
      {
        icon: /* @__PURE__ */ jsx("span", { className: "adeck-chip", children: (liveRepos?.suggestions ?? []).length }),
        title: t2("repos.fromDsh"),
        open: openDsh,
        expandable: true,
        onToggle: () => setOpenDsh(!openDsh),
        children: /* @__PURE__ */ jsx("div", { className: "adeck-ws-chips", children: (liveRepos?.suggestions ?? []).map((path) => /* @__PURE__ */ jsxs("button", { className: "adeck-ws-chip", title: path, onClick: () => void add(path), children: [
          /* @__PURE__ */ jsx("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx("path", { d: "M2 4.5 h4 l1.5 1.5 h6.5 v7 a1 1 0 0 1 -1 1 h-10 a1 1 0 0 1 -1 -1 z" }) }),
          path.split("/").filter(Boolean).pop() ?? path
        ] }, path)) })
      }
    )
  ] }) });
}
function DshSessionsDialog({ sessions, query, onQuery, onClose, onPick, t: t2 }) {
  return /* @__PURE__ */ jsxs(Modal, { open: true, onClose, title: t2("dsh.title"), description: t2("dsh.subtitle"), closeLabel: t2("dialog.cancel"), children: [
    /* @__PURE__ */ jsx(
      "input",
      {
        className: "adeck-input",
        autoFocus: true,
        placeholder: t2("dsh.search"),
        value: query,
        onChange: (event) => onQuery(event.target.value)
      }
    ),
    /* @__PURE__ */ jsxs("div", { className: "adeck-ws-list", style: { marginTop: 10 }, children: [
      (sessions ?? []).map((s) => /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row", style: { cursor: "pointer" }, onClick: () => onPick(s), children: [
        /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row-main", children: [
          /* @__PURE__ */ jsx("span", { className: "adeck-ws-name", children: s.title ?? s.id }),
          /* @__PURE__ */ jsx("code", { className: "adeck-ws-row-path", title: s.cwd ?? "", children: s.cwd ?? "" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row-side", children: [
          /* @__PURE__ */ jsxs("span", { className: "adeck-chip", children: [
            s.turns ?? 0,
            " ",
            t2("threads.turns")
          ] }),
          /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", onClick: (event) => {
            event.stopPropagation();
            onPick(s);
          }, children: t2("dsh.pick") })
        ] })
      ] }, s.id)),
      (sessions ?? []).length === 0 && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", children: t2("dsh.empty") })
    ] })
  ] });
}
function InstallDialog({ catalog, busyId, log, onClose, onInstall, onUninstall, t: t2 }) {
  const [scope, setScope] = useState2("local");
  return /* @__PURE__ */ jsxs(Modal, { open: true, onClose, title: t2("install.title"), description: t2("install.subtitle"), closeLabel: t2("dialog.cancel"), children: [
    /* @__PURE__ */ jsxs("div", { className: "adeck-git-row", style: { marginBottom: 8 }, children: [
      /* @__PURE__ */ jsx("span", { className: "adeck-hint", children: t2("install.scope") }),
      /* @__PURE__ */ jsxs("label", { className: "adeck-check", children: [
        /* @__PURE__ */ jsx("input", { type: "radio", name: "install-scope", checked: scope === "local", onChange: () => setScope("local") }),
        t2("install.localScope")
      ] }),
      /* @__PURE__ */ jsxs("label", { className: "adeck-check", children: [
        /* @__PURE__ */ jsx("input", { type: "radio", name: "install-scope", checked: scope === "global", onChange: () => setScope("global") }),
        t2("install.globalScope")
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "adeck-install-list", children: (Array.isArray(catalog) ? catalog : []).map((a) => /* @__PURE__ */ jsxs("div", { className: "adeck-install-card", children: [
      /* @__PURE__ */ jsxs("div", { className: "adeck-install-main", children: [
        /* @__PURE__ */ jsx("span", { className: "adeck-ws-name", children: a.name }),
        /* @__PURE__ */ jsx("span", { className: "adeck-hint", children: a.desc }),
        /* @__PURE__ */ jsx("code", { className: "adeck-ws-row-path", children: a.pkg })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row-side", children: [
        a.experimental && /* @__PURE__ */ jsx("span", { className: "adeck-chip", "data-tone": "warn", children: t2("install.experimental") }),
        a.localInstalled && /* @__PURE__ */ jsx("span", { className: "adeck-chip", children: t2("install.local") }),
        a.systemInstalled && /* @__PURE__ */ jsx("span", { className: "adeck-chip", children: t2("install.global") }),
        /* @__PURE__ */ jsx("span", { className: "adeck-chip", "data-tone": a.available ? "ok" : "warn", children: a.available ? t2("install.ready") : t2("install.missing") }),
        a.localInstalled || a.systemInstalled ? /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", disabled: busyId === a.id, onClick: () => onUninstall(a.id, a.localInstalled ? "local" : "global"), children: t2("install.uninstall") }) : a.manual ? /* @__PURE__ */ jsx("a", { className: "adeck-inline-link", href: a.home, target: "_blank", rel: "noreferrer", children: t2("install.official") }) : /* @__PURE__ */ jsx(Button, { variant: "primary", size: "sm", disabled: busyId === a.id, onClick: () => onInstall(a.id, scope), children: busyId === a.id ? t2("install.busy") : t2("install.install") })
      ] })
    ] }, a.id)) }),
    log !== null && log !== void 0 && /* @__PURE__ */ jsx("pre", { className: "adeck-pre adeck-install-log", children: log })
  ] });
}
function maskSecrets(text) {
  return text.replace(/("(?:[^"]*(?:TOKEN|KEY|SECRET|PASSWORD|PASSWD|CREDENTIAL)[^"]*)"\s*:\s*)"((?:[^"\\]|\\.)*)"/gi, (m, k) => k + '"\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"').replace(/^((?:[A-Z0-9_]*(?:TOKEN|KEY|SECRET|PASSWORD|PASSWD|CREDENTIAL)[A-Z0-9_]*)\s*=\s*)(.+)$/gim, (m, k) => k + "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022");
}
function AgentConfigDialog({ agents, initialAgent, onClose, loadConfigs, readConfig, saveConfig, restoreConfig, copyPath, t: t2 }) {
  const [agentId, setAgentId] = useState2(initialAgent ?? agents[0]?.id ?? "claude");
  const [configs, setConfigs] = useState2(null);
  const [editing, setEditing] = useState2(null);
  const [busy, setBusy] = useState2(false);
  const [error, setError] = useState2(null);
  useEffect(() => {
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
    if (result === null || result === void 0) setError(t2("config.readFailed"));
    else setEditing({ path, content: maskSecrets(result.content), original: result.content, revealed: false });
  };
  const save = async () => {
    if (editing === null || busy || !editing.revealed) return;
    if (/\.json$/.test(editing.path)) {
      try {
        JSON.parse(editing.content);
      } catch {
        setError(t2("config.invalidJson"));
        return;
      }
    }
    setBusy(true);
    setError(null);
    const result = await saveConfig(agentId, editing.path, editing.content);
    setBusy(false);
    if (result === null || result === void 0) setError(t2("config.saveFailed"));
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
  return /* @__PURE__ */ jsxs(Modal, { open: true, onClose, title: t2("config.title"), description: t2("config.subtitle"), closeLabel: t2("dialog.cancel"), children: [
    /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
      /* @__PURE__ */ jsx("label", { children: "Agent" }),
      /* @__PURE__ */ jsx(Select, { label: t2("agentconfig.agent"), value: agentId, onChange: setAgentId, options: agents.map((a) => ({ value: a.id, label: a.name })) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "adeck-ws-list", style: { marginTop: 10 }, children: [
      (configs ?? []).map((c) => /* @__PURE__ */ jsxs(
        "div",
        {
          className: "adeck-ws-row",
          style: { cursor: c.exists ? "pointer" : "default" },
          onClick: () => {
            if (c.exists && !busy) void startEdit(c.path);
          },
          children: [
            /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row-main", children: [
              /* @__PURE__ */ jsx("span", { className: "adeck-ws-name", children: c.label }),
              /* @__PURE__ */ jsx("code", { className: "adeck-ws-row-path", title: c.path, children: c.path })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row-side", children: [
              /* @__PURE__ */ jsx("span", { className: "adeck-chip", "data-tone": c.exists ? "ok" : "warn", children: c.exists ? t2("config.exists") : t2("config.missing") }),
              /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", disabled: busy || !c.exists, onClick: (event) => {
                event.stopPropagation();
                void startEdit(c.path);
              }, children: t2("config.edit") }),
              /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: (event) => {
                event.stopPropagation();
                copyPath(c.path);
              }, children: t2("config.copy") })
            ] })
          ]
        },
        c.path
      )),
      configs !== null && configs.length === 0 && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", children: t2("config.none") })
    ] }),
    error !== null && /* @__PURE__ */ jsx("div", { className: "adeck-error", children: error }),
    editing !== null && /* @__PURE__ */ jsxs("div", { className: "adeck-config-editor", children: [
      /* @__PURE__ */ jsxs("div", { className: "adeck-ws-head", children: [
        /* @__PURE__ */ jsx("span", { className: "adeck-ws-title", children: editing.path }),
        editing.content !== editing.original && /* @__PURE__ */ jsx("span", { className: "adeck-chip", "data-tone": "warn", children: t2("config.dirty") })
      ] }),
      /* @__PURE__ */ jsx(
        "textarea",
        {
          className: "adeck-textarea adeck-config-textarea",
          rows: 14,
          value: editing.content,
          onChange: (event) => setEditing({ ...editing, content: event.target.value })
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "adeck-git-row", children: [
        /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: () => setEditing({ ...editing, content: editing.revealed ? maskSecrets(editing.original) : editing.original, revealed: !editing.revealed }), children: editing.revealed ? t2("config.hideSecrets") : t2("config.showSecrets") }),
        /* @__PURE__ */ jsx(Button, { variant: "primary", size: "sm", disabled: busy || !editing.revealed || editing.content === editing.original, title: editing.revealed ? void 0 : t2("config.revealToSave"), onClick: () => void save(), children: t2("config.save") }),
        /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", disabled: busy, onClick: () => void restore(), children: t2("config.restore") }),
        /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: () => setEditing(null), children: t2("dialog.cancel") }),
        /* @__PURE__ */ jsx("span", { className: "adeck-hint", children: t2("config.backupHint") })
      ] })
    ] })
  ] });
}
function CommandPalette({ threads, actions, onClose, onThread, t: t2 }) {
  const [query, setQuery] = useState2("");
  const [index, setIndex] = useState2(0);
  const q = query.trim().toLowerCase();
  const items = [
    ...actions.filter((a) => a.label.toLowerCase().includes(q)).map((a) => ({ kind: "action", id: a.id, label: a.label, run: a.run })),
    ...threads.filter((th) => th.title.toLowerCase().includes(q)).slice(0, 8).map((th) => ({ kind: "thread", id: th.id, label: th.title, run: () => onThread(th.id) }))
  ];
  const active = items[Math.min(index, Math.max(items.length - 1, 0))];
  return /* @__PURE__ */ jsxs(Modal, { open: true, onClose, title: t2("palette.title"), closeLabel: t2("dialog.cancel"), children: [
    /* @__PURE__ */ jsx(
      "input",
      {
        className: "adeck-input",
        autoFocus: true,
        placeholder: t2("palette.placeholder"),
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
    /* @__PURE__ */ jsxs("div", { className: "adeck-palette-list", children: [
      items.map((item, i) => /* @__PURE__ */ jsxs(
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
            /* @__PURE__ */ jsx("span", { className: "adeck-chip", children: item.kind === "action" ? t2("palette.action") : t2("palette.thread") }),
            /* @__PURE__ */ jsx("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: item.label })
          ]
        },
        item.kind + item.id
      )),
      items.length === 0 && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", children: t2("palette.empty") })
    ] })
  ] });
}
function SplitDiff({ lines, t: t2 }) {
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
    if (line === null || line === void 0) return /* @__PURE__ */ jsxs("div", { className: "adeck-diff-line", "data-kind": "empty", children: [
      /* @__PURE__ */ jsx("span", { className: "adeck-diff-num" }),
      /* @__PURE__ */ jsx("span", { className: "adeck-diff-text" })
    ] });
    return /* @__PURE__ */ jsxs("div", { className: "adeck-diff-line", "data-kind": line.kind, children: [
      /* @__PURE__ */ jsx("span", { className: "adeck-diff-num", children: num ?? "" }),
      /* @__PURE__ */ jsx("span", { className: "adeck-diff-text", children: marksArr !== void 0 ? /* @__PURE__ */ jsxs(Fragment2, { children: [
        line.text[0],
        marksArr.map((tok, ti) => /* @__PURE__ */ jsx("span", { className: tok.mark ? side === "old" ? "adeck-word-del" : "adeck-word-add" : void 0, children: tok.text }, ti))
      ] }) : line.text })
    ] });
  };
  return /* @__PURE__ */ jsxs("div", { className: "adeck-split", children: [
    /* @__PURE__ */ jsxs("div", { className: "adeck-split-col", children: [
      /* @__PURE__ */ jsx("div", { className: "adeck-split-head", children: "old" }),
      rows.map((r, ri) => r.hunk !== void 0 ? /* @__PURE__ */ jsxs("div", { className: "adeck-diff-line", "data-kind": "hunk", children: [
        /* @__PURE__ */ jsx("span", { className: "adeck-diff-num" }),
        /* @__PURE__ */ jsx("span", { className: "adeck-diff-text", children: r.hunk })
      ] }, ri) : /* @__PURE__ */ jsx("div", { children: cell(r.old, r.oldNum, r.mo, "old") }, ri))
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "adeck-split-col", children: [
      /* @__PURE__ */ jsx("div", { className: "adeck-split-head", children: "new" }),
      rows.map((r, ri) => r.hunk !== void 0 ? /* @__PURE__ */ jsxs("div", { className: "adeck-diff-line", "data-kind": "hunk", children: [
        /* @__PURE__ */ jsx("span", { className: "adeck-diff-num" }),
        /* @__PURE__ */ jsx("span", { className: "adeck-diff-text", children: r.hunk })
      ] }, ri) : /* @__PURE__ */ jsx("div", { children: cell(r.nw, r.newNum, r.mn, "new") }, ri))
    ] })
  ] });
}
function TerminalPanel({ text, running, error, onWrite, onKill, onClear, t: t2 }) {
  const [input, setInput] = useState2("");
  const preRef = useRef(null);
  useEffect(() => {
    const node = preRef.current;
    if (node !== null) node.scrollTop = node.scrollHeight;
  }, [text]);
  return /* @__PURE__ */ jsxs("div", { className: "adeck-term", children: [
    /* @__PURE__ */ jsx("pre", { className: "adeck-term-pre", ref: preRef, children: text === "" ? t2("term.empty") : text }),
    /* @__PURE__ */ jsxs("form", { className: "adeck-term-row", onSubmit: (event) => {
      event.preventDefault();
      if (input.trim() !== "") {
        onWrite(input);
        setInput("");
      }
    }, children: [
      /* @__PURE__ */ jsx("input", { className: "adeck-input adeck-term-input", autoFocus: true, placeholder: t2("term.placeholder"), value: input, onChange: (event) => setInput(event.target.value) }),
      /* @__PURE__ */ jsx(Button, { variant: "primary", size: "sm", type: "submit", children: t2("term.run") })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "adeck-git-row", children: [
      /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: onClear, children: t2("term.clear") }),
      /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", onClick: onKill, children: t2("term.kill") }),
      error === true ? /* @__PURE__ */ jsx("span", { className: "adeck-chip", "data-tone": "warn", children: t2("term.error") }) : /* @__PURE__ */ jsx("span", { className: "adeck-hint", children: running ? "running" : "idle" })
    ] })
  ] });
}
function BranchBar({ branch, onSwitch, t: t2 }) {
  const [sel, setSel] = useState2("");
  const [creating, setCreating] = useState2(false);
  const [name, setName] = useState2("");
  if (branch === null || branch === void 0 || branch.current === null) return null;
  const current = sel === "" ? branch.current : sel;
  return /* @__PURE__ */ jsxs("div", { className: "adeck-branch-bar", children: [
    /* @__PURE__ */ jsx("span", { className: "adeck-chip", title: t2("branch.label"), children: branch.current }),
    !creating && /* @__PURE__ */ jsxs(Fragment2, { children: [
      /* @__PURE__ */ jsx(Select, { size: "sm", width: 130, label: t2("branch.label"), value: current, onChange: setSel, options: (branch.branches ?? []).map((b) => ({ value: b, label: b })) }),
      /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", disabled: current === branch.current, onClick: () => onSwitch(current, false), children: t2("branch.switch") })
    ] }),
    creating && /* @__PURE__ */ jsxs(Fragment2, { children: [
      /* @__PURE__ */ jsx("input", { className: "adeck-input", style: { width: 130 }, placeholder: t2("branch.create"), value: name, onChange: (event) => setName(event.target.value) }),
      /* @__PURE__ */ jsx(Button, { variant: "primary", size: "sm", disabled: name.trim() === "", onClick: () => {
        onSwitch(name.trim(), true);
        setCreating(false);
        setName("");
      }, children: t2("branch.create") })
    ] }),
    /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: () => setCreating(!creating), children: creating ? t2("dialog.cancel") : t2("branch.create") })
  ] });
}
function RemoteDialog({ connections, onClose, onAdd, onRemove, onExec, onBrowse, t: t2 }) {
  const [form, setForm] = useState2({ name: "", host: "", port: "22", user: "", keyPath: "" });
  const [sel, setSel] = useState2("");
  const [cmd, setCmd] = useState2("");
  const [out, setOut] = useState2(null);
  const valid = form.name !== "" && form.host !== "";
  return /* @__PURE__ */ jsxs(Modal, { open: true, onClose, title: t2("remote.title"), description: t2("remote.subtitle"), closeLabel: t2("dialog.cancel"), children: [
    /* @__PURE__ */ jsxs("div", { className: "adeck-ws-list", children: [
      (connections ?? []).map((c) => /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row", children: [
        /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row-main", children: [
          /* @__PURE__ */ jsx("span", { className: "adeck-ws-name", children: c.name }),
          /* @__PURE__ */ jsxs("code", { className: "adeck-ws-row-path", children: [
            c.user,
            "@",
            c.host,
            ":",
            c.port
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row-side", children: [
          /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: () => setSel(c.id), children: t2("remote.use") }),
          /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", onClick: () => onRemove(c.id), children: t2("remote.remove") })
        ] })
      ] }, c.id)),
      (connections ?? []).length === 0 && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", children: t2("remote.empty") })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "adeck-git-row", children: [
      /* @__PURE__ */ jsx("input", { className: "adeck-input", placeholder: t2("remote.name"), value: form.name, onChange: (e) => setForm({ ...form, name: e.target.value }) }),
      /* @__PURE__ */ jsx("input", { className: "adeck-input", placeholder: t2("remote.host"), value: form.host, onChange: (e) => setForm({ ...form, host: e.target.value }) }),
      /* @__PURE__ */ jsx("input", { className: "adeck-input", placeholder: "22", value: form.port, onChange: (e) => setForm({ ...form, port: e.target.value }) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "adeck-git-row", children: [
      /* @__PURE__ */ jsx("input", { className: "adeck-input", placeholder: t2("remote.user"), value: form.user, onChange: (e) => setForm({ ...form, user: e.target.value }) }),
      /* @__PURE__ */ jsx("input", { className: "adeck-input", placeholder: t2("remote.keyPath"), value: form.keyPath, onChange: (e) => setForm({ ...form, keyPath: e.target.value }) }),
      /* @__PURE__ */ jsx(Button, { variant: "primary", size: "sm", disabled: !valid, onClick: async () => {
        await onAdd({ ...form, port: Number(form.port) || 22 });
        setForm({ name: "", host: "", port: "22", user: "", keyPath: "" });
      }, children: t2("remote.add") })
    ] }),
    sel !== "" && /* @__PURE__ */ jsxs(Fragment2, { children: [
      /* @__PURE__ */ jsxs("div", { className: "adeck-term-row", children: [
        /* @__PURE__ */ jsx("input", { className: "adeck-input adeck-term-input", placeholder: t2("remote.command"), value: cmd, onChange: (e) => setCmd(e.target.value) }),
        /* @__PURE__ */ jsx(Button, { variant: "primary", size: "sm", disabled: cmd === "", onClick: async () => setOut(await onExec(sel, cmd)), children: t2("remote.run") }),
        /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", onClick: async () => setOut((await onBrowse(sel, ".")).join("\n")), children: t2("remote.browse") })
      ] }),
      out !== null && /* @__PURE__ */ jsx("pre", { className: "adeck-pre adeck-install-log", children: String(out).slice(0, 3e3) })
    ] })
  ] });
}
function IssuesDialog({ servers, onClose, onTools, onCall, onSeed, t: t2 }) {
  const [server, setServer] = useState2("");
  const [tools, setTools] = useState2([]);
  const [tool, setTool] = useState2("");
  const [query, setQuery] = useState2("");
  const [results, setResults] = useState2(null);
  const configured = (servers ?? []).filter((s) => s.configured === true);
  useEffect(() => {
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
  return /* @__PURE__ */ jsxs(Modal, { open: true, onClose, title: t2("issues.title"), description: t2("issues.subtitle"), closeLabel: t2("dialog.cancel"), children: [
    /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
      /* @__PURE__ */ jsx("label", { children: t2("issues.server") }),
      /* @__PURE__ */ jsx(Select, { label: t2("issues.server"), value: server, onChange: setServer, options: [{ value: "", label: t2("issues.pick") }, ...configured.map((s) => ({ value: s.name, label: s.name }))] })
    ] }),
    configured.length === 0 && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", children: t2("issues.none") }),
    server !== "" && /* @__PURE__ */ jsxs(Fragment2, { children: [
      /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
        /* @__PURE__ */ jsx("label", { children: t2("issues.tool") }),
        /* @__PURE__ */ jsx(Select, { label: t2("issues.tool"), value: tool, onChange: setTool, options: tools.map((x) => ({ value: x.name, label: x.name })) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "adeck-term-row", children: [
        /* @__PURE__ */ jsx("input", { className: "adeck-input adeck-term-input", placeholder: t2("issues.query"), value: query, onChange: (event) => setQuery(event.target.value) }),
        /* @__PURE__ */ jsx(Button, { variant: "primary", size: "sm", disabled: tool === "", onClick: async () => setResults(await onCall(server, tool, { query })), children: t2("issues.fetch") })
      ] }),
      results !== null && /* @__PURE__ */ jsxs(Fragment2, { children: [
        /* @__PURE__ */ jsx("pre", { className: "adeck-pre adeck-install-log", children: textOf(results).slice(0, 1500) }),
        /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", onClick: () => onSeed(server + " / " + tool + "\n" + textOf(results).slice(0, 1200)), children: t2("issues.seed") })
      ] })
    ] })
  ] });
}
function CredentialsDialog({ onClose, onDescribe, onResolve, onSet, onUnset, t: t2 }) {
  const [ref, setRef] = useState2("");
  const [value, setValue] = useState2("");
  const [info, setInfo] = useState2(null);
  const valid = /^[\w.-]{1,80}$/.test(ref);
  return /* @__PURE__ */ jsxs(Modal, { open: true, onClose, title: t2("cred.title"), description: t2("cred.subtitle"), closeLabel: t2("dialog.cancel"), children: [
    /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
      /* @__PURE__ */ jsx("label", { children: t2("cred.ref") }),
      /* @__PURE__ */ jsx("input", { className: "adeck-input", placeholder: "ANTHROPIC_API_KEY", value: ref, onChange: (event) => {
        setRef(event.target.value);
        setInfo(null);
      } })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
      /* @__PURE__ */ jsx("label", { children: t2("cred.value") }),
      /* @__PURE__ */ jsx("input", { className: "adeck-input", type: "password", value, onChange: (event) => setValue(event.target.value) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "adeck-git-row", children: [
      /* @__PURE__ */ jsx(Button, { variant: "primary", size: "sm", disabled: !valid || value === "", onClick: () => void onSet(ref, value), children: t2("cred.set") }),
      /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", disabled: !valid, onClick: () => void onUnset(ref), children: t2("cred.unset") }),
      /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", disabled: !valid, onClick: async () => setInfo({ describe: await onDescribe(ref), resolve: await onResolve(ref) }), children: t2("cred.inspect") })
    ] }),
    info !== null && /* @__PURE__ */ jsx("pre", { className: "adeck-pre adeck-install-log", children: JSON.stringify(info, null, 1) })
  ] });
}
function McpDialog({ servers, onClose, onRestart, onProbe, t: t2 }) {
  const [probeResult, setProbeResult] = useState2(null);
  return /* @__PURE__ */ jsxs(Modal, { open: true, onClose, title: t2("mcp.title"), description: t2("mcp.subtitle"), closeLabel: t2("dialog.cancel"), children: [
    /* @__PURE__ */ jsxs("div", { className: "adeck-ws-list", children: [
      (servers ?? []).map((s) => /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row", children: [
        /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row-main", children: [
          /* @__PURE__ */ jsx("span", { className: "adeck-ws-name", children: s.name }),
          /* @__PURE__ */ jsx("code", { className: "adeck-ws-row-path", children: s.configured ? t2("mcp.configured") : t2("mcp.runtime") })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "adeck-ws-row-side", children: [
          /* @__PURE__ */ jsx("span", { className: "adeck-chip", "data-tone": s.status?.state === "connected" ? "ok" : "warn", children: s.status?.state ?? "unknown" }),
          /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: async () => setProbeResult(await onProbe(s.name)), children: t2("mcp.probe") }),
          /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", onClick: () => onRestart(s.name), children: t2("mcp.restart") })
        ] })
      ] }, s.name)),
      (servers ?? []).length === 0 && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", children: t2("mcp.empty") })
    ] }),
    probeResult !== null && /* @__PURE__ */ jsx("pre", { className: "adeck-pre adeck-install-log", children: JSON.stringify(probeResult, null, 1).slice(0, 1200) })
  ] });
}
function KeybindingsDialog({ keymap, defaults, onRebind, onReset, onClose, t: t2 }) {
  const [capturing, setCapturing] = useState2(null);
  useEffect(() => {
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
  return /* @__PURE__ */ jsx(
    Modal,
    {
      open: true,
      onClose,
      title: t2("keys.title"),
      description: t2("keys.subtitle"),
      closeLabel: t2("dialog.cancel"),
      footer: /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: onReset, children: t2("keys.reset") }),
      children: ids.map((id) => /* @__PURE__ */ jsxs("div", { className: "adeck-keys-row", children: [
        /* @__PURE__ */ jsx("span", { children: t2("keys." + id) }),
        /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", className: "adeck-keys-combo", onClick: () => setCapturing(id), children: capturing === id ? t2("keys.press") : keymap[id] ?? defaults[id] })
      ] }, id))
    }
  );
}
function ChangesPanel({ thread: thread2, diff, loading, pr, onRefresh, onCommit, onPush, onPr, onRange, onRollback, busy, t: t2, view, onView, branch, onBranch }) {
  const [confirmRollback, setConfirmRollback] = useState2(false);
  const [file, setFile] = useState2(null);
  const [message, setMessage] = useState2("");
  const [prOpen, setPrOpen] = useState2(false);
  const [prTitle, setPrTitle] = useState2(thread2.title);
  const [prBody, setPrBody] = useState2("");
  const [prBase, setPrBase] = useState2("");
  const [prDraft, setPrDraft] = useState2(false);
  const files = useMemo(() => diff !== void 0 ? splitPatch(diff.patch) : [], [diff]);
  const selected = files.find((f) => f.path === file) ?? files[0] ?? null;
  const untracked = diff?.untracked ?? [];
  const total = (diff?.files.length ?? 0) + untracked.length;
  return /* @__PURE__ */ jsxs("div", { className: "adeck-right-body", children: [
    /* @__PURE__ */ jsxs("div", { className: "adeck-panel-head", children: [
      /* @__PURE__ */ jsxs("span", { className: "adeck-section-title", children: [
        t2("diff.title"),
        total > 0 && /* @__PURE__ */ jsx("span", { className: "adeck-count", children: total })
      ] }),
      (diff?.turns ?? []).length > 0 && /* @__PURE__ */ jsx(
        Select,
        {
          size: "sm",
          width: 110,
          style: { flex: "none" },
          label: t2("diff.rangeWhole"),
          value: diff?.range ? String(diff.range.to) : "",
          onChange: (v) => onRange(v === "" ? null : { to: Number(v), from: Number(v) > 1 ? Number(v) - 1 : null }),
          options: [{ value: "", label: t2("diff.rangeWhole") }, ...diff.turns.map((turn) => ({ value: String(turn), label: t2("diff.rangeTurn") + " " + turn }))]
        }
      ),
      diff?.range != null && /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", onClick: () => setConfirmRollback(true), children: t2("rollback.button") }),
      /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: onRefresh, disabled: loading, children: t2("diff.refresh") }),
      /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: () => onView(view === "split" ? "unified" : "split"), children: view === "split" ? t2("diff.unified") : t2("diff.split") }),
      /* @__PURE__ */ jsx(BranchBar, { branch, onSwitch: onBranch, t: t2 })
    ] }),
    /* @__PURE__ */ jsx(
      Modal,
      {
        open: confirmRollback,
        onClose: () => setConfirmRollback(false),
        title: t2("rollback.title"),
        tone: "warning",
        closeLabel: t2("dialog.cancel"),
        footer: /* @__PURE__ */ jsxs(Fragment2, { children: [
          /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: () => setConfirmRollback(false), children: t2("dialog.cancel") }),
          /* @__PURE__ */ jsx(Button, { variant: "primary", size: "sm", onClick: () => {
            setConfirmRollback(false);
            onRollback(diff.range.to);
          }, children: t2("rollback.confirm") })
        ] }),
        children: t2("rollback.body")
      }
    ),
    loading && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", children: t2("diff.loading") }),
    !loading && diff === void 0 && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", children: t2("diff.notLoaded") }),
    !loading && diff?.notGit === true && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", style: { padding: "10px 4px" }, children: t2("diff.notGit") }),
    !loading && diff !== void 0 && total === 0 && diff.notGit !== true && /* @__PURE__ */ jsxs("div", { className: "adeck-system-row", style: { flexDirection: "column", alignItems: "center", gap: 8, padding: "18px 0" }, children: [
      /* @__PURE__ */ jsxs("svg", { width: "40", height: "32", viewBox: "0 0 40 32", fill: "none", stroke: "var(--dsw-alias-label-tertiary)", strokeWidth: "1.5", "aria-hidden": "true", children: [
        /* @__PURE__ */ jsx("path", { d: "M10 6 v14 M10 20 a6 6 0 0 0 6 6 h8", strokeLinecap: "round" }),
        /* @__PURE__ */ jsx("circle", { cx: "10", cy: "5", r: "3" }),
        /* @__PURE__ */ jsx("circle", { cx: "28", cy: "26", r: "3" }),
        /* @__PURE__ */ jsx("path", { d: "M24 10 h8 M28 6 v8", strokeLinecap: "round", opacity: "0.6" })
      ] }),
      t2("diff.empty")
    ] }),
    diff !== void 0 && diff.files.map((entry) => /* @__PURE__ */ jsxs("div", { className: "adeck-file-row", "data-active": selected?.path === entry.path, onClick: () => setFile(entry.path), children: [
      /* @__PURE__ */ jsx(FileTypeIcon, { path: entry.path, size: 14 }),
      /* @__PURE__ */ jsx("span", { className: "adeck-file-path", children: entry.path }),
      /* @__PURE__ */ jsxs("span", { className: "adeck-file-stat", children: [
        entry.additions !== null && /* @__PURE__ */ jsxs("span", { className: "adeck-add", children: [
          "+",
          entry.additions,
          " "
        ] }),
        entry.deletions !== null && /* @__PURE__ */ jsxs("span", { className: "adeck-del", children: [
          "-",
          entry.deletions
        ] })
      ] })
    ] }, entry.path)),
    untracked.map((entry) => /* @__PURE__ */ jsxs("div", { className: "adeck-file-row", children: [
      /* @__PURE__ */ jsx(FileTypeIcon, { path: entry.path, size: 14 }),
      /* @__PURE__ */ jsx("span", { className: "adeck-file-path", children: entry.path }),
      /* @__PURE__ */ jsx("span", { className: "adeck-chip", "data-tone": "warn", children: t2("diff.untracked") })
    ] }, "u" + entry.path)),
    selected !== null && /* @__PURE__ */ jsxs(Fragment2, { children: [
      /* @__PURE__ */ jsxs("div", { className: "adeck-diffview-head", style: { position: "static", borderRadius: "var(--dsw-radius-sm)" }, children: [
        /* @__PURE__ */ jsx("span", { style: { flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: selected.path }),
        /* @__PURE__ */ jsx(CopyMsg, { text: selected.path, t: t2 })
      ] }),
      view === "split" ? /* @__PURE__ */ jsx(SplitDiff, { lines: selected.lines, t: t2 }) : /* @__PURE__ */ jsx(DiffLines, { lines: selected.lines, t: t2 })
    ] }),
    diff?.truncated && /* @__PURE__ */ jsx("div", { className: "adeck-system-row", children: t2("diff.truncated") }),
    pr != null && /* @__PURE__ */ jsxs("div", { className: "adeck-pr-card", children: [
      /* @__PURE__ */ jsxs("span", { children: [
        t2("git.prExists"),
        " \xB7 ",
        pr.state
      ] }),
      /* @__PURE__ */ jsx("a", { className: "adeck-pr-link", href: pr.url, target: "_blank", rel: "noreferrer", children: pr.title })
    ] }),
    !diff?.notGit && /* @__PURE__ */ jsxs("div", { className: "adeck-git-actions", children: [
      /* @__PURE__ */ jsx("input", { className: "adeck-input", placeholder: t2("git.commitPlaceholder"), value: message, onChange: (event) => setMessage(event.target.value) }),
      /* @__PURE__ */ jsxs("div", { className: "adeck-git-row", children: [
        /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", disabled: busy.commit, onClick: async () => {
          const r = await onCommit(message);
          if (r?.ok) setMessage("");
        }, children: t2("git.commit") }),
        /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", disabled: busy.push, onClick: onPush, children: t2("git.push") })
      ] }),
      !prOpen ? /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: () => setPrOpen(true), children: t2("git.pr") }) : /* @__PURE__ */ jsxs(Fragment2, { children: [
        /* @__PURE__ */ jsx("input", { className: "adeck-input", placeholder: t2("git.prTitle"), value: prTitle, onChange: (event) => setPrTitle(event.target.value) }),
        /* @__PURE__ */ jsx("textarea", { className: "adeck-textarea", placeholder: t2("git.prBody"), value: prBody, onChange: (event) => setPrBody(event.target.value) }),
        /* @__PURE__ */ jsxs("div", { className: "adeck-git-row", children: [
          /* @__PURE__ */ jsx("input", { className: "adeck-input", placeholder: t2("git.prBase"), value: prBase, onChange: (event) => setPrBase(event.target.value) }),
          /* @__PURE__ */ jsxs("label", { className: "adeck-check", style: { flex: "none" }, children: [
            /* @__PURE__ */ jsx("input", { type: "checkbox", checked: prDraft, onChange: (event) => setPrDraft(event.target.checked) }),
            t2("git.prDraft")
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "adeck-git-row", children: [
          /* @__PURE__ */ jsx(Button, { variant: "primary", size: "sm", disabled: busy.pr, onClick: async () => {
            const r = await onPr({ title: prTitle, body: prBody, base: prBase || void 0, draft: prDraft });
            if (r) setPrOpen(false);
          }, children: t2("git.prCreate") }),
          /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: () => setPrOpen(false), children: t2("common.close") })
        ] })
      ] })
    ] })
  ] });
}
function InfoPanel({ thread: thread2, agents, onPolicy, onArchive, onUnarchive, onRemove, onHandoff, t: t2 }) {
  const rows = [
    [t2("info.agent"), (thread2.agentInfo?.name ?? thread2.agentId) + (thread2.agentInfo?.version ? " " + thread2.agentInfo.version : ""), true],
    [t2("info.repo"), thread2.repoPath, false],
    [t2("info.mode"), thread2.currentModeId ?? thread2.mode ?? "\u2014", false],
    [t2("info.model"), thread2.currentModel ?? "\u2014", false],
    [t2("info.branch"), thread2.worktree?.branch ?? "\u2014", false],
    [t2("info.worktree"), thread2.worktree?.path ?? t2("info.none"), false],
    [t2("info.base"), thread2.worktree?.base ?? t2("info.none"), false],
    [t2("info.session"), thread2.remoteSessionId ?? t2("info.none"), false],
    [t2("info.created"), new Date(thread2.createdAt).toLocaleString(), true],
    [t2("info.turns"), String(thread2.turnCount), true],
    [t2("info.stopReason"), thread2.lastStopReason ?? t2("info.none"), true]
  ];
  return /* @__PURE__ */ jsxs("div", { className: "adeck-right-body", children: [
    /* @__PURE__ */ jsx("dl", { className: "adeck-info-grid", children: rows.map(([key, value, plain]) => /* @__PURE__ */ jsx(FragmentRow, { label: key, value, plain }, key)) }),
    thread2.lastError !== null && /* @__PURE__ */ jsxs("div", { className: "adeck-error-row", children: [
      t2("info.lastError"),
      ": ",
      thread2.lastError
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
      /* @__PURE__ */ jsx("label", { children: t2("policy.label") }),
      /* @__PURE__ */ jsx("span", { className: "adeck-seg", children: ["ask", "allow", "reject"].map((policy) => /* @__PURE__ */ jsx("button", { "data-active": thread2.policy === policy, onClick: () => onPolicy(policy), children: t2("policy." + policy) }, policy)) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "adeck-git-actions", children: [
      /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", onClick: onHandoff, children: t2("thread.handoff") }),
      thread2.status === "archived" ? /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: onUnarchive, children: t2("thread.unarchive") }) : /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: onArchive, children: t2("thread.archive") }),
      /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", onClick: onRemove, children: t2("thread.remove") })
    ] })
  ] });
}
function FragmentRow({ label, value, plain }) {
  return /* @__PURE__ */ jsxs(Fragment2, { children: [
    /* @__PURE__ */ jsx("dt", { children: label }),
    /* @__PURE__ */ jsx("dd", { className: plain ? "adeck-plain" : void 0, children: value })
  ] });
}
function NewThreadDialog({ repos, agents, threads, initialRepo, initialTask, onClose, onCreate, onAddRepo, loadBranches, loadRepos, t: t2 }) {
  const [liveRepos, setLiveRepos] = useState2(repos);
  useEffect(() => {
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
  const [repoPath, setRepoPath] = useState2(initialRepoPath !== "" ? initialRepoPath : repos.registered[0]?.path ?? "");
  const [newRepo, setNewRepo] = useState2("");
  useEffect(() => {
    if (repoPath === "" && repoList[0] !== void 0) setRepoPath(repoList[0].path);
  }, [liveRepos, repoPath, threads]);
  const [agentId, setAgentId] = useState2(agents.find((a) => a.available)?.id ?? agents[0]?.id ?? "");
  const [task, setTask] = useState2(initialTask ?? "");
  const [title, setTitle] = useState2("");
  const [worktree, setWorktree] = useState2(true);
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
  const [base, setBase] = useState2("");
  const [branches, setBranches] = useState2(null);
  const [policy, setPolicy] = useState2("ask");
  const [mode, setMode] = useState2("");
  const [error, setError] = useState2(null);
  const [creating, setCreating] = useState2(false);
  const agentModes = agents.find((a) => a.id === agentId)?.modes ?? (threads ?? []).find((th) => th.agentId === agentId && th.modes != null)?.modes ?? null;
  useEffect(() => {
    setBase("");
  }, [effectiveRepo]);
  useEffect(() => {
    setMode("");
  }, [agentId]);
  useEffect(() => {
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
      setError(t2("dialog.repoRequired"));
      return;
    }
    if (task.trim() === "") {
      setError(t2("dialog.taskRequired"));
      return;
    }
    setCreating(true);
    try {
      const body = await onCreate({ repoPath: effectiveRepo, agentId, task, title: title || void 0, worktree: worktree && !nonGit, base: base || void 0, policy, mode: mode || void 0 });
      if (body === null) setError(t2("toast.failed"));
    } finally {
      setCreating(false);
    }
  };
  return /* @__PURE__ */ jsx(
    Modal,
    {
      open: true,
      onClose,
      title: t2("dialog.title"),
      closeLabel: t2("common.close"),
      footer: /* @__PURE__ */ jsxs("div", { className: "adeck-dialog-actions", children: [
        /* @__PURE__ */ jsx(Button, { variant: "ghost", onClick: onClose, children: t2("dialog.cancel") }),
        /* @__PURE__ */ jsx(Button, { variant: "primary", disabled: creating, onClick: submit, children: t2("dialog.create") })
      ] }),
      children: /* @__PURE__ */ jsxs("div", { className: "adeck-dialog-body", children: [
        /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
          /* @__PURE__ */ jsx("label", { children: t2("dialog.repo") }),
          /* @__PURE__ */ jsx(
            Select,
            {
              label: t2("dialog.repo"),
              value: effectiveRepo,
              onChange: setRepoPath,
              options: [{ value: "", label: t2("dialog.repoPick") }, ...repoList.map((r) => ({ value: r.path, label: r.name + " \xB7 " + r.path })), ...(liveRepos?.suggestions ?? []).map((p) => ({ value: p, label: p }))]
            }
          ),
          /* @__PURE__ */ jsxs("div", { className: "adeck-git-row", style: { marginTop: 2 }, children: [
            /* @__PURE__ */ jsx("input", { className: "adeck-input", placeholder: t2("repos.placeholder"), value: newRepo, onChange: (event) => setNewRepo(event.target.value) }),
            /* @__PURE__ */ jsx(Button, { variant: "outline", size: "sm", style: { flex: "none" }, onClick: async () => {
              if (newRepo.trim() === "") return;
              const added = await onAddRepo(newRepo.trim());
              if (added !== null) {
                setRepoPath(added.path);
                setNewRepo("");
              }
            }, children: t2("repos.add") })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
          /* @__PURE__ */ jsx("label", { children: t2("dialog.agent") }),
          /* @__PURE__ */ jsx("div", { className: "adeck-agent-pick", children: agents.map((agent) => /* @__PURE__ */ jsxs(
            "button",
            {
              className: "adeck-agent-option",
              "data-selected": agent.id === agentId,
              "data-available": agent.available,
              disabled: !agent.available,
              onClick: () => setAgentId(agent.id),
              children: [
                /* @__PURE__ */ jsx(AgentGlyph, { agent: agent.id }),
                agent.name
              ]
            },
            agent.id
          )) })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "adeck-field-row", children: [
          /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
            /* @__PURE__ */ jsx("label", { children: t2("dialog.titleLabel") }),
            /* @__PURE__ */ jsx("input", { className: "adeck-input", value: title, onChange: (event) => setTitle(event.target.value) })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
            /* @__PURE__ */ jsx("label", { children: t2("dialog.policy") }),
            /* @__PURE__ */ jsx(Select, { label: t2("dialog.policy"), value: policy, onChange: setPolicy, options: ["ask", "allow", "reject"].map((p) => ({ value: p, label: t2("policy." + p) })) })
          ] }),
          agentModes !== null && /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
            /* @__PURE__ */ jsx("label", { children: t2("mode.label") }),
            /* @__PURE__ */ jsx(Select, { label: t2("mode.label"), value: mode, onChange: setMode, options: [{ value: "", label: t2("mode.default") }, ...agentModes.availableModes.map((m) => ({ value: m.id, label: m.name }))] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
          /* @__PURE__ */ jsx("label", { children: t2("dialog.task") }),
          /* @__PURE__ */ jsx("textarea", { className: "adeck-textarea", rows: 5, placeholder: t2("dialog.taskPlaceholder"), value: task, onChange: (event) => setTask(event.target.value) })
        ] }),
        /* @__PURE__ */ jsxs("label", { className: "adeck-check", children: [
          /* @__PURE__ */ jsx("input", { type: "checkbox", checked: worktree && !nonGit, disabled: nonGit, onChange: (event) => setWorktree(event.target.checked) }),
          t2("dialog.worktree"),
          nonGit && /* @__PURE__ */ jsxs("span", { className: "adeck-hint", children: [
            "\uFF08",
            t2("repos.nonGit"),
            "\uFF09"
          ] })
        ] }),
        worktree && /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
          /* @__PURE__ */ jsx("label", { children: t2("dialog.base") }),
          /* @__PURE__ */ jsx(Select, { label: t2("dialog.base"), value: base, onChange: setBase, options: [{ value: "", label: t2("dialog.baseDefault") }, ...(branches?.local ?? []).map((b) => ({ value: b, label: b }))] })
        ] }),
        error !== null && /* @__PURE__ */ jsx("div", { className: "adeck-error-row", children: error })
      ] })
    }
  );
}
function HandoffDialog({ thread: thread2, agents, onClose, onHandoff, t: t2 }) {
  const candidates = agents.filter((a) => a.available && a.id !== thread2.agentId);
  const [agentId, setAgentId] = useState2(candidates[0]?.id ?? "");
  const [note, setNote] = useState2("");
  return /* @__PURE__ */ jsx(
    Modal,
    {
      open: true,
      onClose,
      title: t2("thread.handoff"),
      closeLabel: t2("common.close"),
      footer: /* @__PURE__ */ jsxs("div", { className: "adeck-dialog-actions", children: [
        /* @__PURE__ */ jsx(Button, { variant: "ghost", onClick: onClose, children: t2("dialog.cancel") }),
        /* @__PURE__ */ jsx(Button, { variant: "primary", disabled: agentId === "", onClick: () => {
          onHandoff(agentId, note || void 0);
          onClose();
        }, children: t2("thread.handoffStart") })
      ] }),
      children: /* @__PURE__ */ jsxs("div", { className: "adeck-dialog-body", children: [
        /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
          /* @__PURE__ */ jsx("label", { children: t2("dialog.agent") }),
          /* @__PURE__ */ jsx("div", { className: "adeck-agent-pick", children: candidates.map((agent) => /* @__PURE__ */ jsxs("button", { className: "adeck-agent-option", "data-selected": agent.id === agentId, onClick: () => setAgentId(agent.id), children: [
            /* @__PURE__ */ jsx(AgentGlyph, { agent: agent.id }),
            agent.name
          ] }, agent.id)) })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "adeck-field", children: [
          /* @__PURE__ */ jsx("label", { children: t2("thread.handoffNote") }),
          /* @__PURE__ */ jsx("textarea", { className: "adeck-textarea", rows: 3, value: note, onChange: (event) => setNote(event.target.value) })
        ] })
      ] })
    }
  );
}
function ConfirmDeleteDialog({ thread: thread2, diff, onClose, onConfirm, onArchive, t: t2 }) {
  const [removeWorktree, setRemoveWorktree] = useState2(false);
  return /* @__PURE__ */ jsxs(
    Modal,
    {
      open: true,
      onClose,
      title: t2("thread.remove"),
      closeLabel: t2("common.close"),
      tone: "warning",
      description: thread2.title,
      footer: /* @__PURE__ */ jsxs("div", { className: "adeck-dialog-actions", children: [
        /* @__PURE__ */ jsx(Button, { variant: "ghost", onClick: onClose, children: t2("dialog.cancel") }),
        /* @__PURE__ */ jsx(Button, { variant: "ghost", onClick: () => {
          onArchive();
          onClose();
        }, children: t2("thread.archiveInstead") }),
        /* @__PURE__ */ jsx(Button, { variant: "outline", "data-danger": "true", disabled: thread2.status === "running" || thread2.status === "starting", onClick: () => {
          onConfirm(!removeWorktree);
          onClose();
        }, children: t2("thread.remove") })
      ] }),
      children: [
        (thread2.status === "running" || thread2.status === "starting") && /* @__PURE__ */ jsx("div", { className: "adeck-error-row", children: t2("delete.runningWarning") }),
        (diff?.files?.length ?? 0) + (diff?.untracked?.length ?? 0) > 0 && /* @__PURE__ */ jsx("div", { className: "adeck-error-row", children: t2("delete.dirtyWarning").replace("{n}", String((diff?.files?.length ?? 0) + (diff?.untracked?.length ?? 0))) }),
        thread2.worktree !== null && /* @__PURE__ */ jsxs("label", { className: "adeck-check", children: [
          /* @__PURE__ */ jsx("input", { type: "checkbox", checked: removeWorktree, onChange: (event) => setRemoveWorktree(event.target.checked) }),
          t2("thread.removeWorktree")
        ] })
      ]
    }
  );
}
function Toast({ toast }) {
  return /* @__PURE__ */ jsx("div", { className: "adeck-toast", "data-tone": toast.tone, children: toast.text });
}
function ToastStack({ toasts, onDismiss, onSnooze, t: t2 }) {
  useEffect(() => {
    if ((toasts ?? []).length === 0) return;
    const timer = setTimeout(() => {
      for (const x of toasts) {
        if (x.tone !== "error") onDismiss(x.id);
      }
    }, 5e3);
    return () => clearTimeout(timer);
  }, [toasts, onDismiss]);
  if ((toasts ?? []).length === 0) return null;
  return /* @__PURE__ */ jsxs("div", { className: "adeck-toast-stack", children: [
    toasts.map((x) => /* @__PURE__ */ jsxs("div", { className: "adeck-toast", "data-tone": x.tone, children: [
      /* @__PURE__ */ jsx("span", { children: x.text }),
      x.action !== void 0 && /* @__PURE__ */ jsx("button", { className: "adeck-toast-action", onClick: () => {
        x.action.run();
        onDismiss(x.id);
      }, children: x.action.label }),
      /* @__PURE__ */ jsx("button", { className: "adeck-toast-x", "aria-label": t2("toast.dismiss"), onClick: () => onDismiss(x.id), children: "\xD7" })
    ] }, x.id)),
    /* @__PURE__ */ jsx("button", { className: "adeck-toast-snooze", onClick: () => onSnooze(10), children: t2("toast.snooze") })
  ] });
}
function EmptyState({ agents, onNewThread, onRefreshAgents, t: t2 }) {
  const anyAvailable = agents.some((a) => a.available);
  return /* @__PURE__ */ jsxs("div", { className: "adeck-empty", children: [
    /* @__PURE__ */ jsxs("svg", { className: "adeck-empty-art", width: "120", height: "96", viewBox: "0 0 128 100", fill: "none", "aria-hidden": "true", children: [
      /* @__PURE__ */ jsx("path", { d: "M64 8 L104 28 L64 48 L24 28 Z", fill: "var(--dsw-alias-brand-primary)", opacity: "0.85" }),
      /* @__PURE__ */ jsx("path", { d: "M24 50 L64 70 L104 50", stroke: "var(--dsw-alias-brand-primary)", strokeWidth: "7", strokeLinejoin: "round", strokeLinecap: "round", opacity: "0.5" }),
      /* @__PURE__ */ jsx("path", { d: "M24 72 L64 92 L104 72", stroke: "var(--dsw-alias-brand-primary)", strokeWidth: "7", strokeLinejoin: "round", strokeLinecap: "round", opacity: "0.25" })
    ] }),
    /* @__PURE__ */ jsx("h2", { children: t2("empty.title") }),
    /* @__PURE__ */ jsx("p", { children: t2("empty.body") }),
    /* @__PURE__ */ jsxs("div", { className: "adeck-empty-steps", children: [
      /* @__PURE__ */ jsx("span", { className: "adeck-chip", children: t2("empty.step1") }),
      /* @__PURE__ */ jsx("span", { className: "adeck-chip", children: t2("empty.step2") }),
      /* @__PURE__ */ jsx("span", { className: "adeck-chip", children: t2("empty.step3") })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "adeck-empty-agents", children: agents.map((agent) => /* @__PURE__ */ jsxs("span", { className: "adeck-empty-agent", "data-available": agent.available, children: [
      /* @__PURE__ */ jsx(AgentGlyph, { agent: agent.id, size: 20 }),
      agent.name,
      /* @__PURE__ */ jsx("span", { className: "adeck-hint", children: agent.available ? t2("status.idle") : t2("dialog.unavailable") })
    ] }, agent.id)) }),
    !anyAvailable && /* @__PURE__ */ jsx("p", { className: "adeck-error-row", children: t2("empty.noAgents") }),
    /* @__PURE__ */ jsxs("div", { className: "adeck-git-row", style: { flex: "none" }, children: [
      /* @__PURE__ */ jsx(Button, { variant: "primary", onClick: onNewThread, children: t2("header.newThread") }),
      /* @__PURE__ */ jsx(Button, { variant: "ghost", onClick: onRefreshAgents, children: t2("header.refreshAgents") })
    ] })
  ] });
}

// src/client/DeckPage.jsx
import { Fragment as Fragment3, jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
function DeckPage(props) {
  const t2 = props.t;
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
  const [term, setTerm] = useState3({ text: "", offset: 0, running: false });
  const [branch, setBranch] = useState3(null);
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
  const thread2 = threads.find((x) => x.id === selectedId) ?? null;
  const dragRef = useRef2(null);
  useEffect2(() => {
    try {
      localStorage.setItem("adeck-widths", JSON.stringify({ left: leftWidth, right: rightWidth }));
    } catch {
    }
  }, [leftWidth, rightWidth]);
  useEffect2(() => {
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
  const [menuOpen, setMenuOpen] = useState3(false);
  const [gitBusy, setGitBusy] = useState3({});
  const [installBusy, setInstallBusy] = useState3(null);
  const [installLog, setInstallLog] = useState3(null);
  const [catalog, setCatalog] = useState3(null);
  const [mcpServers, setMcpServers] = useState3([]);
  const [remoteConns, setRemoteConns] = useState3([]);
  const [dshQuery, setDshQuery] = useState3("");
  const [dshSessions, setDshSessions] = useState3([]);
  const [paletteDsh, setPaletteDsh] = useState3([]);
  useEffect2(() => {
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
  useEffect2(() => {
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
  useEffect2(() => {
    if (dialog?.kind === "install") void props.catalog().then(setCatalog);
    if (dialog?.kind === "mcp" || dialog?.kind === "issues") void props.mcpServers().then(setMcpServers);
    if (dialog?.kind === "remote") void props.remoteList().then(setRemoteConns);
  }, [dialog, props]);
  const rootRef = useRef2(null);
  const swipeRef = useRef2(null);
  const [compact, setCompact] = useState3(false);
  const keyDefaults = { palette: "Cmd+Shift+K", newThread: "Cmd+Shift+N", toggleRight: "Cmd+Shift+R", toggleLeft: "Cmd+Shift+L", term: "Cmd+Shift+T", archiveThread: "Backspace", deleteThread: "Cmd+Backspace" };
  useEffect2(() => {
    try {
      localStorage.setItem("adeck-keymap", JSON.stringify(keymap));
    } catch {
    }
  }, [keymap]);
  useEffect2(() => {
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
      } else if (thread2 !== null && !(event.target instanceof HTMLElement && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA" || event.target.tagName === "SELECT" || event.target.isContentEditable))) {
        if (combo === bind("deleteThread")) {
          event.preventDefault();
          props.openConfirmDelete();
        } else if (combo === bind("archiveThread")) {
          event.preventDefault();
          if (thread2.status === "archived") props.unarchive(thread2.id);
          else props.archive(thread2.id);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [props, keymap, rightOpen, thread2]);
  useEffect2(() => {
    setTerm({ text: "", offset: 0, running: false, error: false });
  }, [thread2?.id]);
  useEffect2(() => {
    if (rightTab !== "term" || thread2 === null) return;
    let alive = true;
    let offset = 0;
    const tick = async () => {
      const body = await props.termRead(thread2.id, offset);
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
  }, [rightTab, thread2?.id, props]);
  useEffect2(() => {
    if (thread2 === null) {
      setBranch(null);
      return;
    }
    let alive = true;
    void props.branchInfo(thread2.id).then((body) => {
      if (alive) setBranch(body);
    });
    return () => {
      alive = false;
    };
  }, [thread2, props]);
  useEffect2(() => {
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
  return /* @__PURE__ */ jsxs2("div", { className: "adeck-page", ref: rootRef, "data-left": leftOpen ? "open" : "closed", children: [
    /* @__PURE__ */ jsxs2("header", { className: "adeck-header", "data-compact": compact ? "true" : "false", children: [
      /* @__PURE__ */ jsx2(Button, { variant: "ghost", size: "sm", className: "adeck-left-toggle", "aria-label": t2("left.toggle"), onClick: props.toggleLeft, children: /* @__PURE__ */ jsx2("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx2("path", { d: "M2 4 h12 M2 8 h12 M2 12 h12" }) }) }),
      /* @__PURE__ */ jsx2(
        Button,
        {
          variant: "ghost",
          size: "sm",
          "aria-label": t2("palette.title"),
          title: t2("palette.title") + " (Cmd+Shift+K)",
          onClick: () => props.setPaletteOpen(true),
          icon: /* @__PURE__ */ jsxs2("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", "aria-hidden": "true", children: [
            /* @__PURE__ */ jsx2("path", { d: "M5 5 h6 M5 8 h6 M5 11 h4" }),
            /* @__PURE__ */ jsx2("rect", { x: "2", y: "2", width: "12", height: "12", rx: "3" })
          ] })
        }
      ),
      /* @__PURE__ */ jsxs2("span", { className: "adeck-brand", children: [
        /* @__PURE__ */ jsx2("span", { className: "adeck-brand-mark", children: /* @__PURE__ */ jsxs2("svg", { width: "15", height: "15", viewBox: "0 0 128 128", "aria-hidden": "true", children: [
          /* @__PURE__ */ jsx2("path", { d: "M64 22 L104 42 L64 62 L24 42 Z", fill: "currentColor" }),
          /* @__PURE__ */ jsx2("path", { d: "M24 64 L64 84 L104 64 M24 86 L64 106 L104 86", fill: "none", stroke: "currentColor", strokeWidth: "10", strokeLinejoin: "round", strokeLinecap: "round", opacity: "0.7" })
        ] }) }),
        /* @__PURE__ */ jsx2("h1", { children: t2("panel") })
      ] }),
      /* @__PURE__ */ jsx2("span", { className: "adeck-sub", children: t2("header.subtitle") }),
      /* @__PURE__ */ jsx2("span", { className: "adeck-spacer" }),
      approvals.length > 0 && /* @__PURE__ */ jsxs2("button", { className: "adeck-stat adeck-approval-stat", onClick: () => {
        props.selectThread(approvals[0].threadId);
        setTimeout(() => document.getElementById("approval-" + approvals[0].id)?.scrollIntoView({ block: "center", behavior: "smooth" }), 350);
      }, children: [
        /* @__PURE__ */ jsx2("b", { children: approvals.length }),
        " ",
        t2("header.pendingApprovals")
      ] }),
      runningCount > 0 && /* @__PURE__ */ jsxs2("span", { className: "adeck-stat", children: [
        /* @__PURE__ */ jsx2("b", { children: runningCount }),
        " ",
        t2("header.running")
      ] }),
      /* @__PURE__ */ jsxs2("span", { className: "adeck-conn", children: [
        /* @__PURE__ */ jsx2("span", { className: "adeck-conn-dot", "data-state": connection }),
        t2("connection." + connection)
      ] }),
      /* @__PURE__ */ jsx2(Button, { variant: "primary", size: "sm", onClick: () => props.openNewThread(), children: t2("header.newThread") })
    ] }),
    /* @__PURE__ */ jsxs2("div", { className: "adeck-body", children: [
      /* @__PURE__ */ jsxs2("aside", { className: "adeck-left", style: { "--adeck-left-w": leftWidth + "px" }, children: [
        /* @__PURE__ */ jsx2(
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
            t: t2
          }
        ),
        /* @__PURE__ */ jsxs2("div", { className: "adeck-left-footer", children: [
          /* @__PURE__ */ jsx2("div", { className: "adeck-agent-chips", children: agents.map((agent) => /* @__PURE__ */ jsxs2(
            "button",
            {
              className: "adeck-agent-chip",
              "data-available": agent.available,
              title: agent.available ? agent.path ?? agent.name : agent.error ?? agent.name,
              onClick: () => props.openAgentConfig(agent.id),
              children: [
                /* @__PURE__ */ jsx2(AgentGlyph, { agent: agent.id, size: 12 }),
                agent.name
              ]
            },
            agent.id
          )) }),
          /* @__PURE__ */ jsx2(
            Button,
            {
              variant: "ghost",
              size: "sm",
              "aria-label": t2("install.title"),
              title: t2("install.title"),
              onClick: props.openInstall,
              icon: /* @__PURE__ */ jsx2("svg", { width: "13", height: "13", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx2("path", { d: "M8 3 v10 M3 8 h10" }) })
            }
          ),
          /* @__PURE__ */ jsx2(Button, { variant: "ghost", size: "sm", onClick: props.refreshAgents, children: t2("header.refreshAgents") })
        ] })
      ] }),
      /* @__PURE__ */ jsx2(
        "div",
        {
          className: "adeck-resizer",
          role: "separator",
          "aria-orientation": "vertical",
          "aria-label": t2("resize.left"),
          tabIndex: 0,
          onPointerDown: startDrag("left"),
          onDoubleClick: () => props.setLeftWidth(288),
          onKeyDown: (event) => {
            if (event.key === "ArrowLeft") props.setLeftWidth(Math.max(220, leftWidth - 16));
            if (event.key === "ArrowRight") props.setLeftWidth(Math.min(480, leftWidth + 16));
          }
        }
      ),
      /* @__PURE__ */ jsx2("main", { className: "adeck-center", onTouchStart: (event) => {
        const t3 = event.touches[0];
        swipeRef.current = { x: t3.clientX, y: t3.clientY, edge: t3.clientX < 28 || t3.clientX > window.innerWidth - 28 };
      }, onTouchEnd: (event) => {
        const start = swipeRef.current;
        if (start?.edge !== true) return;
        const dx = event.changedTouches[0].clientX - start.x;
        const dy = event.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2) props.goHistory(dx < 0 ? 1 : -1);
      }, children: thread2 === null ? /* @__PURE__ */ jsx2(EmptyState, { agents, onNewThread: () => props.openNewThread(), onRefreshAgents: props.refreshAgents, t: t2 }) : /* @__PURE__ */ jsxs2(Fragment3, { children: [
        /* @__PURE__ */ jsxs2("div", { className: "adeck-thread-head", children: [
          /* @__PURE__ */ jsx2(AgentGlyph, { agent: thread2.agentId, size: 18 }),
          /* @__PURE__ */ jsx2("span", { className: "adeck-title", children: thread2.title }),
          /* @__PURE__ */ jsx2("span", { className: "adeck-chip", "data-tone": "brand", children: thread2.agentId }),
          /* @__PURE__ */ jsxs2("span", { className: "adeck-status-pill", children: [
            /* @__PURE__ */ jsx2("span", { className: "adeck-dot", "data-status": thread2.status }),
            t2("status." + thread2.status)
          ] }),
          /* @__PURE__ */ jsx2(Button, { variant: "ghost", size: "sm", "aria-label": t2("history.back"), title: t2("history.back"), disabled: historyIndex <= 0, onClick: () => props.goHistory(-1), children: "\u2190" }),
          /* @__PURE__ */ jsx2(Button, { variant: "ghost", size: "sm", "aria-label": t2("history.forward"), title: t2("history.forward"), disabled: historyIndex >= historyLen - 1, onClick: () => props.goHistory(1), children: "\u2192" }),
          /* @__PURE__ */ jsxs2("div", { className: "adeck-menu", children: [
            /* @__PURE__ */ jsx2(Button, { variant: "ghost", size: "sm", onClick: () => setMenuOpen(!menuOpen), "aria-label": t2("menu.label"), children: "\u22EF" }),
            menuOpen && /* @__PURE__ */ jsxs2(Fragment3, { children: [
              /* @__PURE__ */ jsx2("div", { style: { position: "fixed", inset: 0, zIndex: 30 }, onClick: () => setMenuOpen(false) }),
              /* @__PURE__ */ jsxs2("div", { className: "adeck-menu-pop", children: [
                /* @__PURE__ */ jsx2("button", { className: "adeck-menu-item", onClick: () => {
                  setMenuOpen(false);
                  props.fork(thread2.id);
                }, children: t2("menu.fork") }),
                /* @__PURE__ */ jsx2("button", { className: "adeck-menu-item", onClick: () => {
                  setMenuOpen(false);
                  props.openHandoff();
                }, children: t2("thread.handoff") }),
                /* @__PURE__ */ jsx2("button", { className: "adeck-menu-item", onClick: () => {
                  setMenuOpen(false);
                  props.setDialog({ kind: "dsh-sessions" });
                }, children: t2("dsh.menu") }),
                thread2.status === "archived" ? /* @__PURE__ */ jsx2("button", { className: "adeck-menu-item", onClick: () => {
                  setMenuOpen(false);
                  props.unarchive(thread2.id);
                }, children: t2("thread.unarchive") }) : /* @__PURE__ */ jsx2("button", { className: "adeck-menu-item", onClick: () => {
                  setMenuOpen(false);
                  props.archive(thread2.id);
                }, children: t2("thread.archive") }),
                /* @__PURE__ */ jsx2("button", { className: "adeck-menu-item", "data-danger": "true", onClick: () => {
                  setMenuOpen(false);
                  props.openConfirmDelete();
                }, children: t2("thread.remove") })
              ] })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsx2(
          TimelineView,
          {
            events: events ?? [],
            approvals,
            onDecide: props.decide,
            thread: thread2,
            onPathClick: props.copyPath,
            resolveImage: (url) => props.resolveImage(url, thread2?.cwd),
            t: t2
          }
        ),
        /* @__PURE__ */ jsx2(
          Composer,
          {
            thread: thread2,
            draft,
            attachments: attachments[thread2.id] ?? [],
            onAttach: (att) => props.addAttachment(thread2.id, att),
            onRemoveAttach: (name) => props.removeAttachment(thread2.id, name),
            onMention: (query) => props.listFiles(thread2.id, query),
            onSend: (text, atts) => props.sendPrompt(thread2.id, text, atts),
            onCancel: () => props.cancel(thread2.id),
            onPolicy: {
              draft: (text) => props.setComposer(thread2.id, text),
              set: (policy) => props.setPolicy(thread2.id, policy),
              mode: (modeId) => props.setMode(thread2.id, modeId),
              model: (value) => props.setModel(thread2.id, value)
            },
            t: t2
          }
        )
      ] }) }),
      thread2 !== null && rightOpen && /* @__PURE__ */ jsx2(
        "div",
        {
          className: "adeck-resizer",
          role: "separator",
          "aria-orientation": "vertical",
          "aria-label": t2("resize.right"),
          tabIndex: 0,
          onPointerDown: startDrag("right"),
          onDoubleClick: () => props.setRightWidth(400),
          onKeyDown: (event) => {
            if (event.key === "ArrowLeft") props.setRightWidth(Math.min(560, rightWidth + 16));
            if (event.key === "ArrowRight") props.setRightWidth(Math.max(300, rightWidth - 16));
          }
        }
      ),
      thread2 !== null && /* @__PURE__ */ jsxs2("aside", { className: "adeck-right", "data-collapsed": rightOpen ? "false" : "true", style: { "--adeck-right-w": rightWidth + "px" }, children: [
        !rightOpen && /* @__PURE__ */ jsxs2("button", { className: "adeck-right-rail", "aria-label": t2("right.expand"), title: t2("right.expand"), onClick: () => props.setRightOpen(true), children: [
          /* @__PURE__ */ jsx2("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx2("path", { d: "M10 3 L5 8 l5 5" }) }),
          (diff?.files ?? []).length + (diff?.untracked ?? []).length > 0 && /* @__PURE__ */ jsx2("span", { className: "adeck-count", children: diff.files.length + diff.untracked.length })
        ] }),
        rightOpen && /* @__PURE__ */ jsxs2(Fragment3, { children: [
          /* @__PURE__ */ jsxs2("div", { className: "adeck-tabs", children: [
            /* @__PURE__ */ jsx2("button", { className: "adeck-tab", "data-active": rightTab === "changes", onClick: () => props.setRightTab("changes"), children: t2("diff.title") }),
            /* @__PURE__ */ jsx2("button", { className: "adeck-tab", "data-active": rightTab === "info", onClick: () => props.setRightTab("info"), children: t2("diff.info") }),
            /* @__PURE__ */ jsx2("button", { className: "adeck-tab", "data-active": rightTab === "term", onClick: () => props.setRightTab("term"), children: t2("term.title") }),
            /* @__PURE__ */ jsx2("span", { className: "adeck-spacer" }),
            /* @__PURE__ */ jsx2(Button, { variant: "ghost", size: "sm", "aria-label": t2("right.collapse"), title: t2("right.collapse"), onClick: () => props.setRightOpen(false), children: /* @__PURE__ */ jsx2("svg", { width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: /* @__PURE__ */ jsx2("path", { d: "M6 3 l5 5 -5 5" }) }) })
          ] }),
          rightTab === "changes" ? /* @__PURE__ */ jsx2(
            ChangesPanel,
            {
              thread: thread2,
              diff,
              loading: diffLoading,
              pr,
              busy: gitBusy,
              onRefresh: () => props.loadDiff(thread2.id),
              onRange: (range) => props.loadDiffRange(thread2.id, range),
              onRollback: (turn) => props.rollback(thread2.id, turn),
              view: diffView,
              onView: (v) => props.setDiffView(v),
              branch,
              onBranch: async (name, create) => {
                await props.switchBranch(thread2.id, name, create);
                void props.branchInfo(thread2.id).then(setBranch);
                void props.loadDiff(thread2.id);
              },
              onCommit: (message) => runGit("commit", () => props.commit(thread2.id, message || void 0)),
              onPush: () => runGit("push", () => props.push(thread2.id)),
              onPr: (body) => runGit("pr", () => props.openPr(thread2.id, body)),
              t: t2
            },
            thread2.id
          ) : rightTab === "term" ? /* @__PURE__ */ jsx2(
            TerminalPanel,
            {
              text: term.text,
              running: term.running,
              error: term.error,
              onWrite: (line) => void props.termWrite(thread2.id, line),
              onKill: () => {
                void props.termKill(thread2.id);
                setTerm({ text: "", offset: 0, running: false });
              },
              onClear: () => setTerm((prev) => ({ ...prev, text: "" })),
              t: t2
            }
          ) : /* @__PURE__ */ jsx2(
            InfoPanel,
            {
              thread: thread2,
              agents,
              onPolicy: (policy) => props.setPolicy(thread2.id, policy),
              onArchive: () => props.archive(thread2.id),
              onUnarchive: () => props.unarchive(thread2.id),
              onRemove: () => props.openConfirmDelete(),
              onHandoff: () => props.openHandoff(),
              t: t2
            }
          )
        ] })
      ] })
    ] }),
    dialog?.kind === "new-thread" && /* @__PURE__ */ jsx2(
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
        t: t2
      }
    ),
    dialog?.kind === "handoff" && thread2 !== null && /* @__PURE__ */ jsx2(
      HandoffDialog,
      {
        thread: thread2,
        agents,
        onClose: props.closeDialog,
        onHandoff: (agentId, note) => props.handoff(thread2.id, agentId, note),
        t: t2
      }
    ),
    dialog?.kind === "confirm-delete" && thread2 !== null && /* @__PURE__ */ jsx2(
      ConfirmDeleteDialog,
      {
        thread: thread2,
        diff,
        onClose: props.closeDialog,
        onConfirm: (keepWorktree) => props.remove(thread2.id, keepWorktree),
        onArchive: () => props.archive(thread2.id),
        t: t2
      }
    ),
    dialog?.kind === "remote" && /* @__PURE__ */ jsx2(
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
        t: t2
      }
    ),
    dialog?.kind === "issues" && /* @__PURE__ */ jsx2(
      IssuesDialog,
      {
        servers: mcpServers,
        onClose: props.closeDialog,
        onTools: (s) => props.mcpTools(s),
        onCall: (s, tool, args) => props.mcpCall(s, tool, args),
        onSeed: (seed) => props.setDialog({ kind: "new-thread", task: seed }),
        t: t2
      }
    ),
    dialog?.kind === "credentials" && /* @__PURE__ */ jsx2(
      CredentialsDialog,
      {
        onClose: props.closeDialog,
        onDescribe: (ref) => props.credDescribe(ref),
        onResolve: (ref) => props.credResolve(ref),
        onSet: (ref, value) => props.credSet(ref, value),
        onUnset: (ref) => props.credUnset(ref),
        t: t2
      }
    ),
    dialog?.kind === "mcp" && /* @__PURE__ */ jsx2(
      McpDialog,
      {
        servers: mcpServers,
        onClose: props.closeDialog,
        onRestart: (name) => void props.mcpRestart(name).then(() => props.mcpServers().then(setMcpServers)),
        onProbe: (name) => props.mcpProbe(name),
        t: t2
      }
    ),
    dialog?.kind === "keybindings" && /* @__PURE__ */ jsx2(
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
        t: t2
      }
    ),
    dialog?.kind === "dsh-sessions" && /* @__PURE__ */ jsx2(
      DshSessionsDialog,
      {
        sessions: dshSessions,
        query: dshQuery,
        onQuery: setDshQuery,
        onClose: props.closeDialog,
        onPick: (s) => void pickDshSession(s),
        t: t2
      }
    ),
    dialog?.kind === "install" && /* @__PURE__ */ jsx2(
      InstallDialog,
      {
        catalog,
        busyId: installBusy,
        log: installLog,
        onClose: props.closeDialog,
        t: t2,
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
    dialog?.kind === "agent-config" && /* @__PURE__ */ jsx2(
      AgentConfigDialog,
      {
        agents,
        initialAgent: dialog.agent,
        onClose: props.closeDialog,
        t: t2,
        loadConfigs: props.loadConfigs,
        readConfig: props.readConfig,
        saveConfig: props.saveConfig,
        restoreConfig: props.restoreConfig,
        copyPath: props.copyPath
      }
    ),
    dialog?.kind === "add-repo" && /* @__PURE__ */ jsx2(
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
        t: t2
      }
    ),
    paletteOpen && /* @__PURE__ */ jsx2(
      CommandPalette,
      {
        threads,
        t: t2,
        onClose: () => props.setPaletteOpen(false),
        onThread: (id) => props.selectThread(id),
        actions: [
          { id: "new", label: t2("palette.newThread"), run: () => props.openNewThread() },
          { id: "install", label: t2("install.title"), run: () => props.openInstall() },
          { id: "config", label: t2("config.title"), run: () => props.openAgentConfig(thread2?.agentId) },
          { id: "dsh", label: t2("dsh.title"), run: () => props.setDialog({ kind: "dsh-sessions" }) },
          { id: "keys", label: t2("keys.title"), run: () => props.setDialog({ kind: "keybindings" }) },
          { id: "mcp", label: t2("mcp.title"), run: () => props.setDialog({ kind: "mcp" }) },
          { id: "cred", label: t2("cred.title"), run: () => props.setDialog({ kind: "credentials" }) },
          { id: "issues", label: t2("issues.title"), run: () => props.setDialog({ kind: "issues" }) },
          { id: "remote", label: t2("remote.title"), run: () => props.setDialog({ kind: "remote" }) },
          { id: "theme-light", label: t2("theme.light"), run: () => props.setTheme("light") },
          { id: "theme-dark", label: t2("theme.dark"), run: () => props.setTheme("dark") },
          { id: "theme-system", label: t2("theme.system"), run: () => props.setTheme("system") },
          ...paletteDsh.map((s) => ({ id: "dsh-" + s.id, label: (s.title ?? s.id) + " \xB7 DSH", run: () => void pickDshSession(s) })),
          { id: "right", label: t2("palette.toggleRight"), run: () => props.setRightOpen(!rightOpen) },
          { id: "left", label: t2("palette.toggleLeft"), run: () => props.toggleLeft() },
          ...thread2 !== null ? [
            { id: "refresh", label: t2("palette.refreshDiff"), run: () => props.loadDiff(thread2.id) },
            { id: "fork", label: t2("menu.fork"), run: () => props.fork(thread2.id) },
            { id: "archive", label: thread2.status === "archived" ? t2("thread.unarchive") : t2("thread.archive"), run: () => thread2.status === "archived" ? props.unarchive(thread2.id) : props.archive(thread2.id) }
          ] : []
        ]
      }
    ),
    toast !== null && /* @__PURE__ */ jsx2(Toast, { toast }),
    /* @__PURE__ */ jsx2(ToastStack, { toasts, onDismiss: (id) => props.dismissToast(id), onSnooze: (m) => props.snoozeToasts(m), t: t2 })
  ] });
}

// src/client/locale.js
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

// tests/client/render.test.jsx
import { jsx as jsx3 } from "react/jsx-runtime";
var t = (key) => en[key] ?? key;
var noop = () => {
};
var asyncNull = async () => null;
function harness() {
  const store = createDeckStore();
  const instance = store.create();
  const props = {
    useStore: (selector) => selector(instance.getSnapshot()),
    actions: instance.actions,
    t,
    openNewThread: noop,
    openHandoff: noop,
    openConfirmDelete: noop,
    closeDialog: noop,
    selectThread: noop,
    createThread: asyncNull,
    sendPrompt: asyncNull,
    cancel: noop,
    setPolicy: noop,
    decide: noop,
    archive: noop,
    unarchive: noop,
    remove: noop,
    handoff: noop,
    loadDiff: noop,
    commit: asyncNull,
    push: noop,
    openPr: asyncNull,
    refreshAgents: noop,
    addRepo: asyncNull,
    loadBranches: async () => ({ ok: false }),
    setComposer: noop,
    setRightTab: noop,
    toast: noop
  };
  return { instance, props };
}
var thread = {
  id: "th_1",
  title: "Acceptance thread",
  repoPath: "/repo",
  agentId: "claude",
  cwd: "/repo/wt",
  worktree: { path: "/repo/wt", branch: "deck/th_1", base: "HEAD", baseCommit: "abc" },
  policy: "ask",
  status: "running",
  remoteSessionId: "sess-1",
  agentInfo: { name: "Claude", version: "2.1" },
  models: null,
  createdAt: 17e11,
  updatedAt: 17e11,
  lastError: null,
  lastStopReason: null,
  turnCount: 1
};
test("empty state renders", () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(DeckPage, { ...props }));
  assert.ok(html.includes("adeck-page"));
  assert.ok(html.includes(en["empty.title"]));
});
test("thread view renders timeline, approval, composer, changes panel", () => {
  const { instance, props } = harness();
  instance.actions.setSnapshot({
    threads: [thread],
    agents: [{ id: "claude", name: "Claude Code", kind: "builtin", available: true, path: "/bin/claude", notes: null, error: null, disabled: false }],
    repos: { registered: [{ path: "/repo", name: "repo", addedAt: 1 }], suggestions: [] },
    approvals: [{ id: "ap_1", threadId: "th_1", title: "Edit greet.js", options: [{ optionId: "o1", name: "Allow once", kind: "allow_once" }], createdAt: 1 }]
  });
  instance.actions.setEvents("th_1", [
    { seq: 1, ts: 1, type: "user_prompt", text: "change greeting", turn: 1 },
    { seq: 2, ts: 2, type: "agent_chunk", text: "Working on it", turn: 1, messageId: null },
    { seq: 3, ts: 3, type: "thought_chunk", text: "thinking", turn: 1, messageId: null },
    { seq: 4, ts: 4, type: "tool_call", toolCallId: "tc1", title: "Edit greet.js", kind: "edit", status: "in_progress", locations: [{ path: "/repo/wt/greet.js" }], content: [], rawInput: null, turn: 1 },
    { seq: 5, ts: 5, type: "plan", entries: [{ content: "edit file", priority: "high", status: "in_progress" }], turn: 1 },
    { seq: 6, ts: 6, type: "approval", approvalId: "ap_1", title: "Edit greet.js", options: [{ optionId: "o1", name: "Allow once", kind: "allow_once" }], status: "pending", turn: 1 }
  ]);
  instance.actions.setDiff("th_1", {
    base: "abc",
    mergeBase: "abc",
    files: [{ path: "greet.js", status: "M", additions: 1, deletions: 1 }],
    patch: "diff --git a/greet.js b/greet.js\n--- a/greet.js\n+++ b/greet.js\n@@ -1 +1 @@\n-Hello\n+Hi\n",
    truncated: false,
    untracked: []
  });
  const html = renderToString(/* @__PURE__ */ jsx3(DeckPage, { ...props }));
  assert.ok(html.includes("Acceptance thread"));
  assert.ok(html.includes("change greeting"));
  assert.ok(html.includes("Working on it"));
  assert.ok(html.includes("Edit greet.js"));
  assert.ok(html.includes(en["approval.title"]));
  assert.ok(html.includes("Allow once"));
  assert.ok(html.includes("greet.js"));
  assert.ok(html.includes("adeck-word-add"));
  assert.ok(html.includes(">Hi</span>"));
  assert.ok(html.includes(en["composer.placeholder"]));
  assert.ok(html.includes(en["git.commit"]));
});
test("dialogs render", () => {
  const { instance, props } = harness();
  instance.actions.setSnapshot({
    threads: [thread],
    agents: [{ id: "claude", name: "Claude Code", available: true }, { id: "codex", name: "Codex", available: true }],
    repos: { registered: [{ path: "/repo", name: "repo" }], suggestions: [] },
    approvals: []
  });
  instance.actions.setDialog({ kind: "new-thread" });
  let html = renderToString(/* @__PURE__ */ jsx3(DeckPage, { ...props }));
  assert.ok(html.includes(en["dialog.title"]));
  assert.ok(html.includes(en["dialog.task"]));
  instance.actions.setDialog({ kind: "handoff" });
  html = renderToString(/* @__PURE__ */ jsx3(DeckPage, { ...props }));
  assert.ok(html.includes(en["thread.handoff"]));
  instance.actions.setDialog({ kind: "confirm-delete" });
  html = renderToString(/* @__PURE__ */ jsx3(DeckPage, { ...props }));
  assert.ok(html.includes(en["thread.remove"]));
});
test("markdown: headings, fences, inline code, bold, links, lists", () => {
  const html = renderToString(/* @__PURE__ */ jsx3(Markdown, { text: "# Title\n\nsome `code` and **bold** and [link](https://x.y)\n\n- a\n- b\n\n```js\nlet x=1\n```\n" }));
  assert.ok(html.includes("<h1"));
  assert.ok(html.includes("adeck-codecard"));
  assert.ok(html.includes("adeck-inline"));
  assert.ok(html.includes("<strong>"));
  assert.ok(html.includes('href="https://x.y"'));
  assert.ok(html.includes("<ul>"));
  assert.ok(html.includes("adeck-tok-kw"));
  assert.ok(html.includes(">let</span>"));
  assert.ok(html.includes("adeck-tok-num"));
  assert.ok(html.includes("adeck-copy"));
});
test("new thread dialog preselects first registered repo", () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(NewThreadDialog, { repos: { registered: [{ path: "/x/demo", name: "demo", isGit: true }], suggestions: [] }, agents: [{ id: "claude", name: "Claude Code", available: true }], threads: [], onClose: () => {
  }, onCreate: () => {
  }, onAddRepo: () => {
  }, loadBranches: async () => ({ ok: true, body: { branches: [] } }), t: props.t }));
  assert.ok(html.includes("adeck-select-value") && html.includes("/x/demo"));
});
test("new thread dialog derives repos from threads when store empty", () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(NewThreadDialog, { repos: { registered: [], suggestions: [] }, agents: [{ id: "claude", name: "Claude Code", available: true }], threads: [{ id: "t1", repoPath: "/x/demo", agentId: "claude" }], onClose: () => {
  }, onCreate: () => {
  }, onAddRepo: () => {
  }, loadBranches: async () => ({ ok: true, body: { branches: [] } }), t: props.t }));
  assert.ok(html.includes("adeck-select-value") && html.includes("/x/demo"));
});
test("terminal panel renders input and controls", () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(TerminalPanel, { text: "$ ls\\nREADME.md", running: true, onWrite: () => {
  }, onKill: () => {
  }, onClear: () => {
  }, t: props.t }));
  assert.ok(html.includes("README.md"));
  assert.ok(html.includes("adeck-term-input"));
});
test("split diff renders two columns with word marks", () => {
  const { props } = harness();
  const lines = [
    { kind: "hunk", text: "@@ -1,2 +1,2 @@" },
    { kind: "ctx", text: " line1" },
    { kind: "del", text: "-old value" },
    { kind: "add", text: "+new value" }
  ];
  const html = renderToString(/* @__PURE__ */ jsx3(SplitDiff, { lines, t: props.t }));
  assert.ok(html.includes("adeck-split-col"));
  assert.ok(html.includes("adeck-word-del") || html.includes("adeck-word-add"));
});
test("branch bar renders current branch and switch", () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(BranchBar, { branch: { current: "main", branches: ["main", "dev"] }, onSwitch: () => {
  }, t: props.t }));
  assert.ok(html.includes("main"));
  assert.ok(html.includes('aria-haspopup="listbox"'));
});
test("keybindings dialog lists actions and defaults", () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(KeybindingsDialog, { keymap: {}, defaults: { palette: "Cmd+Shift+K", newThread: "Cmd+Shift+N", toggleRight: "Cmd+Shift+R", toggleLeft: "Cmd+Shift+L", term: "Cmd+Shift+T" }, onRebind: () => {
  }, onReset: () => {
  }, onClose: () => {
  }, t: props.t }));
  assert.ok(html.includes("Cmd+Shift+K"));
});
test("credentials dialog renders key value controls", () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(CredentialsDialog, { onClose: () => {
  }, onDescribe: async () => ({}), onResolve: async () => ({}), onSet: async () => {
  }, onUnset: async () => {
  }, t: props.t }));
  assert.ok(html.includes('type="password"'));
});
test("issues dialog shows empty state without configured servers", () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(IssuesDialog, { servers: [], onClose: () => {
  }, onTools: async () => [], onCall: async () => ({}), onSeed: () => {
  }, t: props.t }));
  assert.ok(html.includes(props.t("issues.none")));
});
test("toast stack renders snooze and dismiss", () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(ToastStack, { toasts: [{ id: 1, text: "hi", tone: "ok" }], onDismiss: () => {
  }, onSnooze: () => {
  }, t: props.t }));
  assert.ok(html.includes("hi"));
  assert.ok(html.includes(props.t("toast.snooze")));
});
test("config editor masks secrets until revealed", async () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(AgentConfigDialog, { agents: [{ id: "claude", name: "Claude" }], initialAgent: "claude", onClose: () => {
  }, loadConfigs: async () => ({ configs: [{ path: "/x/settings.json", label: "settings.json", exists: true }] }), readConfig: async () => ({ content: '{"env":{"ANTHROPIC_AUTH_TOKEN":"secret-token","OTHER":"ok"}}' }), saveConfig: async () => ({ ok: true }), restoreConfig: async () => ({ ok: true }), copyPath: () => {
  }, t: props.t }));
  assert.ok(!html.includes("secret-token"));
});
test("dsh sessions dialog renders list and search", () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(DshSessionsDialog, { sessions: [{ id: "session-x", title: "DSH chat", cwd: "/w", turns: 3 }], query: "", onQuery: () => {
  }, onClose: () => {
  }, onPick: () => {
  }, t: props.t }));
  assert.ok(html.includes("DSH chat"));
  assert.ok(html.includes("/w"));
});
test("handoff dialog renders target agents and note", () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(HandoffDialog, { thread, agents: [{ id: "codex", name: "Codex", available: true }], onClose: () => {
  }, onHandoff: () => {
  }, t: props.t }));
  assert.ok(html.includes("Codex"));
  assert.ok(html.includes("<textarea"));
});
test("delete dialog offers keep-worktree choice", () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(ConfirmDeleteDialog, { thread, onClose: () => {
  }, onConfirm: () => {
  }, t: props.t }));
  assert.ok(html.includes('type="checkbox"'));
});
test("install dialog tolerates wrapped catalog payload", () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(InstallDialog, { catalog: { catalog: [{ id: "x", name: "X", pkg: "x", desc: "", home: "", localInstalled: false, available: false }] }, busyId: null, log: null, onClose: () => {
  }, onInstall: () => {
  }, onUninstall: () => {
  }, t: props.t }));
  assert.ok(html.includes("Install"));
});
test("install dialog lists catalog packages and actions", () => {
  const { props } = harness();
  const html = renderToString(/* @__PURE__ */ jsx3(InstallDialog, { catalog: [{ id: "opencode", name: "OpenCode", pkg: "opencode-ai", desc: "d", home: "h", localInstalled: false, available: false }], busyId: null, log: null, onClose: () => {
  }, onInstall: () => {
  }, onUninstall: () => {
  }, t: props.t }));
  assert.ok(html.includes("OpenCode"));
  assert.ok(html.includes("opencode-ai"));
  assert.ok(html.includes("Install"));
});
test("config dialog renders agent selector and editor surface", () => {
  const html = renderToString(/* @__PURE__ */ jsx3(
    AgentConfigDialog,
    {
      agents: [{ id: "claude", name: "Claude Code" }],
      initialAgent: "claude",
      onClose: () => {
      },
      loadConfigs: async () => ({ configs: [] }),
      readConfig: async () => ({ content: "{}" }),
      saveConfig: async () => ({ ok: true }),
      restoreConfig: async () => ({ ok: true }),
      copyPath: () => {
      },
      t: harness().props.t
    }
  ));
  assert.ok(html.includes("Claude Code"));
  assert.ok(html.includes("adeck-select"));
});
test("archived thread disables composer and shows notice", () => {
  const { instance, props } = harness();
  instance.actions.setSnapshot({ threads: [{ ...thread, status: "archived" }], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] });
  instance.actions.select("th_1");
  const html = renderToString(/* @__PURE__ */ jsx3(DeckPage, { ...props }));
  assert.ok(html.includes("disabled"));
});
test("empty deck shows onboarding empty state", () => {
  const { instance, props } = harness();
  instance.actions.setSnapshot({ threads: [], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] });
  const html = renderToString(/* @__PURE__ */ jsx3(DeckPage, { ...props }));
  assert.ok(html.includes(en["empty.title"]));
});
test("panel resizers render as separators", () => {
  const { instance, props } = harness();
  instance.actions.setSnapshot({ threads: [thread], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] });
  instance.actions.select("th_1");
  const html = renderToString(/* @__PURE__ */ jsx3(DeckPage, { ...props }));
  assert.equal((html.match(/role="separator"/g) ?? []).length, 2);
});
test("word-level diff marks paired changes", () => {
  const { oldMarks, newMarks } = wordMarks("const a = 1", "const a = 2");
  assert.ok(oldMarks.some((m) => m.mark && m.text === "1"));
  assert.ok(newMarks.some((m) => m.mark && m.text === "2"));
  assert.ok(!newMarks.some((m) => m.mark && m.text === "const"));
});
test("markdown images resolve through workspace file route", () => {
  const html = renderToString(/* @__PURE__ */ jsx3(Markdown, { text: "![shot](swatch.png)", resolveImage: (url) => "/agent-deck/api/fs/file?path=/repo/" + url }));
  assert.ok(html.includes("<img"));
  assert.ok(html.includes("fs/file?path="));
  const http = renderToString(/* @__PURE__ */ jsx3(Markdown, { text: "![x](https://x.y/a.png)", resolveImage: (url) => url }));
  assert.ok(http.includes('src="https://x.y/a.png"'));
});
test("diff viewer caps render and offers more", () => {
  const lines = Array.from({ length: 500 }, (_, i) => ({ kind: "ctx", text: "line " + i }));
  const html = renderToString(/* @__PURE__ */ jsx3(DiffLines, { lines, t: (k) => k }));
  assert.ok(html.includes("diff.more"));
  assert.ok(!html.includes("line 499"));
});
test("markdown: callouts, tasks, path links", () => {
  const html = renderToString(/* @__PURE__ */ jsx3(Markdown, { text: "> **Warning**: careful\n\n- [x] done\n- [ ] todo\n\nsee `src/a.js` now", onPathClick: () => {
  }, copyLabel: "copy" }));
  assert.ok(html.includes("adeck-callout"));
  assert.ok(html.includes('data-tone="warn"'));
  assert.ok(html.includes("adeck-task"));
  assert.ok(html.includes("adeck-inline-link"));
});
test("markdown: blockquote, table, hr, ordered list", () => {
  const html = renderToString(/* @__PURE__ */ jsx3(Markdown, { text: "> quoted\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\n---\n\n1. first\n2. second\n" }));
  assert.ok(html.includes("<blockquote>"));
  assert.ok(html.includes("<table>"));
  assert.ok(html.includes("<hr"));
  assert.ok(html.includes("<ol>"));
});
test("new thread dialog preselects from store snapshot", () => {
  const { instance, props } = harness();
  instance.actions.setSnapshot({ threads: [thread], agents: [], repos: { registered: [{ path: "/repo", name: "repo", addedAt: 1 }], suggestions: [] }, approvals: [] });
  const html = renderToString(/* @__PURE__ */ jsx3(NewThreadDialog, { repos: instance.getSnapshot().repos, agents: [], threads: [thread], onClose: () => {
  }, onCreate: () => {
  }, onAddRepo: () => {
  }, loadBranches: async () => [], t: props.t }));
  assert.ok(html.includes("adeck-select-value") && html.includes("/repo"));
});
test("changes panel shows rollback button for turn range", () => {
  const { instance, props } = harness();
  instance.actions.setSnapshot({ threads: [thread], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] });
  instance.actions.setDiff("th_1", { base: "x", mergeBase: "x", files: [], patch: "", truncated: false, untracked: [], turns: [1], range: { from: null, to: 1 } });
  const html = renderToString(/* @__PURE__ */ jsx3(ChangesPanel, { thread, diff: instance.getSnapshot().diff.th_1, loading: false, pr: null, onRefresh: () => {
  }, onCommit: () => {
  }, onPush: () => {
  }, onPr: () => {
  }, onRange: () => {
  }, onRollback: () => {
  }, busy: {}, t: props.t }));
  assert.ok(html.includes("\u56DE\u6EDA\u5230\u6B64\u56DE\u5408") || html.includes("Roll back to this turn"));
});
test("command palette lists actions and threads", () => {
  const { instance, props } = harness();
  instance.actions.setSnapshot({ threads: [thread], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] });
  const html = renderToString(/* @__PURE__ */ jsx3(CommandPalette, { threads: [thread], actions: [{ id: "new", label: "New thread", run: () => {
  } }], onClose: () => {
  }, onThread: () => {
  }, t: props.t }));
  assert.ok(html.includes("New thread"));
  assert.ok(html.includes("Acceptance thread"));
});
test("composer shows attachment chips", () => {
  const { instance, props } = harness();
  instance.actions.setSnapshot({ threads: [thread], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] });
  const html = renderToString(/* @__PURE__ */ jsx3(Composer, { thread, draft: "hi", attachments: [{ name: "shot.png", mimeType: "image/png", data: "x" }], onSend: () => {
  }, onCancel: () => {
  }, onPolicy: { draft: () => {
  }, set: () => {
  }, mode: () => {
  }, model: () => {
  } }, onAttach: () => {
  }, onRemoveAttach: () => {
  }, onMention: async () => ({ files: [] }), t: props.t }));
  assert.ok(html.includes("shot.png"));
});
test("thread list groups by repository", () => {
  const { instance, props } = harness();
  instance.actions.setSnapshot({
    threads: [thread, { ...thread, id: "th_2", repoPath: "/other/repo", title: "other thread" }],
    agents: [],
    repos: { registered: [], suggestions: [] },
    approvals: []
  });
  const html = renderToString(/* @__PURE__ */ jsx3(DeckPage, { ...props }));
  assert.ok(html.includes("demo-repo") || html.includes("repo"));
  assert.ok(html.includes("other"));
  assert.ok(html.includes("adeck-repo-group"));
});
test("diff viewer renders line numbers", () => {
  const { instance, props } = harness();
  instance.actions.setSnapshot({ threads: [thread], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] });
  instance.actions.setDiff("th_1", {
    base: "abc",
    mergeBase: "abc",
    files: [{ path: "greet.js", status: "M", additions: 1, deletions: 0 }],
    patch: "diff --git a/greet.js b/greet.js\n--- a/greet.js\n+++ b/greet.js\n@@ -0,0 +5 @@\n+added line\n",
    truncated: false,
    untracked: []
  });
  const html = renderToString(/* @__PURE__ */ jsx3(DeckPage, { ...props }));
  assert.ok(html.includes("adeck-diff-num"));
  assert.ok(html.includes(">5</span>"));
  assert.ok(html.includes(">added</span>"));
  assert.ok(html.includes(">line</span>"));
});
test("endpoint error shows guidance hint", () => {
  const { instance, props } = harness();
  instance.actions.setSnapshot({ threads: [thread], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] });
  instance.actions.setEvents("th_1", [{ seq: 1, ts: 1, type: "error", message: "stream disconnected before completion: error sending request for url (http://x)" }]);
  const html = renderToString(/* @__PURE__ */ jsx3(DeckPage, { ...props }));
  assert.ok(html.includes("model endpoint failed to connect"));
});
test("archived thread shows unarchive and notice", () => {
  const { instance, props } = harness();
  instance.actions.setSnapshot({ threads: [{ ...thread, status: "archived" }], agents: [], repos: { registered: [], suggestions: [] }, approvals: [] });
  const html = renderToString(/* @__PURE__ */ jsx3(DeckPage, { ...props }));
  assert.ok(html.includes(en["composer.archived"]));
});
