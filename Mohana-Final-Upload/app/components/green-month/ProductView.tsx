import {createContext, type ReactNode, use, useCallback, useEffect, useMemo, useState} from 'react';
import {useFetcher} from 'react-router';
import {useTranslation} from '@cloudcart/nitrogen';
import {Image, RichText} from '@cloudcart/nitrogen-react';
import type {GreenMonthProductQuery, LandingProductFragment} from 'storefrontapi.generated';
import {Dialog} from '~/components/Dialog';
import {AccordionItem} from '~/components/ui/Accordion';
import {CloseIcon} from '~/components/ui/icons';
import {ImagePlaceholder} from '~/components/ui/ImagePlaceholder';
import {Price} from '~/components/ui/Price';
import {QuantityStepper} from '~/components/ui/QuantityStepper';
import {COPY, plain, RESERVATION, splitTitle} from '~/lib/green-month';
import {addToHostCart, type HostLine, openCart, storeNumber, useCampaignCart} from '~/lib/green-month-host';
import {CampaignCartDrawer} from './CampaignCart';
import {shownCompareAtPrice} from '~/lib/variants';
import {ArrowIcon, CheckIcon, LeafIcon} from './marks';

type ViewProduct = NonNullable<GreenMonthProductQuery['product']>;
type ViewVariant = ViewProduct['variants']['nodes'][number];

type ProductViewApi = {
  /** Opens a product in the page's own window: what the card knows at once, the rest as it loads. */
  open: (product: LandingProductFragment) => void;
  /** A quick add went to the cart (or did not): a word at the bottom of the screen. */
  notify: (notice: Notice) => void;
};

type Notice = {ok: boolean; message?: string};

const ProductViewContext = createContext<ProductViewApi | null>(null);

/** The page's product window and its notices; `null` outside the Green Month page. */
export function useProductView() {
  return use(ProductViewContext);
}

/**
 * The Green Month page's products open on the page itself, never on another site: a window over the page with the
 * product's pictures, choices, description, a pack's parts and its best reviews, and the add to the cart. Whatever
 * the card already shows appears at once; the rest comes from `/green-month/product/{handle}`.
 */
export function ProductViewProvider({children}: {children: ReactNode}) {
  const [preview, setPreview] = useState<LandingProductFragment | null>(null);
  const [open, setOpen] = useState(false);
  const cart = useCampaignCart();
  useEffect(() => { if (cart.open) setOpen(false); }, [cart.open]);
  const [notice, setNotice] = useState<(Notice & {key: number}) | null>(null);
  const fetcher = useFetcher<{product: ViewProduct | null}>();
  const {load} = fetcher;

  const api = useMemo<ProductViewApi>(
    () => ({
      open(product) {
        setPreview(product);
        setOpen(true);
        void load(`/green-month/product/${encodeURIComponent(product.handle)}`);
      },
      notify(next) {
        setNotice({...next, key: Date.now()});
      },
    }),
    [load],
  );

  // The notice says its word and goes.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), notice.ok ? 5000 : 7000);
    return () => clearTimeout(timer);
  }, [notice]);

  const loaded = fetcher.data?.product;
  const product = preview && loaded?.handle === preview.handle ? loaded : null;
  // The last answer came and had no product: it failed or the product is gone.
  const failed = fetcher.state === 'idle' && fetcher.data !== undefined && fetcher.data.product === null;

  return (
    <ProductViewContext value={api}>
      {children}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        heading={preview ? splitTitle(preview.title,preview.handle).name : COPY.product.loading}
        variant="fullscreen"
        bare
      >
        {preview && (
          <ProductWindow
            key={preview.handle}
            preview={preview}
            product={product}
            failed={failed}
            onClose={() => setOpen(false)}
          />
        )}
      </Dialog>
      {notice && !cart.open && <Toast key={notice.key} notice={notice} onClose={() => setNotice(null)} />}
      <CampaignCartDrawer />
    </ProductViewContext>
  );
}

