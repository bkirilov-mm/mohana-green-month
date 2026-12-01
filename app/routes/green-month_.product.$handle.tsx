import type {Route} from './+types/green-month_.product.$handle';
import {SHARED_PAGE} from '~/lib/page-cache';

/** The same answer for every visitor who is not signed in: served from the page cache (`server.ts`). */
export const handle = SHARED_PAGE;

/** Its answer depends on its address alone: an add to the cart does not reload it. */
export function shouldRevalidate() {
  return false;
}

/**
 * A product as the Green Month page opens it in its own window (`ProductView`): its pictures, choices, description,
 * a pack's parts and its best reviews - so a visitor reads about a product without leaving the page. A resource route.
 */
export async function loader({context, params}: Route.LoaderArgs) {
  const {storefront, customerAccount} = context;
  const buyer = await customerAccount.getBuyer();
  const data = await storefront.query(GREEN_MONTH_PRODUCT_QUERY, {variables: {handle: params.handle, buyer}});
  return {product: data.product};
}

/**
 * In the browser, a request that fails answers no product: the window says so, and the page around it stays. A
 * fetcher's error would otherwise take the whole page to its error screen.
 */
export async function clientLoader({serverLoader}: Route.ClientLoaderArgs) {
  try {
    return await serverLoader();
  } catch {
    return {product: null};
  }
}

const GREEN_MONTH_PRODUCT_QUERY = `#graphql
  fragment ViewMoney on MoneyV2 {
    amount
    currencyCode
    formatted
  }
  fragment ViewImage on Image {
    altText
    url
    width
    height
  }
  query GreenMonthProduct($handle: String!, $buyer: BuyerInput) @inContext(buyer: $buyer) {
    product(handle: $handle) {
      id
      handle
      title
      productType
      availableForSale
      shortDescription
      descriptionHtml
      tabs {
        id
        title
        contentHtml
      }
      featuredImage {
        ...ViewImage
      }
      images(first: 8) {
        nodes {
          ...ViewImage
        }
      }
      discount {
        percent
        hideDiscountPrice
      }
      priceRange {
        minVariantPrice {
          ...ViewMoney
        }
        maxVariantPrice {
          ...ViewMoney
        }
      }
      options {
        name
        values
      }
      selectedOrFirstAvailableVariant(selectedOptions: [], ignoreUnknownOptions: true) {
        id
      }
      variants(first: 50) {
        nodes {
          id
          availableForSale
          minimumQuantity
          selectedOptions {
            name
            value
          }
          price {
            ...ViewMoney
          }
          compareAtPrice {
            ...ViewMoney
          }
        }
      }
      bundle {
        compareAtPrice {
          ...ViewMoney
        }
        products {
          quantity
          product {
            id
            title
            featuredImage {
              ...ViewImage
            }
            variants(first: 100) {
              nodes {
                id
                title
                availableForSale
              }
            }
          }
        }
      }
      reviewSummary {
        averageRating
        totalCount
      }
      reviews(first: 20) {
        nodes {
          id
          rating
          comment
          createdAt
          author {
            name
            initials
          }
        }
      }
    }
  }
` as const;
