// The logo as an icon of Home Assistant, "cloudless:biome": in one color, the way Home Assistant draws icons,
// and as soon as the picture is there, in color on top of it.
// Apart from ICON, the same file is part of every Cloudless building block with an entry in the sidebar.
const ICON = {
  name: "biome",
  picture: "logo.svg",
  path: "M118.3 469.8L93.2 469.9L63.8 467.9L56.8 466L53.2 463.9L50.7 461.2L78.8 439.9L98.2 423.9L120.2 403.9L141.9 382.2L163.8 358.2L219.6 294.2L286.8 223.8L352.6 148.8L384.8 114.7L401.2 99.1L420.8 82.1L442.8 64.6L461.8 50.7L466 56.8L467.9 63.8L469.9 93.2L469.9 115.8L468.4 138.2L465.9 158.2L463.4 172.8L458.4 194.8L447.4 229.8L440.9 246.2L432.4 264.8L416 294.8L399.9 318.8L390.4 331.2L372.4 352.2L362.7 362.2L351.8 372.9L331.2 390.4L318.8 399.9L294.8 415.9L265.8 431.9L233.8 445.9L216.8 451.9L194.8 458.4L172.8 463.4L158.2 465.9L138.2 468.4Z",
  secondaryPath: "M50.7 461.2L48.1 458.8L46 455.2L44.1 448.2L42.1 418.8L42.6 387.2L45.1 360.2L48.6 339.2L53.6 317.2L60.1 295.2L67.6 274.2L75.1 256.8L85.1 236.2L95.1 218.8L108.6 198.2L119.7 183.2L135.1 164.8L149.8 149.3L164.2 135.6L183.2 119.6L198.2 108.6L217.2 96.1L237.2 84.6L254.2 76.2L274.2 67.6L298.2 59.1L317.2 53.6L347.2 47.1L368.8 44.1L387.2 42.6L418.2 42.1L448.2 44.1L455.2 46L461.2 50.2L458.8 52.9L431.2 73.6L406.8 94.1L384.8 114.7L372.5 127.2L348.6 153.2L286.8 223.8L225.1 288.2L163.8 358.2L135.1 389.2L119.2 404.8L98.2 423.9L78.8 439.9Z",
};

const shared = (window.cloudlessIcons ??= {});

if (!shared.add) {
  const icons = new Map();
  const waiting = new Map();
  const sheets = new Map();
  const ours = new WeakSet();
  let drawn = [];

  // Home Assistant asks here for icons that start with "cloudless:". Those of a script that is still loading come later.
  (window.customIcons ??= {}).cloudless = {
    getIcon: (name) =>
      icons.has(name)
        ? Promise.resolve(icons.get(name))
        : new Promise((resolve) => waiting.set(name, [...(waiting.get(name) || []), resolve])),
  };

  /** Put the picture over an icon that shows a logo, or take it away when it now shows something else. */
  const paint = (el) => {
    try {
      const sheet = sheets.get(el.path);
      const now = el.shadowRoot.adoptedStyleSheets;
      if (sheet ? now.includes(sheet) : !now.some((s) => ours.has(s))) return;
      el.shadowRoot.adoptedStyleSheets = [...now.filter((s) => !ours.has(s)), ...(sheet ? [sheet] : [])];
    } catch (_err) {
      // The icon stays in one color.
    }
  };

  const colorize = (path, url) => {
    const img = new Image();
    img.onload = () => {
      try {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(
          `:host { background-image: url("${url}"); background-position: center; background-size: contain; background-repeat: no-repeat; background-origin: content-box; } svg { visibility: hidden; }`,
        );
        ours.add(sheet);
        sheets.set(path, sheet);
        drawn = drawn.filter((ref) => ref.deref());
        drawn.forEach((ref) => paint(ref.deref()));
      } catch (_err) {
        // The icon stays in one color.
      }
    };
    img.src = url;
  };

  /** Entries of the sidebar that were drawn before "cloudless:" was known stay empty, so they ask again. */
  const askAgain = (name) => {
    const main = document.querySelector("home-assistant")?.shadowRoot?.querySelector("home-assistant-main");
    for (const el of main?.shadowRoot?.querySelector("ha-sidebar")?.shadowRoot?.querySelectorAll("ha-icon") || []) {
      if (el.icon !== `cloudless:${name}` || el.shadowRoot?.querySelector("ha-svg-icon")?.path) continue;
      el.icon = undefined;
      // Home Assistant remembers that it did not know the icon.
      el._legacy = false;
      el.updateComplete?.then(() => (el.icon = `cloudless:${name}`));
    }
  };

  shared.get = (name) => icons.get(name);
  shared.add = ({ name, path, secondaryPath }, url) => {
    if (icons.has(name)) return;
    const icon = { path, secondaryPath, viewBox: "0 0 512 512" };
    icons.set(name, icon);
    waiting.get(name)?.forEach((resolve) => resolve(icon));
    waiting.delete(name);
    colorize(path, url);
    askAgain(name);
  };

  customElements
    .whenDefined("ha-svg-icon")
    .then(() => {
      const proto = customElements.get("ha-svg-icon").prototype;
      const updated = proto.updated;
      proto.updated = function (...args) {
        updated?.apply(this, args);
        // Remembered only until the picture is there.
        if (!sheets.has(this.path) && [...icons.values()].some((i) => i.path === this.path)) drawn.push(new WeakRef(this));
        paint(this);
      };
    })
    .catch(() => {});
}

shared.add(ICON, new URL(ICON.picture, import.meta.url).href + new URL(import.meta.url).search);
