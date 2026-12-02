import {useLoaderData} from 'react-router';
import type {PageCacheRouteHandle} from '@cloudcart/nitrogen';
import type {Route} from './+types/green-month';
import {seoMeta, storeOrigin} from '~/lib/meta';
import {SHARED_PAGE} from '~/lib/page-cache';
import {skipCartAndWishlistRevalidation} from '~/lib/cart';
import type {LandingHandle} from '~/components/LandingChrome';
import {LANDING_PRODUCT_FRAGMENT} from '~/components/green-month/LandingProductCard';
import {Hero, Truths} from '~/components/green-month/Hero';
import {Rituals} from '~/components/green-month/Rituals';
import {Packs} from '~/components/green-month/Packs';
import {Manifesto} from '~/components/green-month/Manifesto';
import {Spotlight} from '~/components/green-month/Spotlight';
import {Reviews} from '~/components/green-month/Reviews';
import {Catalog} from '~/components/green-month/Catalog';
import {Faq, FinalCall, StickyCall} from '~/components/green-month/Closing';
import {ChristmasBlends, GiftDiffusers} from '~/components/green-month/Holiday';
import {ProductViewProvider} from '~/components/green-month/ProductView';
import {COLLECTIONS, COPY, GIFT_DIFFUSERS, PACKS_QUERY, REVIEWED_PRODUCTS, SPOTLIGHT} from '~/lib/green-month';

/**
 * The holiday offers (once the Green Month, at the same address): a campaign landing page, the whole funnel on one
 * page. The same for every visitor (the page cache), with no menu to leave by (`LandingHandle`) and the campaign's name
 * in its header.
 */
export const handle = {
  ...SHARED_PAGE,
  // The header names the offers without the time left (asked for, 2026-12-01); the closing call still counts down.
  landing: {label: COPY.bar.label},
} satisfies PageCacheRouteHandle & LandingHandle;

export const meta: Route.MetaFunction = ({data, matches}) => {
  const image = data?.spotlight?.featuredImage;
  return seoMeta(matches, {
    title: COPY.seo.title,
    description: COPY.seo.description,
    url: `${storeOrigin(matches)}/green-month`,
    image: image ?? undefined,
  });
};

export const shouldRevalidate = skipCartAndWishlistRevalidation;

export async function loader(args: Route.LoaderArgs) {
  // Start the data below the fold without holding up the first byte…
  const deferredData = loadDeferredData(args);

  // …and wait only for what the first screen needs.
  const criticalData = await loadCriticalData(args);

  return {...deferredData, ...criticalData};
}

/** The collection's counts and the spotlit diffuser. If they fail, the page fails. */
async function loadCriticalData({context}: Route.LoaderArgs) {
  const {storefront, customerAccount} = context;
  const buyer = await customerAccount.getBuyer();
  const data = await storefront.query(GREEN_MONTH_HERO_QUERY, {
    variables: {
      buyer,
      oils: COLLECTIONS.oils,
      blends: COLLECTIONS.blends,
      diffusers: COLLECTIONS.diffusers,
      nebulizers: COLLECTIONS.nebulizers,
      spotlight: SPOTLIGHT.handle,
    },
  });

  return {
    counts: {
      oils: data.oils?.productsCount ?? 0,
      blends: data.blends?.productsCount ?? 0,
      diffusers: (data.diffusers?.productsCount ?? 0) + (data.nebulizers?.productsCount ?? 0),
    },
    spotlight: data.spotlight?.availableForSale ? data.spotlight : null,
  };
}

/**
 * Below the fold: the oils and blends (the rituals and the catalogue), the promo packs and the customers' reviews.
 * The page renders without any of them if they fail.
 */
function loadDeferredData({context}: Route.LoaderArgs) {
  const {storefront, customerAccount} = context;
  // Prices are the signed-in customer's own: their customer group's prices and discounts.
  const buyer = customerAccount.getBuyer();

  const catalog = buyer
    .then((buyer) =>
      storefront.query(GREEN_MONTH_CATALOG_QUERY, {
        variables: {buyer, singles: COLLECTIONS.singles, blends: COLLECTIONS.blends},
      }),
    )
    .then((data) => ({
      singles: data.singles?.products.nodes.filter(p=>p.availableForSale && p.selectedOrFirstAvailableVariant?.availableForSale) ?? [],
      blends: data.blends?.products.nodes.filter(p=>p.availableForSale && p.selectedOrFirstAvailableVariant?.availableForSale) ?? [],
    }))
    .catch((error: Error) => {
      console.error(error);
      return null;
    });

  const [r1, r2, r3] = REVIEWED_PRODUCTS;
  const [g1, g2, g3, g4, g5, g6, g7, g8] = GIFT_DIFFUSERS;
  const extras = buyer
    .then((buyer) =>
      storefront.query(GREEN_MONTH_EXTRAS_QUERY, {
        variables: {buyer, packs: PACKS_QUERY, r1, r2, r3, g1, g2, g3, g4, g5, g6, g7, g8},
      }),
    )
    .then((data) => ({
      packs: dearestFirst(
        data.packs.nodes.filter((pack) => pack.availableForSale && pack.title.startsWith(PACKS_QUERY_START)),
      ),
      diffusers: forSaleFirst(
        dearestFirst(
          [data.g1, data.g2, data.g3, data.g4, data.g5, data.g6, data.g7, data.g8]
            .filter((product) => product !== null)
            .map((product) => {
              // The listing sometimes returns the store logo for this diffuser.
              const imageUrl = product.featuredImage?.url;
              if (
                product.handle !== 'aroma-difuzer-mohana-vaza-svetlo-darvo-i-svetlini-s-taymer' ||
                (imageUrl && !imageUrl.includes('/cdn/img/logo/'))
              ) return product;

              return {
                ...product,
                featuredImage: {
                  ...product.featuredImage,
                  altText: product.title,
                  url: 'https://mohana.bg/cdn/img/products/14/aroma-difuzer-mohana-vaza-svetlo-darvo-i-svetlini-s-tajmer-image_617d6b3d55cc8.jpeg?width=1920&height=1920&v=1777592229',
                  width: 1920,
                  height: 1920,
                },
              };
            }),
        ),
      ),
      reviews: [data.r1, data.r2, data.r3].flatMap((product) =>
        product ? (product.reviews?.nodes ?? []).map((review) => ({...review, product: product.title})) : [],
      ),
    }))
    .catch((error: Error) => {
      console.error(error);
      return null;
    });

  return {catalog, extras};
}

