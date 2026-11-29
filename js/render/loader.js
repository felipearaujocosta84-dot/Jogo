/* FOOTBALL CAREER 3D - carregamento do Babylon.js
   No navegador: CDNs públicos (cdnjs primeiro). No APK/offline: arquivo local libs/babylon.js. */
(function (FC) {
  'use strict';
  const CDN = [
    ['https://cdnjs.cloudflare.com/ajax/libs/babylonjs/8.20.0/babylon.js', 70000],
    ['https://cdn.jsdelivr.net/npm/babylonjs@8.22.2/babylon.js', 50000],
    ['https://unpkg.com/babylonjs@8.22.2/babylon.js', 50000],
    ['https://cdn.jsdelivr.net/npm/babylonjs@8.0.0/babylon.js', 50000],
    ['https://cdn.babylonjs.com/babylon.js', 50000]
  ];
  const LOADERS = [
    'https://cdn.jsdelivr.net/npm/babylonjs-loaders@8.22.2/babylonjs.loaders.min.js',
    'https://cdn.babylonjs.com/loaders/babylonjs.loaders.min.js'
  ];

  function localFirst() {
    return !!((FC.ASSETS && FC.ASSETS.localBabylon) || window.Capacitor || location.protocol === 'file:');
  }

  function addScript(src, timeoutMs, cors) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      if (cors) s.crossOrigin = 'anonymous';
      s.src = src; s.async = true;
      const timer = setTimeout(() => { s.onload = s.onerror = null; reject(new Error('tempo esgotado ao baixar ' + src)); }, timeoutMs || 50000);
      s.onload = () => { clearTimeout(timer); resolve(src); };
      s.onerror = () => { clearTimeout(timer); s.remove(); reject(new Error('não foi possível baixar ' + src)); };
      document.head.appendChild(s);
    });
  }

  const has = () => !!(window.BABYLON && window.BABYLON.Engine);

  FC.Loader = {
    source: null, tried: [],
    async loadBabylon(onTry) {
      if (has()) { this.source = 'pré-carregado'; return true; }
      const list = (localFirst() ? [['libs/babylon.js', 20000, false]] : []).concat(CDN.map((c) => [c[0], c[1], true]));
      let lastErr = null;
      for (let i = 0; i < list.length; i++) {
        const [src, ms, cors] = list[i];
        if (onTry) onTry(src, i + 1, list.length);
        try { await addScript(src, ms, cors); } catch (e) { lastErr = e; this.tried.push(e.message); console.warn(e.message); }
        if (has()) { this.source = src; return true; }
      }
      throw lastErr || new Error('nenhuma fonte do motor 3D respondeu');
    },
    async loadGLTFSupport() {
      const ok = () => !!(BABYLON.SceneLoader && BABYLON.SceneLoader.IsPluginForExtensionAvailable && BABYLON.SceneLoader.IsPluginForExtensionAvailable('.glb'));
      if (ok()) return true;
      const list = (localFirst() ? ['libs/babylonjs.loaders.min.js'] : []).concat(LOADERS);
      for (const src of list) { try { await addScript(src, 40000, src.indexOf('http') === 0); } catch (e) { /* tenta a próxima */ } if (ok()) return true; }
      return false;
    }
  };
})(window.FC = window.FC || {});
