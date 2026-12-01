import {Suspense} from 'react';
import {Await} from 'react-router';
import type {LandingProductFragment} from 'storefrontapi.generated';
import {CHRISTMAS_BLENDS, COPY, GIFT_DIFFUSERS} from '~/lib/green-month';
import {LandingProductCard, LandingProductCardPlaceholder} from './LandingProductCard';
import type {ExtrasData} from './Packs';
import type {CatalogData} from './Rituals';
import {Garland, ParcelIcon, StarIcon} from './marks';

/**
 * The season's own two blends, Joy of Christmas and Warm Christmas: each on a dark window under a light snow, its card
 * (one tap to the cart) beside the notes it is made of, top to base - what a gift is chosen by.
 */
export function ChristmasBlends({catalog}: {catalog: CatalogData}) {
  const {christmas} = COPY;

  return (
    <section id="christmas" aria-labelledby="gm-christmas-title" className="gm-grain scroll-mt-16 py-20 md:py-28">
      <Garland className="gm-garland gm-garland-start gm-garland-small text-moss" />
      <Garland className="gm-garland gm-garland-end gm-garland-small text-moss" />
      <div className="mx-auto max-w-page px-gutter md:px-gutter-md">
        <div className="gm-reveal mx-auto max-w-campaign-heading text-center">
          <p className="gm-eyebrow inline-flex items-center gap-3 text-leaf-deep">
            <StarIcon className="size-4 text-gilt" />
            {christmas.eyebrow}
            <StarIcon className="size-4 text-gilt" />
          </p>
          <h2 id="gm-christmas-title" className="gm-heading mt-5 text-forest">
            {christmas.heading}
          </h2>
          <p className="gm-lead mx-auto mt-5 max-w-lead text-ink-muted">{christmas.lead}</p>
          <ShippingNudge className="mt-6" />
        </div>

        <ul className="mt-12 grid gap-4 md:gap-6 lg:grid-cols-2">
          {CHRISTMAS_BLENDS.map((blend) => (
            <li key={blend.handle} className="gm-xmas gm-dark gm-snow gm-reveal">
              <div className="gm-xmas-card">
                <Suspense fallback={<LandingProductCardPlaceholder />}>
                  <Await resolve={catalog}>
                    {(data) => {
                      const product = data?.blends.find((item) => item.handle === blend.handle);
                      return product ? (
                        <LandingProductCard
                          product={product}
                          sizes="(min-width: 990px) 20vw, (min-width: 750px) 36vw, 46vw"
                        />
                      ) : (
                        <LandingProductCardPlaceholder />
                      );
                    }}
                  </Await>
                </Suspense>
              </div>
              <div className="gm-xmas-notes">
                <p className="gm-eyebrow text-gilt">{blend.mood}</p>
                <dl className="mt-5">
                  {blend.notes.map((note) => (
                    <div key={note.label} className="gm-xmas-note">
                      <dt className="gm-eyebrow text-cream/70">{note.label}</dt>
                      <dd className="gm-serif mt-1 text-subheading text-cream">{note.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Where the oils fill an order up: the free delivery a larger order reaches. */
export function ShippingNudge({className = ''}: {className?: string}) {
  return (
    <p className={`gm-nudge ${className}`}>
      <ParcelIcon className="size-5 shrink-0 text-leaf-deep" />
      <span>{COPY.nudge}</span>
    </p>
  );
}

/** Diffusers and nebulizers to give: the gift that is used every day, each one tap from the cart or its window. */
export function GiftDiffusers({extras}: {extras: ExtrasData}) {
  const {diffusers} = COPY;

  return (
    <section id="diffusers" aria-labelledby="gm-diffusers-title" className="scroll-mt-16 bg-cream py-20 md:py-28">
      <div className="mx-auto max-w-page px-gutter md:px-gutter-md">
        <div className="grid gap-6 md:grid-cols-12 md:items-end">
          <div className="gm-reveal md:col-span-7">
            <p className="gm-eyebrow gm-eyebrow-rule text-leaf-deep">{diffusers.eyebrow}</p>
            <h2 id="gm-diffusers-title" className="gm-heading mt-5 text-forest">
              {diffusers.heading}
            </h2>
          </div>
          <p className="gm-lead gm-reveal text-ink-muted md:col-span-4 md:col-start-9">{diffusers.lead}</p>
        </div>
        <Suspense fallback={<DiffuserGrid />}>
          <Await resolve={extras}>{(data) => <DiffuserGrid products={data?.diffusers ?? []} />}</Await>
        </Suspense>
      </div>
    </section>
  );
}

function DiffuserGrid({products}: {products?: LandingProductFragment[]}) {
  if (products && !products.length) return null;
  return (
    <ul className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {products
        ? products.map((product) => (
            <li key={product.id}>
              <LandingProductCard product={product} sizes="(min-width: 990px) 22vw, (min-width: 750px) 22vw, 46vw" />
            </li>
          ))
        : GIFT_DIFFUSERS.map((handle) => (
            <li key={handle}>
              <LandingProductCardPlaceholder />
            </li>
          ))}
    </ul>
  );
}
