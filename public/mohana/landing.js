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

  document.title = 'Празнични предложения | Mohana';
  const cookieTrigger = () => document.querySelector('#gdpr-trigger, a[href*="cookie-settings"], [data-target="#gdpr-modal"]');
  window.addEventListener('message', (event) => {
    if (event.origin !== frameUrl.origin || event.source !== frame.contentWindow) return;
    const message = event.data;
    if (message?.source !== 'mohana-holiday-cart') return;
    if (message.type === 'cookies' || message.type === 'cookie-controls') {
      const trigger = cookieTrigger();
      if (message.type === 'cookies' && trigger instanceof HTMLElement) trigger.click();
      frame.contentWindow.postMessage({source:'mohana-cookie-controls',available:Boolean(trigger)},frameUrl.origin);
    }
    if (message.type === 'added' && Number.isSafeInteger(message.product) && message.quantity > 0) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ecommerce:null});
      window.dataLayer.push({event:'add_to_cart',ecommerce:{currency:message.currency,value:message.value,
        items:[{item_id:String(message.product),quantity:message.quantity}]}});
    }
  });
  marker.replaceChildren(fallback, frame);
})();
