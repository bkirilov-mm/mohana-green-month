import {Dialog} from '~/components/Dialog';
import {changeCart, closeCart, refresh, useCampaignCart} from '~/lib/green-month-host';

export function CampaignCartDrawer() {
  const {open,cart,pending,confirmed,message} = useCampaignCart();
  const disabled = pending || !confirmed;
  const lines = cart?.lines ?? [];
  const groups = new Map<string, typeof lines>();
  for (const line of lines) {
    const key = line.bundle?.id ?? line.id;
    groups.set(key,[...(groups.get(key) ?? []),line]);
  }
  return <Dialog open={open} onClose={closeCart} variant="drawer" heading="Твоята количка">
    <div className="flex min-h-full flex-col gap-5 bg-cream p-5 text-forest">
      {lines.length === 0 && !pending && <p>Количката ти е празна.</p>}
      {[...groups.values()].map(group=>{
        const first=group[0], bundle=first.bundle;
        return <section key={bundle?.id ?? first.id} className="border-b border-forest/15 pb-4">
          {bundle && <h3 className="gm-serif mb-3 text-heading">{bundle.title} × {bundle.quantity}</h3>}
          {group.map(line=><div key={line.id} className="mb-3 flex items-start gap-3">
            {line.image && <img src={line.image} alt="" className="size-14 rounded-lg object-cover" />}
            <div className="min-w-0 flex-1"><strong>{line.title}</strong>
              {line.variant && <p className="text-small">{line.variant}</p>}
              <div className="flex items-center gap-2">
                {!bundle && line.adjustable && <button className="min-h-11 min-w-11" aria-label={'Намали количеството на '+line.title} disabled={disabled || line.quantity<=Math.max(1,line.minimum)} onClick={()=>void changeCart({operation:'update',id:line.id,quantity:line.quantity-1})}>−</button>}
                <span>{line.quantity} бр.</span>
                {!bundle && line.adjustable && <button className="min-h-11 min-w-11" aria-label={'Увеличи количеството на '+line.title} disabled={disabled} onClick={()=>void changeCart({operation:'update',id:line.id,quantity:line.quantity+1})}>+</button>}
              </div>
            </div><span className="whitespace-nowrap">{line.amount.formatted}</span>
          </div>)}
          <button type="button" className="min-h-11 underline" disabled={disabled} onClick={()=>void changeCart({operation:'remove',id:first.id,lineIds:group.map(l=>l.id)})}>{bundle?'Премахни комплекта':'Премахни'}</button>
        </section>;
      })}
      <p role="status">{pending?'Обновяваме количката…':message}</p>
      {!confirmed && <button onClick={()=>void refresh()} className="gm-button gm-button-line">Обнови количката</button>}
      {cart && lines.length>0 && <div className="mt-auto grid gap-3">
        <p className="flex justify-between text-heading"><span>Общо</span><strong>{cart.total.formatted}</strong></p>
        <p className="text-small">Доставката се изчислява при поръчка.</p>
        {cart.checkoutUrl && !disabled && <a className="gm-button gm-button-forest justify-center" href={cart.checkoutUrl} target="_top">Към плащане</a>}
      </div>}
      <button className="gm-button gm-button-line justify-center" onClick={closeCart}>Продължи разглеждането</button>
    </div>
  </Dialog>;
}
