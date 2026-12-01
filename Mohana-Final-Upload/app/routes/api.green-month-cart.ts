import type {Route} from './+types/api.green-month-cart';
import type {CartApiQueryFragment} from 'storefrontapi.generated';

const headers = {'Cache-Control': 'private, no-store'};
const cartIdPattern = /^gid:\/\/cloudcart\/Cart\/[^\s/]{1,256}$/;
const productIdPattern = /^gid:\/\/cloudcart\/Product\/\d+$/;
const variantIdPattern = /^gid:\/\/cloudcart\/ProductVariant\/\d+$/;
const lineIdPattern = /^\S{1,300}$/;
const unavailable = 'Връзката с магазина е прекъсната. Опитай отново.';

function failure(message: string, status: number) {
  return Response.json({message}, {status, headers});
}

function checkoutAddress(address: string) {
  try {
    const url = new URL(address);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    // The classic store has separate basket-review and checkout routes for the same cart token.
    if (['mohana.bg', 'www.mohana.bg'].includes(url.hostname) && /^\/cart\/[^/]+\/?$/.test(url.pathname)) {
      url.pathname = url.pathname.replace('/cart/', '/checkout/');
    }
    return url.href;
  } catch {
    return null;
  }
}

function publicCart(cart: CartApiQueryFragment | null) {
  if (!cart) return null;
  return {
    id: cart.id,
    checkoutUrl: cart.totalQuantity ? checkoutAddress(cart.checkoutUrl) : null,
    totalQuantity: cart.totalQuantity,
    total: cart.cost.totalAmount,
    subtotal: cart.cost.subtotalAmount,
    lines: cart.lines.nodes.map((line) => ({
      id: line.id,
      title: line.merchandise.product.title,
      variant: line.merchandise.selectedOptions.map(({value}) => value).join(' · '),
      variantId: line.merchandise.id,
      quantity: line.quantity,
      minimum: line.merchandise.minimumQuantity,
      adjustable: line.allowQuantityChange,
      bundle: line.bundle,
      image: line.merchandise.image?.url ?? line.merchandise.product.featuredImage?.url,
      amount: line.cost.totalAmount,
    })),
  };
}

export type CampaignCart = NonNullable<ReturnType<typeof publicCart>>;

function validIds(value: unknown, pattern: RegExp): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= 100 &&
    value.every((item) => typeof item === 'string' && pattern.test(item))
  );
}

function privateCartId(request: Request) {
  return request.headers.get('X-Mohana-Cart');
}

export async function loader({request, context}: Route.LoaderArgs) {
  const handle = new URL(request.url).searchParams.get('product');
  const cartId = privateCartId(request);
  try {
    if (handle !== null) {
      if (!/^[a-z0-9-]{1,160}$/.test(handle)) return failure('Невалиден продукт.', 400);
      const {storefront, customerAccount} = context;
      const {product} = await storefront.query(GREEN_MONTH_PRODUCT_QUERY, {
        variables: {handle, buyer: await customerAccount.getBuyer()},
        cache: storefront.CacheNone(),
      });
      return Response.json({product}, {headers});
    }

    if (!cartId || !cartIdPattern.test(cartId)) return failure('Невалидна количка.', 400);
    const cart = await context.cart.get({cartId});
    if (cart?.errors?.length) return failure(unavailable, 503);
    return Response.json({cart: publicCart(cart)}, {headers});
  } catch {
    return failure(unavailable, 503);
  }
}

// CloudCart locks individual bundle members. A single-unit group can be removed
// directly. For a multi-unit group, construct and verify the replacement before
// returning its identity. A failed operation leaves the original cart intact.
async function decreaseBundle(
  cart: Route.ActionArgs['context']['cart'],
  cartId: string,
  groupId: string,
  expected: number,
) {
  const current = await cart.get({cartId});
  if (!current || current.errors?.length || current.lines.pageInfo.hasNextPage) return failure(unavailable, 409);
  const lines = current.lines.nodes;
  const members = lines.filter((line) => line.bundle?.id === groupId);
  const selected = members[0]?.bundle;
  if (!selected || selected.quantity !== expected) return failure('Обнови количката и провери количеството.', 409);
  if (expected === 1)
    return cart.removeLines(
      members.map((line) => line.id),
      {cartId},
    );

  if (lines.some((line) => line.options.length || (line.bundle && !line.bundle.product))) {
    return failure('Този комплект не може да бъде променен автоматично.', 409);
  }
  const singles = lines.filter((line) => !line.bundle);
  const groups = new Map<string, typeof lines>();
  for (const line of lines) {
    if (line.bundle) groups.set(line.bundle.id, [...(groups.get(line.bundle.id) ?? []), line]);
  }
  let result = await cart.create({
    lines: singles.map((line) => ({merchandiseId: line.merchandise.id, quantity: line.quantity})),
    attributes: current.attributes.map(({key, value}) => ({key, value})),
    discountCodes: current.discountCodes.map((discount) => discount.code),
  });
  const expectedLines = new Map<string, number>();
  const record = (map: Map<string, number>, product: string, variant: string, quantity: number) => {
    const key = product + ':' + variant;
    map.set(key, (map.get(key) ?? 0) + quantity);
  };
  for (const line of singles) record(expectedLines, '', line.merchandise.id, line.quantity);
  for (const [id, group] of groups) {
    if (!result.cart || result.errors?.length || result.userErrors?.length || result.warnings?.length)
      return failure(unavailable, 409);
    const bundle = group[0].bundle!;
    const quantity = bundle.quantity - Number(id === groupId);
    for (const line of group)
      record(expectedLines, bundle.product!.id, line.merchandise.id, (line.quantity / bundle.quantity) * quantity);
    result = await cart.addBundle(
      {
        bundleId: bundle.product!.id,
        quantity,
        items: group.map((line) => ({merchandiseId: line.merchandise.id})),
      },
      {cartId: result.cart.id},
    );
  }
  if (
    !result.cart ||
    result.errors?.length ||
    result.userErrors?.length ||
    result.warnings?.length ||
    result.cart.lines.pageInfo.hasNextPage
  )
    return failure(unavailable, 409);
  const actual = new Map<string, number>();
  for (const line of result.cart.lines.nodes)
    record(actual, line.bundle?.product?.id ?? '', line.merchandise.id, line.quantity);
  if (actual.size !== expectedLines.size || [...expectedLines].some(([key, qty]) => actual.get(key) !== qty))
    return failure(unavailable, 409);
  return result;
}

