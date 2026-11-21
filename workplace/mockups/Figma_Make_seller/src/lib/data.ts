export type Condition = 'Like new' | 'Good' | 'Fair'
export const CATEGORIES = ['Electronics', 'Fashion', 'Home & Living', 'Books', 'Sports', 'Baby & Kids']
export const CONDITIONS: Condition[] = ['Like new', 'Good', 'Fair']

export interface Seller { id: string; name: string; city: string; rating: number; reviews: number; sales: number; response: number; joined: string }
export interface Product { id: string; title: string; price: number; category: string; condition: Condition; sellerId: string; stock: number; minOfferPct: number; desc: string; hue: number }
export interface Address { id: string; label: string; name: string; phone: string; line1: string; city: string; state: string; postcode: string; isDefault: boolean }
export interface User { name: string; email: string; phone: string }
export interface CartLine { id: string; productId: string; qty: number; price: number; offerId?: string; status: 'ACTIVE' | 'SAVED_FOR_LATER' }
export type OfferStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN' | 'EXPIRED'
export interface Offer { id: string; productId: string; proposed: number; accepted?: number; status: OfferStatus; createdAt: number; expiresAt: number; message?: string }
export type Tracking = 'PENDING' | 'SHIPPED' | 'IN_TRANSIT' | 'DELIVERED'
export type OrderStatus = 'AWAITING_PAYMENT' | 'PAID' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED'
export interface OrderLine { cartLineId?: string; productId: string; qty: number; price: number }
export interface Order { id: string; sellerId: string; lines: OrderLine[]; shipping: number; status: OrderStatus; tracking: Tracking; createdAt: number; payBy: number; address: string; shippedAt?: number; paymentFailure?: string }
export interface Review { id: string; orderId: string; productId: string; rating: number; comment: string }
export type CaseStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'WITHDRAWN'
export interface Case { id: string; sellerId: string; orderId: string; productId: string; reason: string; detail: string; status: CaseStatus; createdAt: number }
export interface Notice { id: string; title: string; body: string; at: number; read: boolean }

export const SELLERS: Seller[] = [
  { id: 's1', name: 'Kedai Pak Lah Preloved', city: 'Petaling Jaya, Selangor', rating: 4.8, reviews: 214, sales: 560, response: 97, joined: 'Mar 2021' },
  { id: 's2', name: "Siti's Closet", city: 'Johor Bahru, Johor', rating: 4.6, reviews: 98, sales: 241, response: 92, joined: 'Aug 2022' },
  { id: 's3', name: 'Penang Tech Revival', city: 'George Town, Penang', rating: 4.9, reviews: 331, sales: 702, response: 99, joined: 'Jan 2020' },
  { id: 's4', name: 'Wira Sports Hub', city: 'Cheras, Kuala Lumpur', rating: 4.4, reviews: 57, sales: 133, response: 85, joined: 'Nov 2023' },
]

