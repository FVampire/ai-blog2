export const skins = {
  notebook: { name: "笔记本", mode: null },
  goblin: { name: "哥布林核", mode: "light" },
  dream: { name: "梦核", mode: "light" },
  cozy: { name: "温馨", mode: "light" },
  scifi: { name: "科幻", mode: "dark" },
} as const;

export type Skin = keyof typeof skins;
export type Mode = "light" | "dark";
export const skinIds = Object.keys(skins) as Skin[];

// Keep the notebook/admin preference independent of the illustrated themes.
// Run before first paint, including when storage is disabled.
export const themeScript = `(function () {
  var root = document.documentElement.dataset;
  var modes = ${JSON.stringify(Object.fromEntries(skinIds.map((id) => [id, skins[id].mode])))};
  var mode, skin;
  try {
    mode = localStorage.getItem('site-theme');
    skin = localStorage.getItem('site-skin');
  } catch (e) {}
  if (mode !== 'light' && mode !== 'dark') {
    mode = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  root.notebookMode = mode;
  if (!location.pathname.startsWith('/admin') && Object.hasOwn(modes, skin) && modes[skin]) {
    root.skin = skin;
    mode = modes[skin];
  }
  root.theme = mode;
})();`;
