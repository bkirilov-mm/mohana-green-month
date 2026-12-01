import {useSyncExternalStore} from 'react';
import type {CampaignCart} from '~/routes/api.green-month-cart';

export type HostLine = {
  productId: number;
  variantId: number;
  quantity: number;
  parts?: {variantId: number; productId: number}[];
};
type State = {
  cart: CampaignCart | null;
  pending: boolean;
  message: string;
  confirmed: boolean;
  ready: boolean;
  open: boolean;
};
const initial: State = {cart: null, pending: false, confirmed: true, ready: false, message: '', open: false};
let state = initial;
const listeners = new Set<() => void>();
let initialized = false;
let cartId: string | null = null;
const key = 'mohana-green-month-cart';

function set(patch: Partial<State>) {
  state = {...state, ...patch};
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!initialized) {
    initialized = true;
    try {
      cartId = sessionStorage.getItem(key);
    } catch {
      /* Private browsing can disable storage. */
    }
    if (cartId) void refresh();
    else set({ready: true});
    window.addEventListener('pageshow', () => void refresh());
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) void refresh();
    });
  }
  return () => {
    listeners.delete(fn);
  };
}

type Mutation = {
  operation: 'add' | 'bundle' | 'update' | 'remove' | 'decreaseBundle';
  id: string;
  quantity?: number;
  variantIds?: string[];
  lineIds?: string[];
};
async function request(mutation?: Mutation) {
  if (state.pending) return {ok: false, message: 'Изчакай обновяването на количката.'};
  set({pending: true, message: ''});
  try {
    const response = await fetch('/api/green-month-cart', {
      method: mutation ? 'POST' : 'GET',
      cache: 'no-store',
      headers: {
        ...(cartId ? {'X-Mohana-Cart': cartId} : {}),
        ...(mutation ? {'Content-Type': 'application/json'} : {}),
      },
      body: mutation ? JSON.stringify(mutation) : undefined,
      signal: AbortSignal.timeout(15000),
    });
    const data = (await response.json()) as {cart?: CampaignCart | null; message?: string};
    if (!Object.hasOwn(data, 'cart')) throw new Error(data.message || 'Не успяхме да заредим количката.');
    cartId = data.cart?.id ?? null;
    try {
      if (cartId) sessionStorage.setItem(key, cartId);
      else sessionStorage.removeItem(key);
    } catch {
      /* Retain the identity in this tab. */
    }
    set({cart: data.cart ?? null, ready: true, confirmed: true, message: data.message || ''});
    return {ok: response.ok && !data.message, message: data.message};
  } catch (error) {
    const message =
      error instanceof Error && error.name === 'Error'
        ? error.message
        : 'Връзката прекъсна. Обнови количката и провери продуктите.';
    set({confirmed: !cartId, message});
    return {ok: false, message};
  } finally {
    set({pending: false});
  }
}
export async function refresh() {
  if (cartId && !state.pending) await request();
}
export async function beginCheckout() {
  if (!cartId || state.pending) return;
  const previous = state.cart;
  const result = await request();
  if (!result.ok || !state.cart?.totalQuantity) return;
  const fresh = state.cart;
  const previousLines = new Map(previous?.lines.map((line) => [line.id, line]));
  const changed = fresh.lines.some((line) => {
    const before = previousLines.get(line.id);
    return !before || before.quantity !== line.quantity || before.amount.amount !== line.amount.amount;
  });
  if (previous?.total.amount !== fresh.total.amount || previousLines.size !== fresh.lines.length || changed) {
    set({message: 'Количката е обновена. Провери сумата и натисни „Към плащане“ отново.'});
    return;
  }
  if (!state.cart.checkoutUrl) {
    set({message: 'Не успяхме да заредим плащането. Опитай отново.'});
    return;
  }
  const link = document.createElement('a');
  link.href = state.cart.checkoutUrl;
  link.target = '_top';
  document.body.append(link);
  link.click();
  link.remove();
}
export function openCart() {
  set({open: true});
  void refresh();
}
export function closeCart() {
  set({open: false});
}
export function useCampaignCart() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  );
}
export function useHost() {
  const {cart} = useCampaignCart();
  return {embedded: true, added: cart?.totalQuantity ?? 0};
}
export function changeCart(mutation: Mutation) {
  if (!state.confirmed) return Promise.resolve({ok: false, message: 'Обнови количката и опитай отново.'});
  return request(mutation);
}
export async function addToHostCart(line: HostLine) {
  const gid = (type: string, id: number) => 'gid://cloudcart/' + type + '/' + id;
  const previous = Number(state.cart?.total.amount ?? 0);
  const result = await changeCart(
    line.parts?.length
      ? {
          operation: 'bundle',
          id: gid('Product', line.productId),
          quantity: line.quantity,
          variantIds: line.parts.map((p) => gid('ProductVariant', p.variantId)),
        }
      : {operation: 'add', id: gid('ProductVariant', line.variantId), quantity: line.quantity},
  );
  if (result.ok) {
    set({open: true});
    const value = Number(state.cart?.total.amount ?? 0) - previous;
    if (window.parent !== window && document.referrer) {
      const origin = new URL(document.referrer).origin;
      if (['https://mohana.bg', 'https://www.mohana.bg'].includes(origin))
        window.parent.postMessage(
          {
            source: 'mohana-holiday-cart',
            type: 'added',
            product: line.productId,
            quantity: line.quantity,
            value: Math.max(0, Number(value.toFixed(2))),
            currency: state.cart?.total.currencyCode,
          },
          origin,
        );
    }
  }
  return result;
}
export function storeNumber(gid: string) {
  return Number(gid.slice(gid.lastIndexOf('/') + 1));
}
