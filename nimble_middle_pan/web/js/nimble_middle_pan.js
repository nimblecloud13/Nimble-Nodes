// Nimble Middle Pan - one on a workflow and the middle mouse button pans the canvas over every node's own panel.
// NimbleCloud13 | nimblecloud13@gmail.com | https://github.com/nimblecloud13
//
// Why middle-drag dies over a node's panel (the root cause, ComfyUI frontend 1.53.x, classic canvas):
// - The canvas is one <canvas> element. LiteGraph listens for the press that starts a pan on that element.
// - A node's own HTML (DOM widgets: text boxes, video previews, custom panels) is not drawn on the canvas. It sits in a
//   separate layer of HTML stacked ON TOP of it (div.dom-widget). A press there lands on that HTML, bubbles up through
//   its parents to <body>, and never reaches the <canvas>, so LiteGraph never sees it.
// - ComfyUI patches this only for its own widgets: its text box and markdown box call forwardMiddleButtonToCanvas(),
//   which hands middle presses, moves and releases straight to canvas.processMouseDown / Move / Up. A custom node's
//   panel never gets that call, and many panels also stop the press themselves (stopPropagation), so nothing upstream
//   can see it either.
// The fix here: one window-level listener in the capture phase, which runs before ANY element's own listener. While a
// Nimble Middle Pan node is on the workflow (and not bypassed or muted), a middle press over a node's own HTML is taken
// there and handed to the canvas exactly the way ComfyUI does it for its text box. Nothing else changes: left and right
// clicks, the wheel, typing, and middle presses over anything that is not part of a node (menus, the sidebar,
// dialogs, links) go where they went before.
import { app } from "/scripts/app.js";
import { nimbleTheme } from "./nimble_theme_node.js";
import { bigCorner } from "./nimble_corner_grab.js";

const TYPE = "NimbleMiddlePan";
const VERSION = "0.1.0";
const isLegacy = () => !window.LiteGraph?.vueNodesMode;
// Never a node's: menus, dialogs, the Theme window, links (a middle click on a link opens it in a new tab).
const NOT_A_NODE = "a[href], .litecontextmenu, .graphdialog, .comfy-modal, dialog, [role=dialog], [role=menu], [role=listbox], .nth, .nth-pick, .nth-toast";

function graphs() {
    const out = new Set();
    for (const g of [app.graph, app.canvas?.graph]) if (g) out.add(g);
    return [...out];
}
function panNodes() {
    const out = [];
    for (const g of graphs()) for (const n of g._nodes ?? g.nodes ?? []) if (n?.type === TYPE) out.push(n);
    return out;
}
const isOn = () => isLegacy() && panNodes().some((n) => (n.mode ?? 0) === 0);

// screen (client) point -> graph point
function toGraph(cx, cy) {
    const c = app.canvas, r = c.canvas.getBoundingClientRect();
    return c.ds.convertCanvasToOffset([cx - r.left, cy - r.top]);
}
// a node's box in graph units, title bar included
function nodeBox(n) {
    const th = n.flags?.collapsed ? 0 : (window.LiteGraph?.NODE_TITLE_HEIGHT ?? 30);
    const w = n.flags?.collapsed ? (n._collapsed_width ?? n.size[0]) : n.size[0];
    const h = n.flags?.collapsed ? 0 : n.size[1];
    return [n.pos[0], n.pos[1] - th, w, h + th];
}

// Is this element part of a node? (1) It is inside a DOM widget, the layer ComfyUI stacks over the canvas for nodes.
// (2) Or it is an extension's own element over a node: every box from it up to <body> (or up to the canvas's own
// container) lies inside the box of the node under the pointer. App chrome fails (2): somewhere up its chain is a
// sidebar, a toolbar or the app layout, far larger than a node.
function partOfNode(t, e) {
    if (!(t instanceof Element) || t.closest(NOT_A_NODE)) return false;
    if (t.closest(".dom-widget, [data-testid='dom-widgets']")) return true;
    const c = app.canvas, g = c.graph;
    if (!g) return false;
    const [gx, gy] = toGraph(e.clientX, e.clientY);
    const n = g.getNodeOnPos?.(gx, gy, c.visible_nodes);
    if (!n) return false;
    const [bx, by, bw, bh] = nodeBox(n), pad = 8 / (c.ds.scale || 1);
    const stop = c.canvas.parentElement;
    for (let el = t; el && el !== document.body && el !== stop && el !== document.documentElement; el = el.parentElement) {
        if (el === c.canvas) return false;
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        const [x0, y0] = toGraph(r.left, r.top), [x1, y1] = toGraph(r.right, r.bottom);
        if (x0 < bx - pad || y0 < by - pad || x1 > bx + bw + pad || y1 > by + bh + pad) return false;
    }
    return true;
}