export const PRODUCTS: Product[] = [
  { id: 'p1', title: 'iPhone 12 128GB, Blue', price: 1350, category: 'Electronics', condition: 'Good', sellerId: 's3', stock: 1, minOfferPct: 80, desc: 'Battery health 87%. Minor scratches on the frame, screen is clean. Comes with original box and a new cable. Unlocked for all Malaysian telcos.', hue: 210 },
  { id: 'p2', title: 'Lenovo ThinkPad T480, 16GB / 512GB', price: 1100, category: 'Electronics', condition: 'Good', sellerId: 's3', stock: 2, minOfferPct: 85, desc: 'Core i5 8th gen, 16GB RAM, 512GB SSD. Fresh Windows 11 install, keyboard in great shape. Includes original charger.', hue: 220 },
  { id: 'p3', title: 'Baju Kurung Songket Set, Size M', price: 180, category: 'Fashion', condition: 'Like new', sellerId: 's2', stock: 1, minOfferPct: 75, desc: 'Worn once for a Hari Raya family photo. Dusty rose with gold songket trim. Dry-cleaned and ready to wear.', hue: 340 },
  { id: 'p4', title: 'Batik Cotton Shirt, Men L', price: 65, category: 'Fashion', condition: 'Good', sellerId: 's2', stock: 3, minOfferPct: 70, desc: 'Handmade Terengganu batik, breathable cotton. Smoke-free home.', hue: 25 },
  { id: 'p5', title: 'Poäng Armchair, Birch / Grey', price: 220, category: 'Home & Living', condition: 'Good', sellerId: 's1', stock: 1, minOfferPct: 75, desc: 'Sturdy and comfortable. Cushion cover freshly washed. Self-collect or courier within Klang Valley.', hue: 35 },
  { id: 'p6', title: 'Philips Air Fryer 4.1L', price: 140, category: 'Home & Living', condition: 'Like new', sellerId: 's1', stock: 4, minOfferPct: 80, desc: 'Used about ten times. Basket is non-stick and intact. Original manual included.', hue: 160 },
  { id: 'p7', title: 'Yonex Astrox 88D Badminton Racket', price: 260, category: 'Sports', condition: 'Good', sellerId: 's4', stock: 2, minOfferPct: 80, desc: '4U G5, strung with BG80 at 26 lbs. Light wear on paint, no cracks.', hue: 130 },
  { id: 'p8', title: 'Giant ATX Mountain Bike, 27.5"', price: 480, category: 'Sports', condition: 'Fair', sellerId: 's4', stock: 1, minOfferPct: 70, desc: 'Reliable commuter and trail bike. New tyres and brake pads. Some paint chips on the frame.', hue: 95 },
  { id: 'p9', title: 'Harry Potter Complete Box Set (Bloomsbury)', price: 150, category: 'Books', condition: 'Like new', sellerId: 's1', stock: 1, minOfferPct: 75, desc: 'All seven paperbacks in the original slipcase. Spines uncreased.', hue: 275 },
  { id: 'p10', title: 'Fisher-Price Baby Bouncer', price: 95, category: 'Baby & Kids', condition: 'Good', sellerId: 's2', stock: 0, minOfferPct: 75, desc: 'Gentle vibration and toy bar. Fabric removable and washable.', hue: 50 },
  { id: 'p11', title: 'Sony WH-1000XM4 Headphones', price: 520, category: 'Electronics', condition: 'Like new', sellerId: 's3', stock: 1, minOfferPct: 85, desc: 'Noise cancelling works perfectly. Includes carry case and cables. Ear pads in excellent condition.', hue: 245 },
  { id: 'p12', title: 'Dyson V8 Cordless Vacuum', price: 650, category: 'Home & Living', condition: 'Good', sellerId: 's1', stock: 2, minOfferPct: 80, desc: 'Strong suction, 35 min runtime. All attachments included, wall dock mount included.', hue: 190 },
]

export const SELLER_REVIEWS = [
  { who: 'Nurul A.', rating: 5, text: 'Item exactly as described, packed very well and arrived in two days.' },
  { who: 'Kevin T.', rating: 5, text: 'Fast replies and fair price. Would buy again.' },
  { who: 'Farid M.', rating: 4, text: 'Good condition. Delivery was a day slower than expected.' },
]

export const sellerOf = (id: string) => SELLERS.find((s) => s.id === id)!
export const fmtAddr = (a: Address) => `${a.line1}, ${a.postcode} ${a.city}, ${a.state}`

