/**
 * The campaign page at `/green-month` - now the holiday offers ("Празнични предложения", to 4 January): its dates, the products it is built around and its words. The words
 * are the merchant's campaign copy, in the store's one language, as a CMS page's body would be - not the storefront's
 * interface, whose words stay in `app/locales/`. Change the campaign here; the page takes everything from this file and
 * the Storefront API (prices, discounts, stock, reviews and counts are always the store's own).
 */

/*
 * The offers run to about 3-4 January 2027, but the page names no end and counts nothing down (asked for, 2026-12-01):
 * it is taken down when they end.
 */

/** The highest discount the campaign promises, for the seal and the headings. */
export const CAMPAIGN_MAX_PERCENT = 30;

/** Free delivery from this order total, as the store's announcement bar says it. */
export const FREE_SHIPPING_FROM = '€69';

/** The store's categories the page counts and lists. */
export const COLLECTIONS = {
  oils: 'eterichni-masla',
  singles: 'single-oil',
  blends: 'blend-aromakompoziciya',
  diffusers: 'aroma-difuzeri',
  nebulizers: 'nebyulayzeri',
} as const;

/** The best-selling diffuser the page spotlights, with what its description says about it. */
export const SPOTLIGHT = {
  handle: 'aroma-difuzeri',
  kicker: 'Бестселър',
  heading: 'Ароматна мъгла',
  lead: 'Дифузерът, който клиентите ни оценяват най-високо. Тих, красив и толкова издръжлив, че работи цяла нощ с едно зареждане.',
  facts: [
    {value: '500 мл', label: 'резервоар'},
    {value: 'до 20 ч', label: 'работа'},
    {value: '50 м²', label: 'помещение'},
    {value: '728', label: 'цветови комбинации'},
  ],
} as const;

/** The diffusers whose customers' reviews the page quotes. */
export const REVIEWED_PRODUCTS = [
  'aroma-difuzeri',
  'aroma-difuzer-mohana-vaza-svetlo-darvo-i-svetlini-s-taymer',
  'aroma-difuzer-mohana-vaza-tamno-darvo-i-svetlini-s-taymer',
] as const;

/** Promo packs - a diffuser with oils - are found by the words their titles start with. */
export const PACKS_QUERY = 'Промо пакет';

export type Ritual = {
  id: string;
  label: string;
  heading: string;
  text: string;
  tip: string;
  handles: readonly string[];
};

/** What a visitor looks for this season: each a set of the oils and blends the store puts forward for the holidays. */
export const RITUALS: readonly Ritual[] = [
  {
    id: 'citrus',
    label: 'Цитрусови празници',
    heading: 'Ароматът на мандарини и портокали',
    text: 'Над 10 цитрусови масла - портокал, мандарина, клементина, тангерина, бергамот, грейпфрут, лайм и лимон. Най-голямото ни семейство масла и най-достъпният празничен подарък.',
    tip: 'Смеси портокал и бергамот в дифузера - и домът замирисва на празник.',
    handles: [
      'sweet-orange-10ml',
      'mandarina-10ml',
      'clementine-essential-oli-10ml-klementina',
      'tangerine-tangerina-10-ml',
      'div-portokal-wild-orange-10-ml',
      'bergamot-20-ml',
      'mandarin-green-zelena-mandarina-10-ml',
      'greypfrut-rozov-grapefruit-pink-10ml',
      'laym-10-ml',
      'limon-10ml',
      'petitgrain',
    ],
  },
  {
    id: 'mood',
    label: 'Уют и настроение',
    heading: 'За дългите зимни вечери',
    text: 'Композиции за спокойствие, радост и топлина у дома - от екзотичната The Secret of Egypt до френската лавандула от високите Алпи.',
    tip: 'Включи дифузера половин час преди гостите да дойдат.',
    handles: [
      'the-secret-of-egypt',
      'aroma-kompoziciya-relaks-relax-10-ml',
      'aroma-kompoziciya-happiness-10-ml',
      'freedom',
      'lavender-french-high-altitude-10ml',
      'aroma-kompoziciya-good-morning-10-ml',
      'aroma-kompoziciya-love-10-ml-copy',
      'relaxed-mind',
      'prosperity',
    ],
  },
  {
    id: 'care',
    label: 'Зимна грижа',
    heading: 'Леко дишане и спокоен сън',
    text: 'Готови композиции за студените месеци - за свободно дишане, за спокойна глава, за сън и за нови сили.',
    tip: 'Дифузирай сутрин и вечер в спалнята и детската стая.',
    handles: [
      'breathe-free',
      'congestion-relief-10ml',
      'aroma-kompoziciya-stress-relief-10-ml',
      'aroma-kompoziciya-sleep-assisting-podpomaga-zaspivaneto',
      'cramp-relief',
      'aroma-kompoziciya-revitalize-10-ml',
    ],
  },
];