let drag = null, lastEnd = 0;
function install() {
    if (window.__nimbleMiddlePan) return;
    window.__nimbleMiddlePan = VERSION;
    window.addEventListener("pointerdown", (e) => {
        if (e.button !== 1 || drag != null) return;
        const c = app.canvas;
        if (!c?.canvas || e.target === c.canvas || !isOn() || !partOfNode(e.target, e)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        drag = e.pointerId;
        try { c.processMouseDown(e); } catch (err) { drag = null; console.warn("[Nimble Middle Pan]", err); }
    }, true);
    window.addEventListener("pointermove", (e) => {
        if (drag == null || e.pointerId !== drag || e.target === app.canvas?.canvas) return;   // the canvas has it itself
        e.stopImmediatePropagation();
        try { app.canvas.processMouseMove(e); } catch (_) {}
    }, true);
    const end = (e) => {
        if (drag == null || e.pointerId !== drag) return;
        drag = null;
        lastEnd = performance.now();
        if (e.target === app.canvas?.canvas) return;
        e.stopImmediatePropagation();
        try { app.canvas.processMouseUp(e); } catch (_) {}
    };
    window.addEventListener("pointerup", end, true);
    window.addEventListener("pointercancel", end, true);
    // the browser's own middle-button actions (Firefox's autoscroll, a middle click) stay out of a pan
    for (const t of ["mousedown", "mouseup", "auxclick"]) {
        window.addEventListener(t, (e) => {
            if (e.button !== 1 || (drag == null && performance.now() - lastEnd > 400)) return;
            e.preventDefault();
            e.stopImmediatePropagation();
        }, true);
    }
}

const CSS = `
.dom-widget:has(>.nmp-wrap){pointer-events:none!important}
.nmp-wrap{box-sizing:border-box;width:100%;height:100%;padding:4px 10px 10px;display:flex;flex-direction:column;gap:7px;pointer-events:none;
  font:12.5px/1.4 'Segoe UI',system-ui,sans-serif;color:var(--text-dim)}
.nmp-head{flex:none;display:flex;align-items:center;gap:8px;min-width:0}
.nmp-thm{pointer-events:auto;flex:none;height:26px;padding:0 10px;border-radius:7px;border:1px solid var(--border-hi);background:var(--bg-card);
  color:var(--text-dim);font:600 12px/1 'Segoe UI',system-ui,sans-serif;cursor:pointer;transition:background .13s cubic-bezier(.4,0,.2,1),border-color .13s cubic-bezier(.4,0,.2,1)}
.nmp-thm:hover{background:var(--bg-hi);border-color:var(--accent)}
.nmp-state{flex:none;padding:3px 9px;border-radius:7px;font:700 12px/1.2 'Segoe UI',system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase}
.nmp-state.on{background:var(--accent);color:var(--on-accent);box-shadow:0 0 12px var(--accent-glow)}
.nmp-state.off{background:var(--bg-input);color:var(--text-muted);border:1px solid var(--border)}
.nmp-ver{margin-left:auto;font:12px/1 Consolas,monospace;color:var(--text-muted)}
.nmp-box{flex:1 1 auto;min-height:0;overflow:hidden;background:var(--bg-input);border:1px solid var(--border);border-radius:7px;padding:8px 10px}
.nmp-box b{color:var(--accent-text);font-weight:600}
`;
function injectCss() {
    if (document.getElementById("nmp-css")) return;
    const s = document.createElement("style");
    s.id = "nmp-css";
    s.textContent = CSS;
    document.head.append(s);
}
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

function build(node) {
    injectCss();
    const thm = el("button", "nmp-thm"); thm.type = "button"; thm.tabIndex = -1;
    const state = el("span", "nmp-state on", "On");
    const head = el("div", "nmp-head"); head.append(thm, state, el("span", "nmp-ver", "v" + VERSION));
    const box = el("div", "nmp-box");
    const root = el("div", "nmp-wrap"); root.append(head, box);
    const dom = node.addDOMWidget("nimble_middle_pan", "nmp", root, { serialize: false, hideOnZoom: false, margin: 0, getMinHeight: () => 80,
        getValue() { return ""; }, setValue() {} });
    dom.serialize = false;
    // the panel belongs to the node, like a stock node body: a press on it drags the node, a right-click opens its menu
    const baseWidgetOnPos = node.getWidgetOnPos;
    node.getWidgetOnPos = function (...args) {
        const w = baseWidgetOnPos?.apply(this, args);
        return w === dom ? undefined : w;
    };
    const theme = nimbleTheme(node, root, {});
    theme.mountButton(thm);
    bigCorner(node);

    let shown = "";
    const paint = () => {
        const mine = panNodes(), first = mine.find((n) => (n.mode ?? 0) === 0);
        const others = graphs().flatMap((g) => g._nodes ?? []).filter((n) => n !== node && n.type !== TYPE && n.widgets?.some((w) => w.element instanceof Element)).length;
        let on, html;
        if (!isLegacy()) { on = false; html = "Nodes 2.0 is on: ComfyUI's own node panels pass the middle button on there, so this node rests."; }
        else if ((node.mode ?? 0) !== 0) { on = false; html = first ? "Off here, but another <b>Nimble Middle Pan</b> on this workflow is on." : "Off (bypassed or muted). Middle-drag pans only over empty canvas."; }
        else {
            on = true;
            html = `Middle-drag pans the canvas over every node's own panel: <b>${others}</b> node${others === 1 ? "" : "s"} here ${others === 1 ? "has" : "have"} one.`
                + (mine.length > 1 && first !== node ? " Another Middle Pan node is on too; one is enough." : "");
        }
        const key = on + html;
        if (key === shown) return;
        shown = key;
        state.className = "nmp-state " + (on ? "on" : "off");
        state.textContent = on ? "On" : "Off";
        box.innerHTML = html;
    };
    paint();
    const timer = setInterval(paint, 1000);
    const onRemoved = node.onRemoved;
    node.onRemoved = function () { clearInterval(timer); return onRemoved?.apply(this, arguments); };
    setTimeout(() => { if (node.graph && (node.size[0] < 300 || node.size[1] < 112)) node.setSize([Math.max(node.size[0], 340), Math.max(node.size[1], 118)]); }, 0);
}

app.registerExtension({
    name: "nimble.middle_pan",
    setup() { install(); },
    beforeRegisterNodeDef(nodeType, nodeData) {
        if (nodeData?.name !== TYPE) return;
        nodeType.prototype.isVirtualNode = true;          // never sent with a run
        const created = nodeType.prototype.onNodeCreated;
        nodeType.prototype.onNodeCreated = function () {
            const r = created?.apply(this, arguments);
            build(this);
            return r;
        };
    },
});