/** The dearest first: the price a visitor sees first is the one the rest is weighed against. */
function dearestFirst<T extends {priceRange: {minVariantPrice: {amount: string}}}>(products: T[]) {
  const price = (product: T) => Number(product.priceRange.minVariantPrice.amount) || 0;
  return [...products].sort((a, b) => price(b) - price(a));
}

/** The products in their order, those for sale first. */
function forSaleFirst<T extends {availableForSale: boolean}>(products: T[]) {
  return products.filter(product=>product.availableForSale);
}

/** A promo pack's title starts with these words, whatever their case ("Промо пакет", "Промо Пакет"). */
const PACKS_QUERY_START = PACKS_QUERY.split(' ')[0];

export default function GreenMonth() {
  const {counts, spotlight, catalog, extras} = useLoaderData<typeof loader>();

  return (
    <ProductViewProvider>
      <div className="gm-page">
        <Hero oilsCount={counts.oils} />
        <Truths oilsCount={counts.oils} />
        {/*
          For a larger order: the dearest first - the gift sets, then the diffusers with the reviews that sell them -
          and the oils after, as what fills the order up to free delivery (€69): the season's blends, the citrus, the
          rest of the collection.
        */}
        <Packs extras={extras} />
        {spotlight && <Spotlight product={spotlight} />}
        <GiftDiffusers extras={extras} />
        <Reviews extras={extras} />
        <ChristmasBlends catalog={catalog} />
        <Rituals catalog={catalog} />
        <Manifesto counts={counts} />
        <Catalog catalog={catalog} />
        <Faq />
        <FinalCall />
        <StickyCall />
      </div>
    </ProductViewProvider>
  );
}

const GREEN_MONTH_HERO_QUERY = `#graphql
  query GreenMonthHero(
    $buyer: BuyerInput
    $oils: String!
    $blends: String!
    $diffusers: String!
    $nebulizers: String!
    $spotlight: String!
  ) @inContext(buyer: $buyer) {
    oils: collection(handle: $oils) {
      productsCount
    }
    blends: collection(handle: $blends) {
      productsCount
    }
    diffusers: collection(handle: $diffusers) {
      productsCount
    }
    nebulizers: collection(handle: $nebulizers) {
      productsCount
    }
    spotlight: product(handle: $spotlight) {
      ...LandingProduct
      images(first: 6) {
        nodes {
          ...LandingImage
        }
      }
    }
  }
  ${LANDING_PRODUCT_FRAGMENT}
` as const;

const GREEN_MONTH_CATALOG_QUERY = `#graphql
  query GreenMonthCatalog($buyer: BuyerInput, $singles: String!, $blends: String!) @inContext(buyer: $buyer) {
    singles: collection(handle: $singles) {
      products(first: 100, sortKey: BEST_SELLING) {
        nodes {
          ...LandingProduct
        }
      }
    }
    blends: collection(handle: $blends) {
      products(first: 60, sortKey: BEST_SELLING) {
        nodes {
          ...LandingProduct
        }
      }
    }
  }
  ${LANDING_PRODUCT_FRAGMENT}
` as const;

const GREEN_MONTH_EXTRAS_QUERY = `#graphql
  fragment LandingReview on ProductReview {
    id
    rating
    title
    comment
    createdAt
    author {
      name
      initials
    }
  }
  fragment ReviewedProduct on Product {
    title
    reviews(first: 20) {
      nodes {
        ...LandingReview
      }
    }
  }
  query GreenMonthExtras(
    $buyer: BuyerInput
    $packs: String!
    $r1: String!
    $r2: String!
    $r3: String!
    $g1: String!
    $g2: String!
    $g3: String!
    $g4: String!
    $g5: String!
    $g6: String!
    $g7: String!
    $g8: String!
  ) @inContext(buyer: $buyer) {
    packs: products(first: 24, query: $packs) {
      nodes {
        ...LandingProduct
      }
    }
    r1: product(handle: $r1) {
      ...ReviewedProduct
    }
    r2: product(handle: $r2) {
      ...ReviewedProduct
    }
    r3: product(handle: $r3) {
      ...ReviewedProduct
    }
    g1: product(handle: $g1) {
      ...LandingProduct
    }
    g2: product(handle: $g2) {
      ...LandingProduct
    }
    g3: product(handle: $g3) {
      ...LandingProduct
    }
    g4: product(handle: $g4) {
      ...LandingProduct
    }
    g5: product(handle: $g5) {
      ...LandingProduct
    }
    g6: product(handle: $g6) {
      ...LandingProduct
    }
    g7: product(handle: $g7) {
      ...LandingProduct
    }
    g8: product(handle: $g8) {
      ...LandingProduct
    }
  }
  ${LANDING_PRODUCT_FRAGMENT}
` as const;
