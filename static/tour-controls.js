// Site-owned controls layered over the preserved production bundle.
const zoomTranslations = {
  en: {'화면 확대 축소':'View zoom','축소':'Zoom out','확대':'Zoom in','원래 크기':'Reset'},
  ja: {'화면 확대 축소':'画面の拡大・縮小','축소':'縮小','확대':'拡大','원래 크기':'リセット'},
  'zh-Hans': {'화면 확대 축소':'视角缩放','축소':'缩小','확대':'放大','원래 크기':'重置'},
  'zh-Hant': {'화면 확대 축소':'視角縮放','축소':'縮小','확대':'放大','원래 크기':'重設'}
};
export function createTranslator(initial, language = 'ko') {
  let active = initial;
  let activeLanguage = language;
  const originals = new Map();
  const translate = (value, context) => {
    const result = zoomTranslations[activeLanguage]?.[value] ?? active(value, context);
    if (typeof value === 'string' && typeof result === 'string' && (result !== value || context)) originals.set(result, {value, context});
    return result;
  };
  return {
    translate,
    set(next, language = activeLanguage) { active = next; activeLanguage = language; },
    describe(value) {
      const visited = new Set();
      let context;
      while (originals.has(value) && !visited.has(value)) {
        visited.add(value);
        const entry = originals.get(value);
        context ??= entry.context;
        value = entry.value;
      }
      return {value, context};
    },
    original(value) { return this.describe(value).value; }

  };
}

export function observeTranslations(root, translator) {
  const skip = 'script,style,textarea,[contenteditable="true"],[translate="no"],[data-no-translate]';
  const attrs = ['aria-label', 'aria-description', 'aria-valuetext', 'title', 'alt', 'placeholder'];
  const texts = new WeakMap();
  const attributes = new WeakMap();
  function render(node) {
    if (node.nodeType === 3) {
      if (node.parentElement?.closest(skip)) return;
      const previous = texts.get(node);
      const source = previous?.rendered === node.nodeValue ? previous.source : translator.describe(node.nodeValue);
      const rendered = translator.translate(source.value, source.context);
      if (node.nodeValue !== rendered) node.nodeValue = rendered;
      texts.set(node, {source, rendered});
      return;
    }
    if (node.nodeType !== 1 || node.matches(skip)) return;
    let saved = attributes.get(node);
    if (!saved) attributes.set(node, saved = new Map());
    for (const name of attrs) {
      if (!node.hasAttribute(name)) continue;
      const value = node.getAttribute(name);
      const previous = saved.get(name);
      const source = previous?.rendered === value ? previous.source : translator.describe(value);
      const rendered = translator.translate(source.value, source.context);
      if (value !== rendered) node.setAttribute(name, rendered);
      saved.set(name, {source, rendered});
    }
    for (const child of node.childNodes) render(child);
  }
  const options = {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attrs};
  const observer = new MutationObserver(records => {
    observer.disconnect();
    const changed = new Set();
    for (const record of records) {
      if (record.type === 'childList') for (const child of record.addedNodes) changed.add(child);
      else changed.add(record.target);
    }
    for (const node of changed) if (root.contains(node)) render(node);
    observer.observe(root, options);
  });
  function refresh() {
    observer.disconnect();
    render(root);
    observer.observe(root, options);
  }
  refresh();
  return {refresh, disconnect: () => observer.disconnect()};
}

export function zoomBounds(player) {
  return player?.photoCrop ? [0.66, 1.6] : [0.5, 3];
}
export function changeZoom(player, factor) {
  if (!player?.camera || typeof player.setZoom !== 'function') return null;
  const [min, max] = zoomBounds(player);
  const value = Math.max(min, Math.min(max, factor === 0 ? 1 : player.camera.zoom * factor));
  player.setZoom(value);
  return value;
}
export function installZoomControls(getPlayer) {
  const out = document.getElementById('tourZoomValue');
  const minus = document.getElementById('tourZoomOut');
  const plus = document.getElementById('tourZoomIn');
  const reset = document.getElementById('tourZoomReset');
  function refresh() {
    const player = getPlayer();
    const value = player?.camera?.zoom ?? 1;
    const [min, max] = zoomBounds(player);
    const text = Math.round(value * 100) + '%';
    if (out.textContent !== text) out.textContent = text;
    minus.disabled = !player || value <= min + 0.001;
    plus.disabled = !player || value >= max - 0.001;
    reset.disabled = !player || Math.abs(value - 1) < 0.001;
  }
  for (const [button, factor] of [[minus, 1 / 1.15], [plus, 1.15], [reset, 0]]) {
    button.addEventListener('click', () => { changeZoom(getPlayer(), factor); refresh(); });
  }
  document.addEventListener('tourzoomchange', refresh);
  new MutationObserver(refresh).observe(document.getElementById('game'), {attributes: true, attributeFilter: ['hidden']});
  refresh();
}