/** The season's two blends, each with the notes its description lists, top to base. */
export const CHRISTMAS_BLENDS = [
  {
    handle: 'aroma-kompoziciya-joy-of-christmas-10-ml',
    mood: 'Светла и празнична',
    notes: [
      {label: 'Горни нотки', value: 'лимон, анасон, бор'},
      {label: 'Средни нотки', value: 'ела, канела'},
      {label: 'База', value: 'кедрово дърво'},
    ],
  },
  {
    handle: 'aroma-kompoziciya-warm-christmas-10-ml',
    mood: 'Топла и подправена',
    notes: [
      {label: 'Горни нотки', value: 'лимон, портокал, мента'},
      {label: 'Средни нотки', value: 'карамфил, индийско орехче, бор'},
      {label: 'База', value: 'кедрово дърво, касия'},
    ],
  },
] as const;

/** The diffusers and nebulizers the store puts under the tree, besides the spotlit one. */
export const GIFT_DIFFUSERS = [
  'aroma-difuzer-mohana-tadj-mahal-kristalen-zlatista-osnova',
  'aroma-difuzer-mohana-vaza-svetlo-darvo-i-svetlini-s-taymer',
  'aroma-difuzer-alba-v-zeleno',
  'aroma-difuzer-diya-v-cvyat-svetlo-darvo',
  'aroma-difuzer-bruno-s-reducirano-izlivane-cheren',
  'aroma-difuzer-mohana-roxy-v-byalo-200-ml-usb',
  'aroma-nebyulayzer-rojen',
  'aroma-nebyulayzer-ela',
] as const;

/** Every product a ritual shows, once. */
export const RITUAL_HANDLES = [...new Set(RITUALS.flatMap((ritual) => ritual.handles))];

/** The page's words, section by section. */
export const COPY = {
  seo: {
    title: 'Празнични предложения в Mohana - до -30% на етерични масла и дифузери',
    description: 'Празнични арома композиции, над 10 цитрусови масла, дифузери и подаръчни сетове с отстъпки до 30%.',
  },
  bar: {
    label: 'Празнични предложения',
    /** Where the full name does not fit: the phone's sticky call. */
    short: 'Празници в Mohana',
  },
  hero: {
    eyebrow: 'Зимата в Mohana',
    heading: ['Празнични', 'предложения'],
    lead: 'Сезонът, в който домът мирише на мандарини, канела и ела. Сезонните ни композиции, над 10 цитрусови масла и дифузери за подарък - с отстъпки до 30%. 100% чисти, неразредени, истински.',
    primary: 'Подаръчни сетове',
    secondary: 'Празничните аромати',
    upTo: 'до',
    seal: 'Празнични предложения · ',
    proofs: ['Безплатна доставка над €69', 'BoxNow от 2 €'],
  },
  truths: [
    'Зимни арома композиции',
    'Над 10 цитрусови масла',
    'Дифузери за подарък',
    '100% чисти и неразредени',
    'Безплатна доставка над €69',
    'Без синтетични аромати',
  ],
  /** Under the oils that fill an order up: the free delivery a larger order reaches. */
  nudge: 'Безплатна доставка над €69 - комбинирай сет или дифузер с няколко масла.',
  christmas: {
    eyebrow: 'Празникът в бутилка',
    heading: 'Два аромата, които миришат на празник',
    lead: 'Нашите зимни композиции - за дългите вечери, за украсата на елхата и като допълнение към дифузера, който подаряваш.',
  },
  rituals: {
    eyebrow: 'Ароматите на сезона',
    heading: 'Какво ще ухае у дома през празниците?',
    lead: 'Цитрусите, ароматите за уют и маслата за зимните дни - добави ги към сета или дифузера, за себе си или за подарък.',
    tipLabel: 'Съвет',
  },
  packs: {
    eyebrow: 'Подаръчни сетове',
    heading: 'Готов подарък. Дифузер и масла заедно.',
    lead: 'Дифузер и подбрани масла в един пакет - на по-добра цена, отколкото поотделно. Добави още няколко масла и над €69 доставката е безплатна.',
    view: 'Виж пакета',
  },
  manifesto: {
    eyebrow: 'Защо Mohana',
    quote: 'Много от популярните масла на пазара съдържат синтетични аромати, които не помагат, а могат да навредят.',
    answer: 'Нашите - не.',
    pillars: [
      {
        heading: '100% чисти и неразредени',
        text: 'Концентрирани масла без синтетични добавки и разредители. Само растението - нищо друго.',
      },
      {
        heading: 'Парна дестилация и студено пресоване',
        text: 'Всяка бутилка съдържа всички природни елементи, необходими за ефективна ароматерапия.',
      },
      {
        heading: 'Прозрачност',
        text: 'Вярваме, че грижата за човека и грижата за природата са едно и също.',
      },
    ],
    stats: {
      oils: 'етерични масла',
      blends: 'арома композиции',
      diffusers: 'дифузера и небюлайзера',
    },
    family: 'Довери се на силата на природата - за себе си и за близките си.',
  },
  spotlight: {
    reviews: 'реални ревюта',
  },
  diffusers: {
    eyebrow: 'Подарък под елхата',
    heading: 'Дифузер, който става част от дома',
    lead: 'Дифузери и небюлайзери за всеки дом и всеки вкус - подарък, който се ползва всеки ден.',
  },
  reviews: {
    eyebrow: 'От нашите клиенти',
    heading: 'Думите на хората, които вече ни избраха',
    verified: 'Ревю от mohana.bg',
  },
  catalog: {
    eyebrow: 'Цялата колекция',
    heading: 'Всички масла и композиции',
    singles: 'Единични масла',
    blends: 'Арома композиции',
    more: 'Покажи още',
  },
  faq: {
    eyebrow: 'Въпроси',
    heading: 'Преди да поръчаш',
    items: [
      {
        question: 'Как получавам отстъпката?',
        answer:
          'Отстъпките се прилагат автоматично в количката - не ти трябва код. Важат по време на празничните предложения или до изчерпване на количествата.',
      },
      {
        question: 'Колко струва доставката?',
        answer:
          'Безплатна е за поръчки над €69. До автомат на BoxNow струва 2 € за поръчка до 1 кг и 2,60 € за поръчка до 2 кг.',
      },
      {
        question: 'Каква е разликата между етерично масло и арома композиция?',
        answer:
          'Етеричното масло е от едно растение. Арома композицията е готов бленд от няколко масла, създаден за конкретна цел - сън, имунитет, фокус. Удобна е, ако не искаш сам да смесваш.',
      },
      {
        question: 'Как да използвам маслата?',
        answer:
          'Най-лесно - в арома дифузер или небюлайзер. Всяко масло има указания за употреба на страницата си; спазвай ги и пази бутилките далеч от деца.',
      },
      {
        question: 'Как мога да платя?',
        answer: 'С карта Visa или Mastercard, чрез myPOS и Paysera, с банков превод или с наложен платеж при доставка.',
      },
    ],
  },
  product: {
    loading: 'Зареждаме продукта',
    rating: 'от 5, {count} ревюта',
    inPack: 'Какво има в пакета',
    description: 'Описание',
    reviews: 'Какво казват клиентите',
    add: 'Добави в количката',
    adding: 'Добавяме',
    added: 'Добавено в количката',
    toCart: 'Към количката',
    keepShopping: 'Продължи с пазаруването',
    failed: 'Не успяхме да добавим продукта. Опитай отново.',
    view: 'Виж продукта',
    cart: 'Количка',
    proofs: ['Безплатна доставка над €69', 'BoxNow от 2 €', '100% чисти и неразредени'],
  },
  final: {
    heading: 'Празниците у дома започват с аромат.',
    lead: 'Подаръчни сетове, дифузери и над 10 цитрусови масла - с отстъпки до 30%. Чисти, неразредени, истински.',
    cta: 'Избери подарък',
  },
} as const;

