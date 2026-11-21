export type Role = 'BUYER' | 'SELLER' | 'ADMIN'
export interface User { id: string; name: string; email: string; role: Role; status: 'ACTIVE' | 'SUSPENDED'; city: string; phone: string; address: string; joined: string }
export interface Category { id: string; name: string }
export interface Model { id: string; name: string; brand: string; categoryId: string }
export interface Listing { id: string; title: string; sellerId: string; modelId: string; stock: number; price: number; condition: string; status: 'ACTIVE' | 'DISABLED'; disabledReason?: string; createdAt: string }
export type OrderStatus = 'PENDING' | 'PAID' | 'COMPLETED' | 'CANCELLED'
export interface Refund { amount: number; reason: string; caseId: string; authorisedBy: string; authorisedAt: string; executedAt?: string; ref?: string }
export interface Order {
  id: string; buyerId: string; sellerId: string; status: OrderStatus; createdAt: string
  items: { listingId: string; title: string; qty: number; price: number }[]
  shipping: { name: string; phone: string; address: string }
  payment: { status: 'UNPAID' | 'PAID' | 'REFUNDED'; method: string; ref?: string; paidAt?: string; deadline?: string }
  refund?: Refund
  delivery: { shippedAt?: string; cooldownMin?: number; transitDueAt?: string; transitAt?: string; deliveredAt?: string; receivedAt?: string }
}
export type CaseType = 'USER_REPORT' | 'PRODUCT_REPORT' | 'ORDER_DISPUTE'
export interface Case { id: string; type: CaseType; reporterId: string; userId?: string; listingId?: string; orderId?: string; status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED'; summary: string; createdAt: string; resolver?: string; decision?: string; note?: string; resolvedAt?: string }
export interface Settings { paymentTimeoutMin: number; offerExpiryHours: number; cooldownMin: number; updatedBy: string; updatedAt: string }
export interface Notice { id: string; title: string; body: string; at: string; read: boolean; kind: 'case' | 'order' | 'system' | 'user' }

export const ADMIN_NAME = 'Aisyah Rahman'
const h = (hrs: number) => new Date(Date.now() - hrs * 3600e3).toISOString()
const fut = (hrs: number) => new Date(Date.now() + hrs * 3600e3).toISOString()

export const rm = (n: number) => 'RM ' + n.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const fmt = (d?: string) => (d ? new Date(d).toLocaleString('en-MY', { dateStyle: 'medium', timeStyle: 'short' }) : '—')

const u = (id: number, name: string, role: Role, city: string, status: User['status'] = 'ACTIVE', days = 200): User => ({
  id: 'U-' + id, name, role, status, city,
  email: role === 'ADMIN' ? 'admin@secondlife.my' : name.toLowerCase().replace(/[^a-z ]/g, '').replace(/ /g, '.') + '@mail.my',
  phone: '+60 1' + (2 + (id % 8)) + '-' + (3000000 + id * 71317).toString().slice(0, 3) + ' ' + (1000 + id * 37),
  address: `${10 + id}, Jalan ${['Bukit Bintang', 'Ampang', 'Setia Alam', 'Lintas', 'Burma', 'Tun Razak'][id % 6]}, ${city}`,
  joined: h(days * 24 - id * 40),
})
export const seedUsers: User[] = [
  u(1001, 'Aisyah Rahman', 'ADMIN', 'Kuala Lumpur'),
  u(1002, 'Tan Wei Ming', 'SELLER', 'Kuala Lumpur'),
  u(1003, 'Nurul Huda', 'SELLER', 'George Town, Penang'),
  u(1004, 'Lim Kah Hoe', 'SELLER', 'Johor Bahru'),
  u(1005, 'Siti Aminah', 'SELLER', 'Shah Alam'),
  u(1006, 'Rajesh Kumar', 'SELLER', 'Ipoh', 'SUSPENDED'),
  u(1007, 'Farid Hakim', 'SELLER', 'Kuching'),
  u(1008, 'Chong Mei Ling', 'BUYER', 'Petaling Jaya'),
  u(1009, 'Muhammad Hafiz', 'BUYER', 'Kota Bharu'),
  u(1010, 'Priya Nair', 'BUYER', 'Seremban'),
  u(1011, 'Ahmad Danial', 'BUYER', 'Melaka'),
  u(1012, 'Jessica Wong', 'BUYER', 'Kota Kinabalu'),
  u(1013, 'Ismail Yusof', 'BUYER', 'Kuantan'),
  u(1014, 'Nur Aisyah', 'BUYER', 'Alor Setar', 'SUSPENDED'),
  u(1015, 'Lee Jun Jie', 'BUYER', 'Subang Jaya'),
]

export const seedCategories: Category[] = ['Phones', 'Laptops', 'Cameras', 'Audio', 'Wearables', 'Gaming Consoles'].map((name, i) => ({ id: 'CAT-' + (i + 1), name }))
export const seedModels: Model[] = [
  { id: 'M-1', name: 'iPhone 13 128GB', brand: 'Apple', categoryId: 'CAT-1' },
  { id: 'M-2', name: 'Galaxy S22', brand: 'Samsung', categoryId: 'CAT-1' },
  { id: 'M-3', name: 'ThinkPad X1 Carbon Gen 9', brand: 'Lenovo', categoryId: 'CAT-2' },
  { id: 'M-4', name: 'MacBook Air M1', brand: 'Apple', categoryId: 'CAT-2' },
  { id: 'M-5', name: 'EOS M50 Mark II', brand: 'Canon', categoryId: 'CAT-3' },
  { id: 'M-6', name: 'WH-1000XM4', brand: 'Sony', categoryId: 'CAT-4' },
  { id: 'M-7', name: 'Watch Series 7', brand: 'Apple', categoryId: 'CAT-5' },
]
const L = (n: number, title: string, sellerId: string, modelId: string, stock: number, price: number, condition: string, status: Listing['status'] = 'ACTIVE', disabledReason?: string): Listing =>
  ({ id: 'L-' + (2000 + n), title, sellerId, modelId, stock, price, condition, status, disabledReason, createdAt: h(n * 30) })
export const seedListings: Listing[] = [
  L(1, 'iPhone 13 128GB Midnight, battery 91%', 'U-1002', 'M-1', 2, 1850, 'Like new'),
  L(2, 'Galaxy S22 Phantom Black with box', 'U-1003', 'M-2', 1, 1290, 'Good'),
  L(3, 'ThinkPad X1 Carbon Gen 9 i7 16GB', 'U-1004', 'M-3', 1, 3400, 'Good'),
  L(4, 'MacBook Air M1 8/256 Space Grey', 'U-1005', 'M-4', 3, 2950, 'Like new'),
  L(5, 'Canon EOS M50 II body only', 'U-1006', 'M-5', 1, 1750, 'Fair'),
  L(6, 'Sony WH-1000XM4 Silver', 'U-1002', 'M-6', 4, 580, 'Good'),
  L(7, 'Apple Watch Series 7 45mm GPS', 'U-1007', 'M-7', 2, 890, 'Good'),
  L(8, 'iPhone 13 128GB Starlight', 'U-1004', 'M-1', 0, 1790, 'Good'),
  L(9, 'Brand new sealed iPhone 13 (cheap!!)', 'U-1006', 'M-1', 5, 900, 'New', 'DISABLED', 'Suspected scam pricing; seller unverified'),
  L(10, 'MacBook Air M1 with charger', 'U-1003', 'M-4', 1, 2800, 'Fair'),
  L(11, 'Galaxy S22 256GB Green', 'U-1007', 'M-2', 2, 1390, 'Like new'),
  L(12, 'Sony WH-1000XM4 Black, boxed', 'U-1005', 'M-6', 1, 620, 'Like new'),
  L(13, 'ThinkPad X1 Carbon Gen 9 i5', 'U-1002', 'M-3', 2, 2900, 'Good'),
  L(14, 'Apple Watch S7 41mm Starlight', 'U-1003', 'M-7', 1, 820, 'Good'),
]

type Stage = 'NONE' | 'SHIPPED' | 'TRANSIT' | 'DELIVERED' | 'RECEIVED'
const O = (n: number, buyer: string, items: [string, number][], status: OrderStatus, stage: Stage, hoursAgo: number, extra: Partial<Order> = {}): Order => {
  const b = seedUsers.find(x => x.id === buyer)!
  const its = items.map(([lid, qty]) => { const l = seedListings.find(x => x.id === lid)!; return { listingId: lid, title: l.title, qty, price: l.price } })
  const sellerId = seedListings.find(x => x.id === items[0][0])!.sellerId
  const t = hoursAgo
  const d: Order['delivery'] = {}
  if (stage !== 'NONE') { d.shippedAt = h(t - 6); d.cooldownMin = 240; d.transitDueAt = h(t - 10) }
  if (stage === 'SHIPPED') { d.transitDueAt = fut(3) }
  if (stage === 'TRANSIT' || stage === 'DELIVERED' || stage === 'RECEIVED') d.transitAt = h(t - 11)
  if (stage === 'DELIVERED' || stage === 'RECEIVED') d.deliveredAt = h(t - 40)
  if (stage === 'RECEIVED') d.receivedAt = h(t - 44)
  const paid = status === 'PAID' || status === 'COMPLETED'
  return {
    id: 'O-' + (5000 + n), buyerId: buyer, sellerId, status, createdAt: h(t), items: its,
    shipping: { name: b.name, phone: b.phone, address: b.address },
    payment: paid ? { status: 'PAID', method: ['FPX Online Banking', 'DuitNow QR', 'Credit card'][n % 3], ref: 'SIM-PAY-' + (88000 + n), paidAt: h(t - 1) }
      : { status: 'UNPAID', method: 'FPX Online Banking', deadline: status === 'PENDING' ? fut(0.4 + n % 3) : h(t - 3) },
    delivery: d, ...extra,
  }
}
export const seedOrders: Order[] = [
  O(1, 'U-1008', [['L-2001', 1]], 'COMPLETED', 'RECEIVED', 400),
  O(2, 'U-1009', [['L-2002', 1]], 'PAID', 'SHIPPED', 60),
  O(3, 'U-1010', [['L-2003', 1]], 'PAID', 'TRANSIT', 100),
  O(4, 'U-1011', [['L-2004', 1], ['L-2012', 1]], 'PAID', 'DELIVERED', 180),
  O(5, 'U-1012', [['L-2006', 2]], 'PENDING', 'NONE', 1),
  O(6, 'U-1013', [['L-2007', 1]], 'CANCELLED', 'NONE', 70),
  O(7, 'U-1015', [['L-2013', 1]], 'COMPLETED', 'RECEIVED', 500),
  O(8, 'U-1008', [['L-2011', 1]], 'PAID', 'NONE', 8),
  O(9, 'U-1010', [['L-2010', 1]], 'COMPLETED', 'RECEIVED', 600, {
    payment: { status: 'REFUNDED', method: 'DuitNow QR', ref: 'SIM-PAY-88009', paidAt: h(599) },
    refund: { amount: 1400, reason: 'Item not as described (screen defects)', caseId: 'C-3003', authorisedBy: ADMIN_NAME, authorisedAt: h(300), executedAt: h(299), ref: 'SIM-RFD-7001' },
  }),
  O(10, 'U-1009', [['L-2014', 1]], 'PAID', 'TRANSIT', 120, {
    refund: { amount: 820, reason: 'Parcel arrived water-damaged', caseId: 'C-3004', authorisedBy: ADMIN_NAME, authorisedAt: h(5) },
  }),
  O(11, 'U-1011', [['L-2008', 1]], 'CANCELLED', 'NONE', 200),
  O(12, 'U-1013', [['L-2001', 1], ['L-2006', 1]], 'PENDING', 'NONE', 2),
  O(13, 'U-1012', [['L-2012', 1]], 'COMPLETED', 'RECEIVED', 700),
  O(14, 'U-1015', [['L-2005', 1]], 'PAID', 'SHIPPED', 30),
]

export const seedCases: Case[] = [
  { id: 'C-3001', type: 'ORDER_DISPUTE', reporterId: 'U-1011', orderId: 'O-5004', userId: 'U-1005', status: 'OPEN', summary: 'MacBook marked as delivered but I only received the headphones.', createdAt: h(6) },
  { id: 'C-3002', type: 'ORDER_DISPUTE', reporterId: 'U-1015', orderId: 'O-5007', userId: 'U-1002', status: 'IN_REVIEW', summary: 'ThinkPad keyboard has dead keys not shown in photos.', createdAt: h(40) },
  { id: 'C-3003', type: 'ORDER_DISPUTE', reporterId: 'U-1010', orderId: 'O-5009', userId: 'U-1003', status: 'RESOLVED', summary: 'Screen defects not disclosed.', createdAt: h(320), resolver: ADMIN_NAME, decision: 'Refund authorised', note: 'Seller photos confirmed defect; RM 1,400.00 refund authorised.', resolvedAt: h(300) },
  { id: 'C-3004', type: 'ORDER_DISPUTE', reporterId: 'U-1009', orderId: 'O-5010', userId: 'U-1003', status: 'IN_REVIEW', summary: 'Parcel arrived water-damaged, watch does not power on.', createdAt: h(20) },
  { id: 'C-3005', type: 'ORDER_DISPUTE', reporterId: 'U-1013', orderId: 'O-5006', userId: 'U-1007', status: 'OPEN', summary: 'Order cancelled but I want compensation for lost deal.', createdAt: h(50) },
  { id: 'C-3006', type: 'PRODUCT_REPORT', reporterId: 'U-1008', listingId: 'L-2005', userId: 'U-1006', status: 'OPEN', summary: 'Camera photos look copied from another website.', createdAt: h(12) },
  { id: 'C-3007', type: 'PRODUCT_REPORT', reporterId: 'U-1012', listingId: 'L-2009', userId: 'U-1006', status: 'RESOLVED', summary: 'Price is far too low to be genuine.', createdAt: h(150), resolver: ADMIN_NAME, decision: 'Listing disabled', note: 'Violates pricing policy; listing disabled.', resolvedAt: h(140) },
  { id: 'C-3008', type: 'USER_REPORT', reporterId: 'U-1010', userId: 'U-1006', status: 'OPEN', summary: 'Seller asked me to pay via WhatsApp bank transfer.', createdAt: h(9) },
  { id: 'C-3009', type: 'USER_REPORT', reporterId: 'U-1015', userId: 'U-1004', status: 'RESOLVED', summary: 'Rude messages in chat.', createdAt: h(260), resolver: ADMIN_NAME, decision: 'Dismissed', note: 'Chat logs reviewed; no policy breach.', resolvedAt: h(250) },
  { id: 'C-3010', type: 'USER_REPORT', reporterId: 'U-1003', userId: 'U-1014', status: 'OPEN', summary: 'Buyer repeatedly places orders then lets payment expire.', createdAt: h(30) },
]
export const seedSettings: Settings = { paymentTimeoutMin: 30, offerExpiryHours: 48, cooldownMin: 240, updatedBy: 'Wong Siew Lan', updatedAt: h(24 * 9) }
export const seedNotices: Notice[] = [
  { id: 'N1', kind: 'case', title: 'New order dispute C-3001', body: 'Ahmad Danial opened a dispute on order O-5004.', at: h(6), read: false },
  { id: 'N2', kind: 'case', title: 'New product report C-3006', body: 'Listing L-2005 was reported for copied photos.', at: h(12), read: false },
  { id: 'N3', kind: 'order', title: 'Refund awaiting processing', body: 'Refund of RM 820.00 for O-5010 is authorised and awaiting payment processing.', at: h(5), read: false },
  { id: 'N4', kind: 'user', title: 'New user report C-3008', body: 'Rajesh Kumar was reported for off-platform payment requests.', at: h(9), read: false },
  { id: 'N5', kind: 'system', title: 'Settings updated', body: 'Wong Siew Lan changed the shipment-to-transit cooldown to 240 minutes.', at: h(24 * 9), read: true },
  { id: 'N6', kind: 'order', title: 'Payment timeout on O-5011', body: 'Order cancelled automatically after payment deadline passed.', at: h(200), read: true },
  { id: 'N7', kind: 'case', title: 'Case C-3009 resolved', body: 'Resolved as dismissed.', at: h(250), read: true },
  { id: 'N8', kind: 'user', title: 'Suspicious sign-ups', body: 'Three accounts from the same device were flagged by the sample risk rules.', at: h(300), read: true },
]