function ProductWindow({
  preview,
  product,
  failed,
  onClose,
}: {
  preview: LandingProductFragment;
  product: ViewProduct | null;
  failed: boolean;
  onClose: () => void;
}) {
  const {t} = useTranslation();
  const {kind, name, detail} = splitTitle(preview.title,preview.handle);
  const percent = preview.productType === 'bundle' ? null : (product?.discount ?? preview.discount)?.percent;

  return (
    <div className="gm-pv-layer">
      {/* eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-static-element-interactions -- a click beside the window is the pointer's way to close it; the keyboard's are Escape and the close button */}
      <div className="gm-pv-scrim" onClick={onClose} />
      <article className="gm-pv">
        <button type="button" aria-label={t('actions.close')} className="gm-pv-close" onClick={onClose}>
          <CloseIcon aria-hidden="true" className="size-5" />
        </button>
        <div className="gm-pv-grid">
          <Gallery preview={preview} product={product} percent={percent} />

          <div className="gm-pv-info">
            {kind && <p className="gm-eyebrow text-leaf-deep">{kind}</p>}
            <p className="gm-serif gm-pv-title text-forest">{name}</p>
            {detail && <p className="mt-1 text-ink-muted">{detail}</p>}
            <Rating summary={product?.reviewSummary ?? preview.reviewSummary} />

            {product ? (
              <Details product={product} onClose={onClose} />
            ) : (
              <div className="mt-8" aria-busy={!failed}>
                <p className="text-heading">
                  <Price
                    price={preview.selectedOrFirstAvailableVariant?.price ?? preview.priceRange.minVariantPrice}
                    compareAtPrice={shownCompareAtPrice(
                      preview.selectedOrFirstAvailableVariant?.compareAtPrice,
                      preview.discount,
                    )}
                  />
                </p>
                {failed ? (
                  <p className="mt-6 text-ink-muted">{COPY.product.failed}</p>
                ) : (
                  <div className="mt-8 flex flex-col gap-3" aria-label={COPY.product.loading}>
                    <span className="gm-pv-skeleton h-4 w-11/12" />
                    <span className="gm-pv-skeleton h-4 w-4/5" />
                    <span className="gm-pv-skeleton h-4 w-2/3" />
                    <span className="gm-pv-skeleton mt-6 h-12 w-full" />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}

/** The product's pictures: one large, the rest to choose from. */
function Gallery({
  preview,
  product,
  percent,
}: {
  preview: LandingProductFragment;
  product: ViewProduct | null;
  percent?: number | null;
}) {
  const {t} = useTranslation();
  const [shown, setShown] = useState(0);
  const pictures = product?.images.nodes.length
    ? product.images.nodes
    : preview.featuredImage
      ? [preview.featuredImage]
      : [];
  const picture = pictures[Math.min(shown, pictures.length - 1)];
  const pack = (product?.productType ?? preview.productType) === 'bundle';

  return (
    <div className="gm-pv-gallery">
      <div className="gm-pv-media" data-cover={pack || undefined} data-first={shown === 0 || undefined}>
        {picture ? (
          <Image key={picture.url} data={picture} alt="" sizes="(min-width: 990px) 40vw, 100vw" loading="eager" />
        ) : (
          <ImagePlaceholder />
        )}
        {percent ? (
          <span className="gm-badge absolute top-4 left-4">{t('product.discountBadge', {percent})}</span>
        ) : null}
      </div>
      {pictures.length > 1 && (
        <div className="gm-pv-thumbs">
          {pictures.map((image, index) => (
            <button
              key={image.url}
              type="button"
              aria-pressed={index === shown}
              aria-label={`${index + 1}/${pictures.length}`}
              onClick={() => setShown(index)}
              className="gm-thumb aspect-square bg-cream"
            >
              <Image data={image} alt="" sizes="6rem" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Rating({summary}: {summary?: {averageRating: number; totalCount: number} | null}) {
  if (!summary?.totalCount) return null;
  return (
    <p className="mt-4 flex items-center gap-2 text-small text-ink">
      <span className="gm-stars" aria-hidden="true">
        {'★'.repeat(Math.round(summary.averageRating))}
      </span>
      <span>
        <strong className="font-bold">{summary.averageRating.toFixed(1).replace('.', ',')}</strong>{' '}
        {COPY.product.rating}, {summary.totalCount} {summary.totalCount === 1 ? 'ревю' : 'ревюта'}
      </span>
    </p>
  );
}

/** Everything the window shows once the product has come: price, choices, the add, a pack's parts, the words. */
function Details({product, onClose}: {product: ViewProduct; onClose: () => void}) {
  const variants = product.variants.nodes;
  const first = variants.find((v) => v.id === product.selectedOrFirstAvailableVariant?.id) ?? variants[0];
  const [chosen, setChosen] = useState<Record<string, string>>(() =>
    Object.fromEntries((first?.selectedOptions ?? []).map((option) => [option.name, option.value])),
  );
  const variant =
    variants.find((v) => v.selectedOptions.every((option) => chosen[option.name] === option.value)) ?? first;
  const choices = product.options.filter((option) => option.values.length > 1);
  const parts = product.bundle?.products ?? [];
  const reviews = product.reviews.nodes
    .filter((r) => r.rating === 5 && r.comment.trim().length >= 30 && !RESERVATION.test(r.comment))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);

  return (
    <>
      <p className="mt-6 text-heading">
        {variant && (
          <Price
            price={variant.price}
            compareAtPrice={shownCompareAtPrice(
              variant.compareAtPrice ?? product.bundle?.compareAtPrice,
              product.discount,
            )}
          />
        )}
      </p>

      {product.productType === 'bundle' ? (() => {
        const before = shownCompareAtPrice(variant?.compareAtPrice ?? product.bundle?.compareAtPrice,product.discount);
        if (!variant || !before || before.currencyCode !== variant.price.currencyCode || Number(before.amount)<=Number(variant.price.amount)) return null;
        const percent=(Number(before.amount)-Number(variant.price.amount))/Number(before.amount);
        return <p className="gm-pv-prose mt-5 text-ink">Спестяваш {new Intl.NumberFormat('bg-BG',{style:'percent',maximumFractionDigits:2}).format(percent)} с този пакет.</p>;
      })() : product.shortDescription && <RichText data={product.shortDescription} className="gm-pv-prose mt-5 text-ink" />}

      {choices.map((option) => (
        <fieldset key={option.name} className="mt-6">
          <legend className="gm-eyebrow text-ink-muted">{option.name}</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {option.values.map((value) => {
              const match = variants.find((v) =>
                v.selectedOptions.every((o) =>
                  o.name === option.name ? o.value === value : chosen[o.name] === o.value,
                ),
              );
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={chosen[option.name] === value}
                  disabled={!match?.availableForSale}
                  onClick={() => setChosen({...chosen, [option.name]: value})}
                  className="gm-tab aria-pressed:border-forest aria-pressed:bg-forest aria-pressed:text-cream disabled:opacity-40"
                >
                  {value}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

      {variant && <Buy product={product} variant={variant} onClose={onClose} />}

      <ul className="mt-6 grid gap-2 text-small text-ink">
        {COPY.product.proofs.map((proof) => (
          <li key={proof} className="flex items-center gap-2">
            <LeafIcon className="size-4 shrink-0 text-leaf-deep" />
            {proof}
          </li>
        ))}
      </ul>

      {parts.length > 0 && (
        <section className="mt-10">
          <h3 className="gm-eyebrow text-leaf-deep">{COPY.product.inPack}</h3>
          <ul className="mt-4 grid gap-3">
            {parts.map((part) => (
              <li key={part.product.id} className="flex items-center gap-4">
                <span className="gm-pv-part">
                  {part.product.featuredImage ? (
                    <Image data={part.product.featuredImage} alt="" sizes="4rem" />
                  ) : (
                    <ImagePlaceholder />
                  )}
                </span>
                <span className="text-ink">
                  {part.quantity > 1 && <strong className="font-bold">{part.quantity} × </strong>}
                  {part.product.title}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-10 border-t border-ink/10">
        {product.descriptionHtml.trim() && (
          <AccordionItem title={COPY.product.description} defaultOpen className="border-ink/10">
            <RichText data={product.descriptionHtml.replace(/(Небюлайзер)\s+Небюлайзер/gi,'$1')} headingStart={4} className="gm-pv-prose text-ink" />
          </AccordionItem>
        )}
        {product.tabs
          .filter((tab) => tab.contentHtml.trim())
          .map((tab) => (
            <AccordionItem key={tab.id} title={tab.title} className="border-ink/10">
              <RichText data={tab.contentHtml} headingStart={4} className="gm-pv-prose text-ink" />
            </AccordionItem>
          ))}
      </div>

      {reviews.length > 0 && (
        <section className="mt-10">
          <h3 className="gm-eyebrow text-leaf-deep">{COPY.product.reviews}</h3>
          <ul className="mt-4 grid gap-3">
            {reviews.map((review) => (
              <li key={review.id} className="gm-review p-5">
                <p className="gm-stars" aria-hidden="true">
                  {'★'.repeat(review.rating)}
                </p>
                <p className="mt-2 text-ink">{plain(review.comment)}</p>
                <p className="mt-3 text-small font-bold text-ink">{plain(review.author.name)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/**
 * The quantity and the add. Framed by the store, the line goes to the store's own cart and the window says so, with
 * the way to the cart; on its own, to this storefront's cart, whose drawer opens - or, for a pack, its page here.
 */
function Buy({product, variant, onClose}: {product: ViewProduct; variant: ViewVariant; onClose: () => void}) {
  const {t} = useTranslation();
  const min = Math.max(1, variant.minimumQuantity);
  const [quantity, setQuantity] = useState(min);
  const {status, message, add} = useHostAdd();
  // This storefront's own add asked the store's up-sell first, as the cards do; its answer opens the cart.
  const pack = product.productType === 'bundle';
  const parts = product.bundle?.products ?? [];
  const [pickedParts,setPickedParts]=useState<Record<string,string>>({});
  const componentVariant=(part:typeof parts[number])=>part.product.variants.nodes.find(v=>v.availableForSale && v.id===pickedParts[part.product.id]) ?? part.product.variants.nodes.find(v=>v.availableForSale);
  const partsReady = parts.length>0 && parts.every(part=>componentVariant(part));

  if (!product.availableForSale || !variant.availableForSale || (pack && !partsReady)) {
    return <p className="mt-8 font-bold text-coral-deep">{t('product.soldOut')}</p>;
  }

  if (status === 'added') {
    return (
      <div className="gm-pv-added mt-8" role="status">
        <p className="flex items-center gap-2 font-bold text-forest">
          <CheckIcon className="size-5 text-leaf-deep" />
          {COPY.product.added}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={openCart} className="gm-button gm-button-forest">
            {COPY.product.toCart}
            <ArrowIcon className="size-4" />
          </button>
          <button type="button" onClick={onClose} className="gm-button gm-button-line text-forest">
            {COPY.product.keepShopping}
          </button>
        </div>
      </div>
    );
  }

  const stepper = (
    <QuantityStepper value={quantity} min={min} onChange={(value) => setQuantity(value)} className="bg-paper" />
  );

  const line: HostLine = {
      productId: storeNumber(product.id),
      variantId: storeNumber(variant.id),
      quantity,
      parts: pack
        ? parts.map((part) => ({
            productId: storeNumber(part.product.id),
            variantId: storeNumber(componentVariant(part)!.id),
          }))
        : undefined,
    };
    return (
      <div className="gm-pv-buy mt-8">
        {pack && parts.filter(p=>p.product.variants.nodes.filter(v=>v.availableForSale).length>1).map(part=><label key={part.product.id} className="grid w-full gap-2">
           {part.product.title}
           <select value={componentVariant(part)?.id} onChange={event=>setPickedParts({...pickedParts,[part.product.id]:event.target.value})}>
             {part.product.variants.nodes.filter(v=>v.availableForSale).map(v=><option key={v.id} value={v.id}>{v.title}</option>)}
           </select>
         </label>)}
        {stepper}
        <button
          type="button"
          aria-busy={status === 'adding'}
          disabled={status === 'adding'}
          onClick={() => void add(line)}
          className="gm-button gm-button-forest flex-1 justify-center"
        >
          {status === 'adding' ? COPY.product.adding : COPY.product.add}
          <ArrowIcon className="size-4" />
        </button>
        {status === 'failed' && (
          <p role="alert" className="w-full text-small text-coral-deep">
            {message ?? COPY.product.failed}
          </p>
        )}
      </div>
    );
}

/** An add to the store's own cart and how it went: added for a moment, then ready again. */
export function useHostAdd() {
  const [status, setStatus] = useState<'idle' | 'adding' | 'added' | 'failed'>('idle');
  const [message, setMessage] = useState<string | undefined>();
  const add = useCallback(async (line: HostLine) => {
    setStatus('adding');
    setMessage(undefined);
    const result = await addToHostCart(line);
    setStatus(result.ok ? 'added' : 'failed');
    if (!result.ok) setMessage(result.message);
    return result;
  }, []);
  return {status, message, add, reset: () => setStatus('idle')};
}

/** The word after a quick add: added, with the way to the cart - or why not. */
function Toast({notice, onClose}: {notice: Notice; onClose: () => void}) {
  const {t} = useTranslation();
  return (
    <div role="status" className="gm-toast" data-failed={!notice.ok || undefined}>
      {notice.ok ? <CheckIcon className="size-5 shrink-0 text-leaf" /> : null}
      <p className="flex-1">{notice.ok ? COPY.product.added : (notice.message ?? COPY.product.failed)}</p>
      {notice.ok && (
        <button type="button" onClick={openCart} className="font-bold text-leaf underline-offset-4 hover:underline">
          {COPY.product.toCart}
        </button>
      )}
      <button type="button" aria-label={t('actions.close')} onClick={onClose} className="-mr-2 p-2 text-cream/70">
        <CloseIcon aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
