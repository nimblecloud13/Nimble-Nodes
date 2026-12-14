/* Nimble Themes link for a ComfyUI node pack. Copy this one file into the pack's web folder; it never needs
   changing when themes are added, edited or removed.

       import { nimbleTheme, NIMBLE_THEMES } from "./nimble_theme_node.js";
       // in nodeCreated, once the panel's root element exists:
       const theme = nimbleTheme(node, root, { onChange: t => redraw() });
       theme.mountButton(buttonElement);   // the standard Theme button face; a click opens the Theme window
       theme.open(anchorElement);          // or open the Theme window from your own button

   Every theme, every custom theme, the global default and the Theme window itself come from the
   nimble_themes pack (custom_nodes/nimble_themes), so a change there shows on every Nimble node at once.
   When that pack is missing, the node simply wears plain Nimble and keeps working. */

const NIMBLE = {"id":"nimble","name":"Nimble","mode":"dark","vars":{"--bg":"#191c24","--bg-panel":"#13161e","--bg-card":"#1d2030","--bg-input":"#0e1018","--bg-hi":"#242840","--border":"#262b3c","--border-hi":"#333a54","--accent":"#f59e0b","--accent-hi":"#fbbf24","--accent-text":"#fbbf24","--accent-soft":"#fcd34d","--text":"#f2f4fc","--text-dim":"#c4cde4","--text-muted":"#8a96b8","--accent-rgb":"245,158,11","--accent-dim":"rgba(245,158,11,.09)","--accent-glow":"rgba(245,158,11,.22)","--on-accent":"#000","--green":"#4ade80","--red":"#f87171","--blue":"#60a5fa","--purple":"#c084fc","--backdrop":"rgba(8,9,13,.66)","--shadow":"rgba(0,0,0,.5)"}};

let core = null;
try {
    core = await import("/extensions/nimble_themes/nimble_themes.js");
} catch (e) {
    console.warn("[nimble themes] the nimble_themes pack is not installed; this node wears plain Nimble.", e);
}

export const NIMBLE_THEMES = core ? core.NIMBLE_THEMES : [NIMBLE];
export const themesReady = core ? core.ready : Promise.resolve();
export const nimbleThemeDefault = () => (core ? core.defaultId() : "nimble");

export function nimbleTheme(node, root, opts = {}) {
    if (core) return core.nimbleTheme(node, root, opts);
    // fallback: plain Nimble, nothing to pick
    const apply = () => {
        for (const k in NIMBLE.vars) root.style.setProperty(k, NIMBLE.vars[k]);
        root.style.colorScheme = "dark";
        if (!node.color) { node.color = NIMBLE.vars["--bg-panel"]; node.bgcolor = NIMBLE.vars["--bg"]; }
        try { opts.onChange?.(NIMBLE); } catch (_) {}
        return NIMBLE;
    };
    const a = {
        current: NIMBLE, get: () => "nimble", theme: () => NIMBLE, follows: () => true, apply, set: apply, follow: apply,
        open: () => console.warn("[nimble themes] themes need the nimble_themes pack in ComfyUI's custom_nodes folder."),
        mountButton(el) { el.textContent = "Nimble"; el.title = "Themes need the Nimble Themes pack (nimble_themes) in ComfyUI's custom_nodes folder."; return el; },
    };
    node.__nimbleTheme = a;
    apply();
    return a;
}