/**
 * A product's title as the page sets it: Mohana writes "Етерично масло Лимон, Lemon, 10ml" - the kind, the name, its
 * other name and the bottle's size. Unrecognised titles stay whole.
 */
export function splitTitle(rawTitle: string, handle = '') {
  const title = rawTitle.replace(/(Небюлайзер)\s+Небюлайзер/gi, '$1').replace(/маслa/g, 'масла');
  const kind = KINDS.find((prefix) => title.toLowerCase().startsWith(prefix.toLowerCase()));
  const rest = (kind ? title.slice(kind.length) : title).replace(/\s+/g, ' ').trim();
  const parts = rest
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (!kind || parts.length < 2) return {kind: kind ?? null, name: rest, detail: null};
  let [name, ...others] = parts;
  if (handle === 'promo-paket-difuzer-s-distancionno-cvyat-darvesen-500ml-i-masla') name += ' с Motivation, Love и Спокоен ум';
  else if (handle.endsWith('koledna-radost-topla-koleda-i-uelnes')) name += ' с Коледна радост, Топла Коледа и Уелнес';
  else if (/^Дифузер Арома мъгла$/i.test(name) && others[0]) {
    const color = others.find(part => /цвят/.test(part));
    if (color) name += ' · ' + color;
  }
  return {kind, name, detail: others.join(' · ').replace(/(\d)\s*(ml|мл)\.?/gi, '$1 мл')};
}

const KINDS = ['Етерично масло', 'Арома композиция', 'Промо пакет', 'Арома дифузер', 'Арома небюлайзер'];

/** A five-star review with a reservation in it ("my only remark…") belongs on the product's page, not on the wall. */
export const RESERVATION = /забележк|не ми харесва|единственото|минус|непременно/i;

/** The API gives a review's words as the customer's form stored them, with HTML's entities ("&quot;"): as plain text. */
const ENTITIES: Record<string, string> = {
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
};
export const plain = (text: string) => text.replace(/&(?:quot|#39|apos|amp|lt|gt);/g, (entity) => ENTITIES[entity]);
