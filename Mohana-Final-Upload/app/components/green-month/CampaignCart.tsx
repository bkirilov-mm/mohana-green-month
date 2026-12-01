import {Dialog} from '~/components/Dialog';
import {beginCheckout, changeCart, closeCart, refresh, useCampaignCart} from '~/lib/green-month-host';
import type {CampaignCart} from '~/routes/api.green-month-cart';

type Lines = CampaignCart['lines'];
function offers(lines: Lines) {
  const groups = new Map<string, Lines>();
  for (const line of lines) {
    const key = line.bundle?.id ?? line.id;
    groups.set(key, [...(groups.get(key) ?? []), line]);
  }
  const selections = new Map<string, Lines[]>();
  for (const group of groups.values()) {
    const first = group[0],
      bundle = first.bundle;
    const key = bundle?.product
      ? JSON.stringify([
          bundle.product.id,
          group.map((line) => [line.variantId, line.quantity / bundle.quantity]).sort(),
        ])
      : first.id;
    selections.set(key, [...(selections.get(key) ?? []), group]);
  }
  return selections;
}

export function CampaignCartDrawer() {
  const {open, cart, pending, confirmed, message} = useCampaignCart();
  const disabled = pending || !confirmed;
  const lines = cart?.lines ?? [];
  return (
    <Dialog open={open} onClose={closeCart} variant="drawer" heading="Твоята количка">
      <div className="flex min-h-full flex-col gap-5 bg-cream p-5 text-forest">
        {lines.length === 0 && !pending && confirmed && <p>Количката ти е празна.</p>}
        {[...offers(lines)].map(([key, groups]) => {
          const group = groups[0],
            first = group[0],
            bundle = first.bundle;
          const quantity = bundle ? groups.reduce((n, g) => n + g[0].bundle!.quantity, 0) : first.quantity;
          const amount = groups.flat().reduce((n, line) => n + Math.round(Number(line.amount.amount) * 100), 0) / 100;
          const cost = new Intl.NumberFormat('bg-BG', {style: 'currency', currency: first.amount.currencyCode}).format(
            amount,
          );
          const title = bundle?.title ?? first.title;
          const decrease = () => {
            if (!bundle) return changeCart({operation: 'update', id: first.id, quantity: quantity - 1});
            const target = groups.find((g) => g[0].bundle?.quantity === 1) ?? group;
            return changeCart({
              operation: 'decreaseBundle',
              id: target[0].bundle!.id,
              quantity: target[0].bundle!.quantity,
            });
          };
          const increase = () =>
            bundle?.product
              ? changeCart({
                  operation: 'bundle',
                  id: bundle.product.id,
                  quantity: 1,
                  variantIds: group.map((line) => line.variantId),
                })
              : changeCart({operation: 'update', id: first.id, quantity: quantity + 1});
          return (
            <section key={key} className="border-b border-forest/15 pb-4">
              <div className="flex items-start gap-3">
                {first.image && !bundle && <img src={first.image} alt="" className="size-14 rounded-lg object-cover" />}
                <div className="min-w-0 flex-1">
                  <strong>{title}</strong>
                  {!bundle && first.variant && <p>{first.variant}</p>}
                  {bundle && (
                    <ul className="mt-2 text-small">
                      {group.map((line) => (
                        <li key={line.id}>
                          {line.quantity / bundle.quantity} × {line.title} {line.variant}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <strong className="whitespace-nowrap">{cost}</strong>
              </div>
              <div className="flex items-center gap-2">
                {(bundle?.product || first.adjustable) && (
                  <button
                    className="min-h-11 min-w-11"
                    aria-label={'Намали количеството на ' + title}
                    disabled={disabled || quantity <= (bundle ? 1 : Math.max(1, first.minimum))}
                    onClick={() => void decrease()}
                  >
                    −
                  </button>
                )}
                <span>{quantity} бр.</span>
                {(bundle?.product || first.adjustable) && (
                  <button
                    className="min-h-11 min-w-11"
                    aria-label={'Увеличи количеството на ' + title}
                    disabled={disabled}
                    onClick={() => void increase()}
                  >
                    +
                  </button>
                )}
              </div>
              <button
                type="button"
                className="min-h-11 underline"
                disabled={disabled}
                onClick={() =>
                  void changeCart({operation: 'remove', id: first.id, lineIds: groups.flat().map((line) => line.id)})
                }
              >
                {bundle ? 'Премахни комплекта' : 'Премахни'}
              </button>
            </section>
          );
        })}
        <p role="status">{pending ? 'Обновяваме количката…' : message}</p>
        {!confirmed && (
          <button onClick={() => void refresh()} className="gm-button gm-button-line">
            Обнови количката
          </button>
        )}
        {cart && lines.length > 0 && (
          <div className="mt-auto grid gap-3">
            <p className="flex justify-between text-heading">
              <span>Общо</span>
              <strong>{cart.total.formatted}</strong>
            </p>
            <p className="text-small">Доставката се изчислява при поръчка.</p>
            <button
              className="gm-button gm-button-forest justify-center"
              disabled={disabled}
              onClick={() => void beginCheckout()}
            >
              Към плащане
            </button>
          </div>
        )}
        <button className="gm-button gm-button-line justify-center" onClick={closeCart}>
          Продължи разглеждането
        </button>
      </div>
    </Dialog>
  );
}
