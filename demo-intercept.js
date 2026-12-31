
(function () {
  if (window.__silvestreStaticInstalled) return;
  window.__silvestreStaticInstalled = true;

  function bodyText(body) {
    if (body == null) return '';
    if (typeof body === 'string') return body;
    if (body instanceof ArrayBuffer) return new TextDecoder().decode(body);
    if (ArrayBuffer.isView(body)) return new TextDecoder().decode(body);
    if (typeof Blob !== 'undefined' && body instanceof Blob) return body.text();
    return String(body);
  }

  function isApi(url) {
    try {
      const u = new URL(url, location.href);
      return u.origin === location.origin && /\/api\//.test(u.pathname);
    } catch (e) { return false; }
  }

  const nativeFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (!isApi(url) || !window.SilvestreStatic) return nativeFetch(input, init);
    const method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    return Promise.resolve(bodyText(init && init.body)).then(body => window.SilvestreStatic.handleAsync(method, url, body)).then(result => {
      if (!result) return nativeFetch(input, init);
      return new Response(result.body, { status: result.status, headers: result.headers });
    });
  };

  const XHR = window.XMLHttpRequest;
  function FakeXHR() {
    const xhr = new XHR();
    let method = 'GET', url = '', mocked = false;
    const open = xhr.open;
    xhr.open = function (m, u) {
      method = String(m || 'GET').toUpperCase();
      url = String(u || '');
      mocked = isApi(url);
      if (!mocked) return open.apply(xhr, arguments);
    };
    const send = xhr.send;
    xhr.send = function (body) {
      if (!mocked || !window.SilvestreStatic) return send.apply(xhr, arguments);
      if (body && typeof body !== 'string') {
        if (body instanceof ArrayBuffer) body = new TextDecoder().decode(body);
        else if (ArrayBuffer.isView(body)) body = new TextDecoder().decode(body);
        else if (typeof body === 'object' && body.buffer) body = new TextDecoder().decode(body.buffer);
      }
      window.SilvestreStatic.handleAsync(method, url, body ? String(body) : '').then(result => {
      const text = result ? result.body : '';
      const status = result ? result.status : 404;
      const type = xhr.responseType;
      Object.defineProperty(xhr, 'readyState', { configurable: true, get: () => 4 });
      Object.defineProperty(xhr, 'status', { configurable: true, get: () => status });
      Object.defineProperty(xhr, 'statusText', { configurable: true, get: () => status === 200 ? 'OK' : 'Error' });
      Object.defineProperty(xhr, 'responseText', { configurable: true, get: () => type && type !== 'text' ? '' : text });
      Object.defineProperty(xhr, 'response', { configurable: true, get: () => {
        if (type === 'arraybuffer') return new TextEncoder().encode(text).buffer;
        if (type === 'json') { try { return JSON.parse(text); } catch (e) { return null; } }
        return text;
      }});
      xhr.getResponseHeader = function (name) {
        if (String(name).toLowerCase() === 'content-type') return 'application/json; charset=utf-8';
        return null;
      };
      xhr.getAllResponseHeaders = function () { return 'content-type: application/json; charset=utf-8\r\n'; };
      setTimeout(() => {
        xhr.dispatchEvent(new Event('readystatechange'));
        xhr.dispatchEvent(new Event('load'));
        xhr.dispatchEvent(new Event('loadend'));
      }, 0);
      });
    };
    return xhr;
  }
  FakeXHR.prototype = XHR.prototype;
  window.XMLHttpRequest = FakeXHR;

  const NativeES = window.EventSource;
  function FakeES(url) {
    if (!isApi(url)) return new NativeES(url);
    const listeners = {};
    const es = {
      readyState: 1,
      url,
      onmessage: null,
      onerror: null,
      onopen: null,
      addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
      removeEventListener(type, fn) { listeners[type] = (listeners[type] || []).filter(f => f !== fn); },
      close() { es.readyState = 2; try { ch && ch.close(); } catch (e) {} },
      dispatch(data) {
        const ev = new MessageEvent('message', { data });
        if (typeof es.onmessage === 'function') es.onmessage(ev);
        (listeners.message || []).forEach(fn => fn(ev));
      }
    };
    let ch = null;
    try {
      ch = new BroadcastChannel(window.SilvestreStatic.CHANNEL);
      ch.onmessage = () => es.dispatch('update');
    } catch (e) {}
    setTimeout(() => { if (typeof es.onopen === 'function') es.onopen(new Event('open')); }, 0);
    return es;
  }
  FakeES.CONNECTING = 0; FakeES.OPEN = 1; FakeES.CLOSED = 2;
  window.EventSource = FakeES;
})();
