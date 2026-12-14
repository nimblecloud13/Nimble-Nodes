// Nimble corner grab - a larger, invisible grab area for the bottom-right resize corner of a ComfyUI node.
// NimbleCloud13 | nimblecloud13@gmail.com | https://github.com/nimblecloud13
//
// The canvas only lets a node be resized from a small square inside its corner, measured in canvas units, so it
// shrinks to a few pixels when the canvas is zoomed out. bigCorner(node) adds a zone OUTSIDE the corner that stays
// GRAB pixels on screen at any zoom. Nothing is drawn and the node looks the same. The resize itself is the
// canvas's own (same cursor, same minimum size, same snapping, same undo step).
//
// Classic canvas only. In Nodes 2.0 the zone is off and the node keeps that mode's own handle.
//
// It does not get in the way of anything:
// - the zone lies outside the node, so it cannot cover a control, a text box or a jack of the node itself;
// - another node under the pointer keeps the click;
// - it is off while a wire is being dragged, while Ctrl, Alt or the Windows key is held, for the middle and
//   right mouse buttons, and for a node that is collapsed, pinned or not resizable. Shift is let through:
//   Shift + corner drag resizes a zoomable Nimble node's layout (nimble_zoom.js).
//
// Use in any pack: copy this file into the pack's web/js folder, then
//     import { bigCorner } from "./nimble_corner_grab.js";
//     bigCorner(node);        // once per node, for example in onNodeCreated
// The file registers nothing by itself, so several packs can each carry a copy.
import { app } from "/scripts/app.js";

const GRAB = 24;                        // how far the zone reaches outside the corner, in screen pixels at any zoom
const INSIDE = 15;                      // the canvas's own corner square inside the node, in canvas units

// What the pointer is doing right now, noted before the canvas sees the event. One shared note for every copy of
// this file on the page.
const P = window.__nimbleCornerGrab || (window.__nimbleCornerGrab = watchPointer());
function watchPointer() {
    const p = { held: false, button: 0 };
    const keys = (e) => { p.held = e.ctrlKey || e.altKey || e.metaKey; };
    window.addEventListener("pointermove", (e) => { keys(e); if (!e.buttons) p.button = 0; }, true);
    window.addEventListener("pointerdown", (e) => { keys(e); p.button = e.button; }, true);
    window.addEventListener("pointerup", () => { p.button = 0; }, true);
    return p;
}

export function bigCorner(node) {
    if (!node || node.__nimbleCorner) return;
    node.__nimbleCorner = true;
    const proto = Object.getPrototypeOf(node);
    const baseInside = node.isPointInside, baseDirection = node.findResizeDirection;
    if (typeof baseInside !== "function" || typeof baseDirection !== "function") return;   // a frontend without these: leave the node as it is

    // x, y in canvas coordinates: is the point in the extra zone outside the bottom-right corner?
    function inZone(x, y) {
        if (P.held || P.button !== 0) return false;
        if (window.LiteGraph?.vueNodesMode) return false;       // Nodes 2.0 has its own handle; the zone is off there
        if (node.resizable === false || node.flags?.collapsed || node.flags?.pinned) return false;
        const canvas = app.canvas;
        if (!canvas || canvas.read_only || canvas.linkConnector?.isConnecting || canvas.connecting_links?.length) return false;
        const b = node.boundingRect;
        if (!b) return false;
        const right = b[0] + b[2], bottom = b[1] + b[3], reach = GRAB / (canvas.ds?.scale || 1);
        if (x < right - INSIDE || x > right + reach || y < bottom - INSIDE || y > bottom + reach) return false;
        if (x <= right && y <= bottom) return false;            // inside the node: the canvas's own corner, untouched
        for (const other of node.graph?.nodes ?? []) {          // a node lying there keeps what is its own
            if (other !== node && proto.isPointInside.call(other, x, y)) return false;
        }
        return true;
    }
    node.isPointInside = function (x, y) {
        return baseInside.call(this, x, y) || inZone(x, y);
    };
    node.findResizeDirection = function (x, y) {
        return baseDirection.call(this, x, y) ?? (inZone(x, y) ? "SE" : undefined);
    };
}