const H = 3600_000
export function seed() {
  const n = Date.now()
  const addresses: Address[] = [
    { id: 'a1', label: 'Home', name: 'Aisyah binti Rahman', phone: '+60 12-345 6789', line1: 'No. 12, Jalan SS 2/24, SS 2', city: 'Petaling Jaya', state: 'Selangor', postcode: '47300', isDefault: true },
    { id: 'a2', label: 'Office', name: 'Aisyah binti Rahman', phone: '+60 12-345 6789', line1: 'Level 18, Menara Hap Seng, Jalan P. Ramlee', city: 'Kuala Lumpur', state: 'Wilayah Persekutuan', postcode: '50250', isDefault: false },
  ]
  const cart: CartLine[] = [
    { id: 'c1', productId: 'p5', qty: 1, price: 220, status: 'ACTIVE' },
    { id: 'c2', productId: 'p6', qty: 1, price: 140, status: 'ACTIVE' },
    { id: 'c3', productId: 'p2', qty: 1, price: 1000, offerId: 'of1', status: 'ACTIVE' },
    { id: 'c4', productId: 'p10', qty: 1, price: 95, status: 'ACTIVE' },
    { id: 'c5', productId: 'p8', qty: 1, price: 480, status: 'SAVED_FOR_LATER' },
  ]
  const offers: Offer[] = [
    { id: 'of1', productId: 'p2', proposed: 950, accepted: 1000, status: 'ACCEPTED', createdAt: n - 4 * H, expiresAt: n + 20 * H, message: 'Can do RM950 if collected this week?' },
    { id: 'of2', productId: 'p1', proposed: 1100, status: 'PENDING', createdAt: n - 1 * H, expiresAt: n + 23 * H },
    { id: 'of3', productId: 'p8', proposed: 350, status: 'PENDING', createdAt: n - 30 * H, expiresAt: n - 6 * H },
    { id: 'of4', productId: 'p12', proposed: 540, status: 'WITHDRAWN', createdAt: n - 50 * H, expiresAt: n - 2 * H },
  ]
  const orders: Order[] = [
    { id: 'SL-250612-0047', sellerId: 's3', lines: [{ productId: 'p11', qty: 1, price: 520 }], shipping: 8, status: 'AWAITING_PAYMENT', tracking: 'PENDING', createdAt: n - 2 * H, payBy: n + 3 * H, address: fmtAddr(addresses[0]), paymentFailure: 'Your bank did not approve the payment. Please try again or choose another method.' },
    { id: 'SL-250611-0031', sellerId: 's2', lines: [{ productId: 'p4', qty: 2, price: 65 }], shipping: 8, status: 'PAID', tracking: 'IN_TRANSIT', createdAt: n - 30 * H, payBy: n - 6 * H, address: fmtAddr(addresses[0]), shippedAt: n - 5 * H },
    { id: 'SL-250605-0012', sellerId: 's1', lines: [{ productId: 'p9', qty: 1, price: 150 }], shipping: 8, status: 'COMPLETED', tracking: 'DELIVERED', createdAt: n - 170 * H, payBy: n - 140 * H, address: fmtAddr(addresses[1]), shippedAt: n - 150 * H },
    { id: 'SL-250612-0052', sellerId: 's4', lines: [{ productId: 'p7', qty: 1, price: 260 }], shipping: 8, status: 'PAID', tracking: 'PENDING', createdAt: n - 3 * H, payBy: n + 20 * H, address: fmtAddr(addresses[0]) },
    { id: 'SL-250601-0004', sellerId: 's2', lines: [{ productId: 'p3', qty: 1, price: 180 }], shipping: 8, status: 'EXPIRED', tracking: 'PENDING', createdAt: n - 240 * H, payBy: n - 216 * H, address: fmtAddr(addresses[0]) },
  ]
  const cases: Case[] = [
    { id: 'CS-1008', sellerId: 's2', orderId: 'SL-250611-0031', productId: 'p4', reason: 'Item not as described', detail: 'The batik pattern looks different from the photos.', status: 'IN_REVIEW', createdAt: n - 2 * H },
  ]
  const notices: Notice[] = [
    { id: 'n1', title: 'Pay within 3 hours', body: 'Order SL-250612-0047 from Penang Tech Revival is waiting for payment.', at: n - 20 * 60000, read: false },
    { id: 'n2', title: 'Offer accepted', body: 'Penang Tech Revival accepted your offer on the ThinkPad T480 at RM 1,000.00.', at: n - 3 * H, read: false },
    { id: 'n3', title: 'Your parcel is on the way', body: 'Order SL-250611-0031 is now in transit to Petaling Jaya.', at: n - 5 * H, read: true },
    { id: 'n4', title: 'Updated community guidelines', body: 'We have clarified rules on item descriptions and photos.', at: n - 90 * H, read: true },
  ]
  return {
    user: null as User | null,
    deactivated: false,
    profile: { name: 'Aisyah binti Rahman', email: 'aisyah.rahman@example.my', phone: '+60 12-345 6789' } as User,
    products: PRODUCTS, addresses, cart, offers, orders, cases, notices,
    selected: ['c1', 'c2', 'c3'] as string[],
    wishlist: [{ productId: 'p1', note: 'Wait for price drop below RM1,200' }, { productId: 'p11', note: '' }, { productId: 'p7', note: 'Compare with Astrox 99' }],
    reviews: [] as Review[],
  }
}
export type S = ReturnType<typeof seed>
