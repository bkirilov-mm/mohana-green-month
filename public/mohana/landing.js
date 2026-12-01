(() => {
  'use strict';

  const marker = document.querySelector('[data-mohana-green-month]');
  const currentScript = document.currentScript;

  if (!marker || !(currentScript instanceof HTMLScriptElement)) return;

  const scriptUrl = new URL(currentScript.src, window.location.href);
  const frameUrl = new URL('/green-month?embed=1', scriptUrl.origin);

  document.documentElement.classList.add('mohana-green-month-host');

  const style = document.createElement('style');
  style.dataset.mohanaGreenMonthStyles = '';
  style.textContent = `
    html.mohana-green-month-host,
    html.mohana-green-month-host body {
      width: 100% !important;
      height: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: hidden !important;
    }

    [data-mohana-green-month] {
      display: block !important;
      width: 100% !important;
      min-height: 100vh !important;
      margin: 0 !important;
      padding: 0 !important;
    }

    .mohana-green-month-frame {
      position: fixed !important;
      inset: 0 !important;
      z-index: 2147483000 !important;
      display: block !important;
      width: 100vw !important;
      height: 100vh !important;
      height: 100dvh !important;
      margin: 0 !important;
      padding: 0 !important;
      border: 0 !important;
      background: #f7f3ea !important;
    }

    .mohana-green-month-fallback {
      position: fixed;
      inset: 0;
      z-index: 2147482999;
      display: grid;
      place-items: center;
      padding: 24px;
      background: #f7f3ea;
      color: #173b2d;
      font: 600 16px/1.5 Arial, sans-serif;
      text-align: center;
    }

    .mohana-green-month-fallback a {
      color: inherit;
    }
  `;
  document.head.append(style);

  const fallback = document.createElement('div');
  fallback.className = 'mohana-green-month-fallback';
  fallback.innerHTML =
    '<p>Зареждаме предложенията на Mohana…<br><a href="' + frameUrl.href + '">Отвори предложенията</a></p>';

  const frame = document.createElement('iframe');
  frame.className = 'mohana-green-month-frame';
  frame.title = 'Празнични предложения в Mohana';
  frame.src = frameUrl.href;
  frame.allow = 'payment; clipboard-write';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.setAttribute('scrolling', 'yes');

  frame.addEventListener(
    'load',
    () => {
      fallback.remove();
      frame.focus({preventScroll: true});
    },
    {once: true},
  );

  // The cart bridge: the campaign page in the frame adds to this store's own cart - the one its header, cart page
  // and checkout show - through this page, which is on the store's address and may post to its `/cart/add`. Only the
  // frame's own address is answered. After each add the store's events fire on this page as after an add on a
  // product page, so Google Analytics, Google Ads and the Meta pixel count it.
  const PAGE = 'mohana-green-month';
  const HOST = 'mohana-green-month-host';
  const whole = (value) => Number.isInteger(value) && value > 0 && value < 1e9;

  const reply = (message) => {
    if (frame.contentWindow) frame.contentWindow.postMessage({source: HOST, ...message}, frameUrl.origin);
  };

  const errorOf = (json) => {
    if (json && typeof json.msg === 'string' && json.msg) return json.msg;
    if (json && json.field && typeof json.field === 'object') {
      for (const messages of Object.values(json.field)) {
        if (Array.isArray(messages) && typeof messages[0] === 'string') return messages[0];
      }
    }
    return undefined;
  };

  const addToCart = async (line) => {
    if (!line || !whole(line.productId) || !whole(line.variantId) || !whole(line.quantity)) return {ok: false};
    const parts = Array.isArray(line.parts) ? line.parts : null;
    if (parts && !parts.every((part) => part && whole(part.productId) && whole(part.variantId))) return {ok: false};

    const body = new FormData();
    if (parts && parts.length) {
      // A promo pack: the pack, and each of its parts as the product's page sends them.
      body.append('bundle_id', String(line.productId));
      for (const part of parts) {
        body.append(`bundle[${part.productId}][product_id]`, String(part.productId));
        body.append(`bundle[${part.productId}][variant_id]`, String(part.variantId));
      }
    } else {
      body.append('product_id', String(line.productId));
      body.append('variant_id', String(line.variantId));
    }
    body.append('quantity', String(line.quantity));

    const token = document.querySelector('meta[name="csrf-token"]');
    try {
      const response = await fetch(new URL('/cart/add', window.location.origin), {
        method: 'POST',
        body,
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          ...(token && token.content ? {'X-CSRF-TOKEN': token.content} : {}),
        },
      });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json || json.status !== 'success') return {ok: false, message: errorOf(json)};

      // The store's own events, as its product page fires them: its trackers listen for them.
      const $ = window.jQuery;
      if ($ && Array.isArray(json.events)) {
        for (const name of json.events) {
          try {
            $(document).trigger(name, json);
          } catch (error) {
            console.error(error);
          }
        }
      }
      return {ok: true};
    } catch (error) {
      console.error(error);
      return {ok: false};
    }
  };

  window.addEventListener('message', async (event) => {
    if (event.origin !== frameUrl.origin || event.source !== frame.contentWindow) return;
    const message = event.data;
    if (!message || message.source !== PAGE) return;

    if (message.type === 'hello') {
      reply({type: 'ready', cartUrl: new URL('/cart', window.location.origin).href});
    } else if (message.type === 'add' && typeof message.id === 'number') {
      const result = await addToCart(message.line);
      reply({type: 'result', id: message.id, ...result});
    }
  });

  marker.replaceChildren(fallback, frame);
})();
