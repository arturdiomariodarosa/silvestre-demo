
(function () {
  const KEY = 'silvestre.uiScale';
  const MIN = 0.85, MAX = 1.6;
  const canvas = document.getElementById('unity-canvas');
  const overlay = document.getElementById('unity-loading-overlay');
  const progressEl = document.getElementById('unity-progress');
  const bar = document.getElementById('unity-bar');
  let zoom = 1;

  function normalize(value) {
    if (value === null || value === undefined || value === '') return 1;
    const n = Number(value);
    if (!Number.isFinite(n)) return 1;
    return Math.round(Math.min(MAX, Math.max(MIN, n)) * 100) / 100;
  }
  function renderZoom() {
    document.getElementById('zoom-value').textContent = Math.round(zoom * 100) + '%';
    document.getElementById('zoom-out').disabled = zoom <= MIN;
    document.getElementById('zoom-in').disabled = zoom >= MAX;
  }
  function changeZoom(value, persist) {
    zoom = normalize(value);
    window.__silvestreUiZoom = zoom;
    renderZoom();
    if (persist !== false) {
      try { localStorage.setItem(KEY, String(zoom)); } catch (e) {}
    }
  }
  try { zoom = normalize(localStorage.getItem(KEY)); } catch (e) {}
  window.__silvestreUiZoom = zoom;
  renderZoom();
  document.getElementById('zoom-in').onclick = () => changeZoom(zoom + 0.15);
  document.getElementById('zoom-out').onclick = () => changeZoom(zoom - 0.15 < MIN ? MIN : zoom - 0.15);
  document.getElementById('zoom-reset').onclick = () => changeZoom(1);
  document.getElementById('reset-demo').onclick = () => {
    if (window.SilvestreStatic) window.SilvestreStatic.reset();
    location.reload();
  };

  let frame = 0, last = '';
  function resize() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      const key = [width, height, dpr].join(':');
      if (width > 0 && height > 0 && key !== last) {
        last = key;
        window.dispatchEvent(new Event('resize'));
        const tw = Math.round(width * dpr), th = Math.round(height * dpr);
        if (Math.abs(canvas.width - tw) > 1) canvas.width = tw;
        if (Math.abs(canvas.height - th) > 1) canvas.height = th;
      }
    });
  }
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize);
  window.visualViewport && window.visualViewport.addEventListener('resize', resize);

  let startDistance = 0, startZoom = 1, pinching = false;
  const distance = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const consume = e => { if (e.cancelable) e.preventDefault(); e.stopPropagation(); };
  window.addEventListener('touchstart', e => {
    if (e.touches.length >= 2 && (pinching || canvas.contains(e.target))) {
      if (window.visualViewport && window.visualViewport.scale > 1.01) return;
      pinching = true; startDistance = distance(e.touches); startZoom = window.__silvestreUiZoom || 1; consume(e);
    }
  }, { capture: true, passive: false });
  window.addEventListener('touchmove', e => {
    if (!pinching) return;
    consume(e);
    if (e.touches.length >= 2 && startDistance > 0) changeZoom(startZoom * distance(e.touches) / startDistance, false);
  }, { capture: true, passive: false });
  window.addEventListener('touchend', e => {
    if (!pinching) return;
    consume(e);
    if (e.touches.length < 2) { changeZoom(window.__silvestreUiZoom || 1, true); startDistance = 0; }
    if (e.touches.length === 0) pinching = false;
  }, { capture: true, passive: false });

  window.__silvestreOpenMobileInput = function (label, value, isPassword, onDone) {
    const wrap = document.getElementById('mobile-modal');
    const input = document.getElementById('mobile-input');
    document.getElementById('mobile-label').textContent = label || 'Digitar texto';
    input.type = isPassword ? 'password' : 'text';
    input.value = value || '';
    wrap.hidden = false;
    input.focus();
    const done = ok => {
      wrap.hidden = true;
      if (ok) onDone(input.value);
    };
    document.getElementById('mobile-ok').onclick = () => done(true);
    document.getElementById('mobile-cancel').onclick = () => done(false);
  };

  window.addEventListener('silvestre-unity-state', () => { overlay.hidden = true; });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  }

  const script = document.createElement('script');
  script.src = './Build/unity.loader.js';
  script.onload = () => {
    if (typeof createUnityInstance !== 'function') {
      progressEl.textContent = 'Não foi possível iniciar o carregador Unity.';
      return;
    }
    createUnityInstance(canvas, {
      dataUrl: './Build/unity.data.unityweb',
      frameworkUrl: './Build/unity.framework.js.unityweb',
      codeUrl: './Build/unity.wasm.unityweb',
      streamingAssetsUrl: './StreamingAssets',
      companyName: 'SilvestrePraiaHotel',
      productName: 'Silvestre2',
      productVersion: '2.0',
      matchWebGLToCanvasSize: true
    }, p => {
      const n = Math.round(p * 100);
      progressEl.textContent = 'Carregando interface 3D (' + n + '%)...';
      bar.style.width = Math.max(6, n) + '%';
    }).then(() => {
      setTimeout(() => { overlay.hidden = true; }, 400);
    }).catch(err => {
      progressEl.textContent = err && err.message ? err.message : 'Erro ao iniciar a interface Unity.';
    });
  };
  script.onerror = () => { progressEl.textContent = 'Falha ao carregar o módulo Unity.'; };
  document.body.appendChild(script);
})();
