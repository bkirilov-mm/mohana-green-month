import {useSyncExternalStore} from 'react';

/**
 * The Green Month page lives on mohana.bg itself: the store's content page `/page/green-month` frames it
 * (`public/mohana/landing.js`). There the cart is the store's own - the one its header, its cart page and its checkout
 * show - so an add goes to it through the framing page, which is on the store's address and may post to its
 * `/cart/add`. Opened on its own address, the page keeps this storefront's cart instead.
 *
 * The two pages talk by `postMessage`: the page says hello, the store's page answers that it is ready (and where its
 * cart is), and each add is a request with an id that the store's page answers once the store has.
 */

/** The store's addresses: only a page framing this one from them is answered, or believed. */
export const HOST_ORIGINS = ['https://mohana.bg', 'https://www.mohana.bg'];

const PAGE = 'mohana-green-month';
const HOST = 'mohana-green-month-host';
/** How long an add may take before the page says it failed. */
const TIMEOUT = 15000;

/** What the store's `/cart/add` takes: the numbers of its product and variant, and of a pack's parts. */
export type HostLine = {
  productId: number;
  variantId: number;
  quantity: number;
  /** A promo pack's parts, each the product and the variant it holds. */
  parts?: {productId: number; variantId: number}[];
};

export type HostResult = {ok: true} | {ok: false; message?: string};

type State = {
  /** Whether the store's page framed this one and answered. */
  embedded: boolean;
  /** The store's cart page. */
  cartUrl: string;
  /** How many items this visit added to the store's cart. */
  added: number;
};

let state: State = {embedded: false, cartUrl: 'https://mohana.bg/cart', added: 0};
let hostOrigin: string | null = null;
let started = false;
let nextId = 1;
const listeners = new Set<() => void>();
const pending = new Map<number, (result: HostResult) => void>();

function set(next: Partial<State>) {
  state = {...state, ...next};
  listeners.forEach((listener) => listener());
}

/** The added count lives in the tab for the visit, so it survives a reload of the frame. */
const ADDED_KEY = 'gm-host-added';
function readAdded() {
  try {
    return Number(sessionStorage.getItem(ADDED_KEY)) || 0;
  } catch {
    return 0;
  }
}
function writeAdded(added: number) {
  try {
    sessionStorage.setItem(ADDED_KEY, String(added));
  } catch {
    // No storage in this frame: the count lasts as long as the page.
  }
}

function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  if (window.parent === window) return;

  window.addEventListener('message', (event) => {
    if (event.source !== window.parent || !HOST_ORIGINS.includes(event.origin)) return;
    const data = event.data as {
      source?: string;
      type?: string;
      id?: number;
      ok?: boolean;
      message?: string;
      cartUrl?: string;
    };
    if (data?.source !== HOST) return;

    if (data.type === 'ready') {
      hostOrigin = event.origin;
      const cartUrl =
        typeof data.cartUrl === 'string' && data.cartUrl.startsWith(event.origin)
          ? data.cartUrl
          : `${event.origin}/cart`;
      set({embedded: true, cartUrl, added: readAdded()});
    } else if (data.type === 'result' && typeof data.id === 'number') {
      const resolve = pending.get(data.id);
      pending.delete(data.id);
      resolve?.(
        data.ok ? {ok: true} : {ok: false, message: typeof data.message === 'string' ? data.message : undefined},
      );
    }
  });

  // The store's page may be on either address; the browser delivers the hello only to the one it is on.
  for (const origin of HOST_ORIGINS) window.parent.postMessage({source: PAGE, type: 'hello'}, origin);
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const SERVER_STATE: State = {embedded: false, cartUrl: 'https://mohana.bg/cart', added: 0};

/** Whether the page is framed by the store, its cart's address and what this visit added. */
export function useHost() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER_STATE,
  );
}

/** Adds a line to the store's own cart, through the page that frames this one. */
export function addToHostCart(line: HostLine): Promise<HostResult> {
  if (!hostOrigin) return Promise.resolve({ok: false});
  const id = nextId++;
  const origin = hostOrigin;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      resolve({ok: false});
    }, TIMEOUT);
    pending.set(id, (result) => {
      clearTimeout(timer);
      if (result.ok) {
        const added = state.added + line.quantity;
        writeAdded(added);
        set({added});
      }
      resolve(result);
    });
    window.parent.postMessage({source: PAGE, type: 'add', id, line}, origin);
  });
}

/** The number at the end of a Storefront API id ("gid://cloudcart/Product/328"): the store's own. */
export function storeNumber(gid: string) {
  return Number(gid.slice(gid.lastIndexOf('/') + 1));
}