export async function action({request, context}: Route.ActionArgs) {
  if (request.method !== 'POST') return failure('Невалидна заявка.', 405);
  const origin = request.headers.get('Origin');
  // Embedded browsers can omit Origin. Fetch Metadata still identifies their
  // requests to this same-origin endpoint.
  const sameOrigin = request.headers.get('Sec-Fetch-Site') === 'same-origin' || origin === new URL(request.url).origin;
  if (!sameOrigin || !request.headers.get('Content-Type')?.startsWith('application/json')) {
    return failure('Невалидна заявка.', 403);
  }

  const cartId = privateCartId(request);
  if (cartId !== null && !cartIdPattern.test(cartId)) return failure('Невалидна количка.', 400);

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return failure('Невалидна заявка.', 400);
  const {operation, id, quantity, variantIds, lineIds} = body as Record<string, unknown>;
  const validQuantity =
    typeof quantity === 'number' && Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= 2147483647;
  if (typeof id !== 'string') return failure('Невалидна заявка.', 400);

  const {cart} = context;
  try {
    let result;
    if (operation === 'add' && variantIdPattern.test(id) && validQuantity) {
      const lines = [{merchandiseId: id, quantity}];
      result = cartId ? await cart.addLines(lines, {cartId}) : await cart.create({lines});
    } else if (
      operation === 'bundle' &&
      productIdPattern.test(id) &&
      validQuantity &&
      validIds(variantIds, variantIdPattern)
    ) {
      const currentId = cartId ?? (await cart.create({})).cart?.id;
      if (!currentId) return failure(unavailable, 503);
      result = await cart.addBundle(
        {bundleId: id, quantity, items: variantIds.map((merchandiseId) => ({merchandiseId}))},
        {cartId: currentId},
      );
    } else if (operation === 'decreaseBundle' && cartId && lineIdPattern.test(id) && validQuantity) {
      const updated = await decreaseBundle(cart, cartId, id, quantity);
      if (updated instanceof Response) return updated;
      result = updated;
    } else if (operation === 'update' && cartId && lineIdPattern.test(id) && validQuantity) {
      result = await cart.updateLines([{id, quantity}], {cartId});
    } else if (operation === 'remove' && cartId && lineIdPattern.test(id)) {
      const ids = lineIds === undefined ? [id] : lineIds;
      if (!validIds(ids, lineIdPattern)) return failure('Невалидна заявка.', 400);
      result = await cart.removeLines(ids, {cartId});
    } else {
      return failure('Невалидна заявка.', 400);
    }

    if (!result.cart && cartId && result.userErrors?.some((error) => error.field?.[0] === 'cartId')) {
      return Response.json(
        {
          cart: null,
          message: 'Количката е изтекла. Добави желания продукт отново.',
        },
        {status: 409, headers},
      );
    }
    const messages = [
      ...(result.userErrors ?? []).map(({message}) => message),
      ...(result.warnings ?? []).map(({message}) => message),
    ].filter(Boolean);
    const message =
      [...new Set(messages)].join(' ') ||
      (!result.cart || result.errors?.length ? 'Промяната не беше потвърдена. Провери количката.' : '');
    if (!result.cart || result.errors?.length) return failure(message, 409);
    return Response.json({cart: publicCart(result.cart), message}, {headers});
  } catch {
    return failure(unavailable, 503);
  }
}

const GREEN_MONTH_PRODUCT_QUERY = `#graphql
  query GreenMonthPopupProduct($handle: String!, $buyer: BuyerInput) @inContext(buyer: $buyer) {
    product(handle: $handle) {
      id
      availableForSale
      productType
      customizations { required }
      bundle {
        products {
          quantity
          product {
            title
            customizations { required }
            variants(first: 100) {
              pageInfo { hasNextPage }
              nodes { id title availableForSale }
            }
          }
        }
      }
      variants(first: 100) {
        pageInfo { hasNextPage }
        nodes { ...GreenMonthPopupVariant }
      }
      selectedOrFirstAvailableVariant { ...GreenMonthPopupVariant }
    }
  }
  fragment GreenMonthPopupVariant on ProductVariant {
    id
    sku
    availableForSale
    minimumQuantity
    selectedOptions { value }
    price { amount currencyCode formatted }
    compareAtPrice { amount currencyCode formatted }
    image { url }
  }
` as const;
