
globalThis.window = globalThis;
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
globalThis.document = { createElement: () => ({ style: {}, setAttribute(){}, appendChild(){} }), head: { appendChild(){} }, body: { setAttribute(){}, removeAttribute(){} }, addEventListener(){}, removeEventListener(){} };
globalThis.ResizeObserver = class { observe(){} disconnect(){} };
globalThis.EventSource = class { constructor(){} close(){} };
globalThis.fetch = async () => ({ ok: true, json: async () => ({}) });
try { Object.defineProperty(globalThis, 'navigator', { value: { language: 'zh-CN' }, configurable: true }); } catch { /* keep built-in */ }
let loaded = null;
globalThis.window.__ModuleLoader__ = { load: (desc) => { loaded = desc; } };
await import('/Users/wilson/Documents/Code/dsh-agent-deck/lib/client.js');
const req = (name) => new Proxy(function(){}, { get: (t, k) => (k === Symbol.toPrimitive ? () => name : req(name + '.' + String(k))), apply: () => req(name + '()') });
const mod = loaded.factory(req);
console.log('exports:', Object.keys(mod).join(','));
const ctx = new Proxy({}, { get: (t, k) => { if (k === 'then') return undefined; return (...a) => ctx; } });
try { mod.apply(ctx); console.log('APPLY OK'); } catch (e) { console.log('APPLY THROW:', e.message); console.log((e.stack||'').split('\n').slice(0,4).join('\n')); }
