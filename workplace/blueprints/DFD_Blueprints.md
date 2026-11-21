# Part A: Context Diagram Blueprint

## A.1 Diagram boundary

- **Level:** Context Diagram — Level 0.
- **Single process:** `0 SecondLife Android WebView Container System`.
- **External entities:** Buyer, Seller, Admin.
- **Internal components:** Responsive frontend, Kotlin Android WebView container, FastAPI backend, database, scheduled processing, TrackingService.
- **Data stores:** None displayed.
- **Payment/refund:** Simulated.
- **Delivery:** Internal milestone workflow; no external courier actor.
- **Flow convention:** Compound labels group related data payloads; all requests include the authenticated identity where applicable.

## A.2 Buyer flows

| Source | Destination | Flow name / contents |
|---|---|---|
| Buyer | 0 | Account requests — registration, login, profile queries/changes, deactivation |
| 0 | Buyer | Account results — authentication, role routing, profile, validation/deactivation outcomes |
| Buyer | 0 | Address requests — view, add, edit, remove, default selection |
| 0 | Buyer | Address records and outcomes |
| Buyer | 0 | Discovery criteria — keywords, categories, models, filters, listing selection |
| 0 | Buyer | Model and listing results — prices, condition, availability, seller reputation |
| Buyer | 0 | Wishlist requests — add, view, annotate, remove |
| 0 | Buyer | Wishlist records and outcomes |
| Buyer | 0 | Cart requests — add, view, quantity changes, ACTIVE/SAVED_FOR_LATER selection, removal |
| 0 | Buyer | Cart contents and outcomes |
| Buyer | 0 | Offer requests — submission, query, withdrawal |
| 0 | Buyer | Offer records and outcomes |
| Buyer | 0 | Checkout selection — active-line revisions, accepted-offer references, address reference |
| 0 | Buyer | Checkout results — seller orders, immutable totals, deadlines, validation errors |
| Buyer | 0 | Order queries |
| 0 | Buyer | Order and payment records |
| Buyer | 0 | Simulated payment details |
| 0 | Buyer | Payment outcomes |
| Buyer | 0 | Unpaid cancellation request |
| 0 | Buyer | Cancellation outcome |
| Buyer | 0 | Tracking query |
| 0 | Buyer | Delivery history and action eligibility |
| Buyer | 0 | Delivery confirmation |
| 0 | Buyer | Delivery confirmation outcome |
| Buyer | 0 | Receipt acknowledgement |
| 0 | Buyer | Receipt and completion outcome |
| Buyer | 0 | Review requests — submit, view, edit, remove |
| 0 | Buyer | Review records and outcomes |
| Buyer | 0 | Case requests — report/dispute submission, query, eligible withdrawal |
| 0 | Buyer | Case records and outcomes |
| Buyer | 0 | Notification query and read acknowledgement |
| 0 | Buyer | Notifications — offer, payment, cancellation, refund, delivery, completion, case outcomes |

## A.3 Seller flows

| Source | Destination | Flow name / contents |
|---|---|---|
| Seller | 0 | Account requests |
| 0 | Seller | Account results |
| Seller | 0 | Address requests |
| 0 | Seller | Address records and outcomes |
| Seller | 0 | Listing and inventory changes — create, edit, remove/disable, pricing, stock |
| 0 | Seller | Listing mutation outcomes |
| Seller | 0 | Listing query |
| 0 | Seller | Listing and inventory records |
| Seller | 0 | Offer query and decision — accept/reject |
| 0 | Seller | Offer records and decision outcomes |
| Seller | 0 | Order queries |
| 0 | Seller | Order and payment records |
| Seller | 0 | Unpaid cancellation request |
| 0 | Seller | Cancellation outcome |
| Seller | 0 | Shipment registration details |
| 0 | Seller | Shipment registration outcome |
| Seller | 0 | Shipment confirmation |
| 0 | Seller | Shipment confirmation outcome |
| Seller | 0 | Tracking query |
| 0 | Seller | Delivery history and action eligibility |
| Seller | 0 | Pre-shipment cancellation request |
| 0 | Seller | Delivery cancellation outcome |
| Seller | 0 | Review requests |
| 0 | Seller | Review records and outcomes |
| Seller | 0 | Case requests |
| 0 | Seller | Case records and outcomes |
| Seller | 0 | Notification query and read acknowledgement |
| 0 | Seller | Notifications |

## A.4 Admin flows

| Source | Destination | Flow name / contents |
|---|---|---|
| Admin | 0 | Login credentials |
| 0 | Admin | Authentication and role routing |
| Admin | 0 | Oversight query — users, listings, transactions, cases, statistics |
| 0 | Admin | Oversight records and statistics |
| Admin | 0 | Category and moderation changes — category maintenance, account suspension/restoration, listing removal |
| 0 | Admin | Administration outcomes |
| Admin | 0 | Case decisions and refund authorisations |
| 0 | Admin | Case and refund outcomes |
| Admin | 0 | Settings query and changes |
| 0 | Admin | Settings records and outcomes |
| Admin | 0 | Notification query and read acknowledgement |
| 0 | Admin | Notifications |

# Part B: DFD Diagram 0 Blueprint

## B.1 Processes

| Module | Process |
|---|---|
| M1 | 1.0 Manage User and Account |
| M2 | 2.0 Manage Product Listing and Inventory |
| M3 | 3.0 Discover Products and Manage Wishlist |
| M4 | 4.0 Manage Cart and Offer |
| M5 | 5.0 Manage Order and Payment |
| M6 | 6.0 Manage Review and Dispute |
| M7 | 7.0 Administer Platform |
| M8 | 8.0 Manage Delivery and Transaction |

## B.2 Data Stores

| Store | Logical name | Database tables |
|---|---|---|
| D1 | Accounts and Addresses | Users, Addresses |
| D2 | Catalog | Categories, ProductModels, Products |
| D3 | Wishlist | Wishlist |
| D4 | Cart and Offers | Cart, CartItems, Offers |
| D5 | Orders and Payments | Orders, OrderItems, OfferRedemptions, Payments |
| D6 | Reviews and Cases | Reviews, ReportsDisputes |
| D7 | Deliveries and Tracking | Deliveries, TrackingEvents |
| D8 | Notifications | Notifications |
| D9 | PlatformSettings | PlatformSettings |

## B.3 External Entity ↔ Process

**展开规则：**`Buyer / Seller` 表示分别绘制两条同名数据流。

| Source | Destination | Data flow |
|---|---|---|
| Buyer / Seller | 1.0 | Account requests |
| 1.0 | Buyer / Seller | Account results |
| Buyer / Seller | 1.0 | Address requests |
| 1.0 | Buyer / Seller | Address records and outcomes |
| Admin | 1.0 | Login credentials |
| 1.0 | Admin | Authentication and role routing |
| Buyer / Seller / Admin | 1.0 | Notification query and read acknowledgement |
| 1.0 | Buyer / Seller / Admin | Notifications |
| Seller | 2.0 | Listing and inventory changes |
| 2.0 | Seller | Listing mutation outcomes |
| Seller | 2.0 | Listing query |
| 2.0 | Seller | Listing and inventory records |
| Buyer | 3.0 | Discovery criteria |
| 3.0 | Buyer | Model and listing results |
| Buyer | 3.0 | Wishlist requests |
| 3.0 | Buyer | Wishlist records and outcomes |
| Buyer | 4.0 | Cart requests |
| 4.0 | Buyer | Cart contents and outcomes |
| Buyer | 4.0 | Offer requests |
| 4.0 | Buyer | Offer records and outcomes |
| Seller | 4.0 | Offer query and decision |
| 4.0 | Seller | Offer records and decision outcomes |
| Buyer | 5.0 | Checkout selection |
| 5.0 | Buyer | Checkout results |
| Buyer / Seller | 5.0 | Order queries |
| 5.0 | Buyer / Seller | Order and payment records |
| Buyer | 5.0 | Simulated payment details |
| 5.0 | Buyer | Payment outcomes |
| Buyer / Seller | 5.0 | Unpaid cancellation request |
| 5.0 | Buyer / Seller | Cancellation outcome |
| Buyer / Seller | 6.0 | Review requests |
| 6.0 | Buyer / Seller | Review records and outcomes |
| Buyer / Seller | 6.0 | Case requests |
| 6.0 | Buyer / Seller | Case records and outcomes |
| Admin | 7.0 | Oversight query |
| 7.0 | Admin | Oversight records and statistics |
| Admin | 7.0 | Category and moderation changes |
| 7.0 | Admin | Administration outcomes |
| Admin | 7.0 | Case decisions and refund authorisations |
| 7.0 | Admin | Case and refund outcomes |
| Admin | 7.0 | Settings query and changes |
| 7.0 | Admin | Settings records and outcomes |
| Seller | 8.0 | Shipment registration details |
| 8.0 | Seller | Shipment registration outcome |
| Seller | 8.0 | Shipment confirmation |
| 8.0 | Seller | Shipment confirmation outcome |
| Buyer / Seller | 8.0 | Tracking query |
| 8.0 | Buyer / Seller | Delivery history and action eligibility |
| Buyer | 8.0 | Delivery confirmation |
| 8.0 | Buyer | Delivery confirmation outcome |
| Buyer | 8.0 | Receipt acknowledgement |
| 8.0 | Buyer | Receipt and completion outcome |
| Seller | 8.0 | Pre-shipment cancellation request |
| 8.0 | Seller | Delivery cancellation outcome |

**Checkout selection：**由 Buyer 直接提交给 5.0，包含地址选择及待结账项目引用；5.0 从 D4 读取并重新验证实际 cart lines、`line_revision` 和 offer records。无需新增“结账队列”表。

## B.4 Process ↔ Data Store

### M1：Manage User and Account

| Source | Destination | Data flow |
|---|---|---|
| D1 | 1.0 | Accounts and addresses |
| 1.0 | D1 | Account and address updates |
| D5 | 1.0 | Active order records |
| D8 | 1.0 | Recipient notifications |
| 1.0 | D8 | Notification read timestamps |

### M2：Manage Product Listing and Inventory

| Source | Destination | Data flow |
|---|---|---|
| D1 | 2.0 | Seller account and reputation |
| D2 | 2.0 | Models listings and current inventory |
| 2.0 | D2 | Listing inventory and derived status updates |

### M3：Discover Products and Manage Wishlist

| Source | Destination | Data flow |
|---|---|---|
| D1 | 3.0 | Seller reputation |
| D2 | 3.0 | Categories models and listings |
| D3 | 3.0 | Wishlist entries |
| 3.0 | D3 | Wishlist additions notes and removals |

### M4：Manage Cart and Offer

| Source | Destination | Data flow |
|---|---|---|
| D2 | 4.0 | Listing prices stock and offer floors |
| D4 | 4.0 | Cart lines revisions and offers |
| 4.0 | D4 | Cart revisions and offer updates |
| D9 | 4.0 | Offer expiration settings |
| 4.0 | D8 | Offer notifications |

### M5：Manage Order and Payment

| Source | Destination | Data flow |
|---|---|---|
| D1 | 5.0 | Account and address ownership |
| D2 | 5.0 | Listing prices eligibility and inventory |
| 5.0 | D2 | Reservation stock and derived status updates |
| D4 | 5.0 | Active cart lines revisions and offer references |
| 5.0 | D4 | Settled cart line removals |
| D5 | 5.0 | Orders payments and redemptions |
| 5.0 | D5 | Order snapshot payment refund and completion updates |
| D6 | 5.0 | Approved refund case resolutions |
| D7 | 5.0 | Delivery state and receipt confirmation |
| D9 | 5.0 | Payment timeout settings |
| 5.0 | D8 | Order payment refund and completion notifications |

### M6：Manage Review and Dispute

| Source | Destination | Data flow |
|---|---|---|
| D1 | 6.0 | Case subject accounts |
| D2 | 6.0 | Case subject listings |
| D5 | 6.0 | Order participants completion and refund records |
| D6 | 6.0 | Reviews cases and administrative resolutions |
| 6.0 | D6 | Review updates case submissions and withdrawals |
| 6.0 | D1 | Recalculated reputation |
| 6.0 | D8 | Case submission notifications |

### M7：Administer Platform

| Source | Destination | Data flow |
|---|---|---|
| D1 | 7.0 | User oversight records |
| 7.0 | D1 | Account status updates |
| D2 | 7.0 | Catalog oversight records |
| 7.0 | D2 | Category and moderation updates |
| D5 | 7.0 | Transaction and refund execution records |
| D6 | 7.0 | Case evidence and resolution records |
| 7.0 | D6 | Case decisions and refund authorisations |
| D7 | 7.0 | Delivery oversight records |
| D9 | 7.0 | Platform settings |
| 7.0 | D9 | Validated settings updates |
| 7.0 | D8 | Moderation and case resolution notifications |

### M8：Manage Delivery and Transaction

| Source | Destination | Data flow |
|---|---|---|
| D5 | 8.0 | Paid orders shipping snapshots and completion state |
| D7 | 8.0 | Delivery records deadlines and tracking history |
| 8.0 | D7 | Delivery records tracking events and receipt timestamps |
| D9 | 8.0 | Delivery cooldown settings |
| 8.0 | D8 | Delivery notifications |

## B.5 跨模块交互替代表

**下列每一行均由两条独立的 Process ↔ Data Store 数据流组成，不绘制模块直连。**

| 原跨模块交互 | 写入端 | 中介 | 读取端 | 数据及处理 |
|---|---|---|---|---|
| M4 → M5：Checkout | 4.0 | D4 | 5.0 | ACTIVE cart lines、revisions、offer records；M5 重新验证并创建订单 |
| M5 → M4：Paid cart cleanup | 5.0 | D4 | 4.0 | M5 删除成功支付且 revision 匹配的源 cart lines；M4 读取剩余购物车 |
| M5 → M2：Inventory change | 5.0 | D2 | 2.0 | 原子更新 reserved/on-hand quantities 和派生状态 |
| M2 → M5：Current inventory | 2.0 | D2 | 5.0 | 最新 listing eligibility、价格和库存；M5 在事务内读取验证 |
| M5 → M8：Paid order | 5.0 | D5 | 8.0 | PAID order、参与者和 immutable shipping snapshot |
| M8 → M5：Receipt confirmation | 8.0 | D7 | 5.0 | DELIVERED 状态及 `receipt_confirmed_at` |
| M5 → M8：Completion outcome | 5.0 | D5 | 8.0 | `Orders.order_status = COMPLETED` |
| M7 → M6：Case resolution | 7.0 | D6 | 6.0 | 管理员决定、case status、resolver 和 resolution note |
| M6 → M7：Case information | 6.0 | D6 | 7.0 | 用户提交的案件、描述及符合条件的撤回状态 |
| M7 → M5：Refund authorisation | 7.0 | D6 | 5.0 | 可验证的退款批准记录 |
| M5 → M7：Refund outcome | 5.0 | D5 | 7.0 | Payments 中的退款状态、金额、原因及时间 |

## B.6 规则与建模约束

| 项目 | 修正规则 |
|---|---|
| DFD 0 连线 | 仅允许 External Entity ↔ Process、Process ↔ Data Store |
| 核心业务流 | `4.0 → D4 → 5.0 → D5 → 8.0 → D7 → 5.0` |
| 订单完成结果 | `5.0 → D5 → 8.0` |
| M5 库存操作 | 直接读写 D2；与 D5 订单/支付变更保持同一 ACID transaction |
| M2 库存同步 | 从 D2 读取当前数量；自身修改 listing/stock 时同步派生状态 |
| Cart cleanup | 成功支付后由 M5 写 D4；结账、取消、超时不会直接清空购物车 |
| 案件处理归属 | M6 提交、查看和撤回；M7 写入行政决定；M5 执行批准退款 |
| 退款批准存储 | 使用 D6 的 `case_status`、`resolved_by`、`resolution_note`；批准内容须采用可验证的结构化约定，不以任意自由文本自动执行退款 |
| 收货字段 | `Deliveries.receipt_confirmed_at` 位于 D7；D5 不新增虚构的 `receipt_confirmed` 字段 |
| 收货一致性 | D7 收货时间与 D5 完成状态需保持一致提交；DFD 的存储中介不表示必须异步轮询 |
| TrackingService | 8.0 内部组件；不增加外部实体或第九个顶层 Process |
| 自动推进 | 仅 `SHIPPED → IN_TRANSIT` 自动执行 |
| Buyer 操作 | DELIVERED 与 RECEIPT 为两个独立确认动作 |
| 重复请求 | 不重复扣库存、释放预留、退款、写入里程碑或完成订单 |
| 旧 Part C 对齐 | 后续对应 Level 2 图须用相同数据存储边界替换跨模块直连；模块内部 Sub-process 连线可保留 |


# Part C: DFD Diagram 1 Blueprints

## C.1 M1 — Manage User and Account

**External entities:** Buyer, Seller, Admin.  
**Data stores:** D1, D5, D8.

| Sub-process | Responsibility |
|---|---|
| 1.1 Register and Authenticate | Buyer/seller registration; all-role login; account-status validation; token and role routing |
| 1.2 Manage Profile | View and edit own profile |
| 1.3 Manage Addresses | View, add, edit, remove and select default address |
| 1.4 Deactivate Account | Check active orders; preserve historical identity |
| 1.5 Manage Notification Inbox | Retrieve recipient notifications; record read timestamps |

**External boundary flows**

- Buyer/Seller → 1.1: Registration and login data.
- 1.1 → Buyer/Seller: Registration and authentication outcome.
- Admin → 1.1: Login credentials.
- 1.1 → Admin: Authentication and role routing.
- Buyer/Seller → 1.2: Profile query and changes.
- 1.2 → Buyer/Seller: Profile and update outcome.
- Buyer/Seller → 1.3: Address requests.
- 1.3 → Buyer/Seller: Address records and outcomes.
- Buyer/Seller → 1.4: Deactivation request.
- 1.4 → Buyer/Seller: Deactivation outcome.
- Buyer/Seller/Admin → 1.5: Notification query and read acknowledgement.
- 1.5 → Buyer/Seller/Admin: Notifications.

**Data-store flows**

- D1 → 1.1: Credentials roles and account status.
- 1.1 → D1: Registered account.
- D1 → 1.2: Profile records.
- 1.2 → D1: Profile updates.
- D1 → 1.3: Address records.
- 1.3 → D1: Address updates.
- D1 → 1.4: Account status.
- D5 → 1.4: Active order records.
- 1.4 → D1: Deactivated account status.
- D8 → 1.5: Recipient notifications.
- 1.5 → D8: Notification read timestamps.

**Internal flows**

- 1.1 → 1.2: Authenticated identity.
- 1.1 → 1.3: Authenticated identity.
- 1.1 → 1.4: Authenticated identity.
- 1.1 → 1.5: Authenticated recipient.

**Cross-process flows:** None; shared records and authenticated request identity support other modules.

---

## C.2 M2 — Manage Product Listing and Inventory

**External entity:** Seller.  
**Data stores:** D1, D2.  
**Neighbouring process:** 5.0.

| Sub-process | Responsibility |
|---|---|
| 2.1 Maintain Listings | Create, edit, remove/disable; validate model, pricing, ownership and stock |
| 2.2 View Listings and Inventory | Return seller listings, quantities and reputation |
| 2.3 Synchronise Inventory and Status | Apply reservations, settlement deductions and reservation releases; derive product status |

**External boundary flows**

- Seller → 2.1: Listing and inventory changes.
- 2.1 → Seller: Listing mutation outcomes.
- Seller → 2.2: Listing query.
- 2.2 → Seller: Listing and inventory records.

**Data-store flows**

- D1 → 2.1: Seller account eligibility.
- D1 → 2.2: Seller reputation.
- D2 → 2.1: Models and existing listings.
- 2.1 → D2: Listing attribute updates.
- D2 → 2.2: Listing and inventory records.
- D2 → 2.3: Locked stock and listing eligibility.
- 2.3 → D2: Inventory and derived status updates.

**Internal flows**

- 2.1 → 2.3: Validated listing and stock changes.
- 2.3 → 2.1: Synchronised listing outcome.

**Constraints**

- `available_qty = on_hand_qty - reserved_qty`.
- `on_hand_qty >= reserved_qty >= 0`.
- Retain referenced listing history.
- Product status reflects remaining availability, reservations and listing eligibility.

---

## C.3 M3 — Discover Products and Manage Wishlist

**External entity:** Buyer.  
**Data stores:** D1, D2, D3.

| Sub-process | Responsibility |
|---|---|
| 3.1 Search Models and Listings | Search, filter, view model/listing details and seller reputation |
| 3.2 Maintain Wishlist | Add, view, annotate and remove saved listings |

**External boundary flows**

- Buyer → 3.1: Discovery criteria.
- 3.1 → Buyer: Model and listing results.
- Buyer → 3.2: Wishlist requests.
- 3.2 → Buyer: Wishlist records and outcomes.

**Data-store flows**

- D2 → 3.1: Categories models and listings.
- D1 → 3.1: Seller reputation.
- D2 → 3.2: Listing eligibility and availability.
- D3 → 3.2: Wishlist entries.
- 3.2 → D3: Wishlist additions notes and removals.

**Internal flows**

- 3.1 → 3.2: Selected listing reference.

**Cross-process flows:** None; adding to cart is a separate buyer request to M4.

**Constraints**

- Unique wishlist entry per buyer/product.
- No reservation or stock deduction when adding a wishlist entry.

---

## C.4 M4 — Manage Cart and Offer

**External entities:** Buyer, Seller.  
**Data stores:** D2, D4, D8, D9.  
**Neighbouring process:** 5.0.

| Sub-process | Responsibility |
|---|---|
| 4.1 Maintain Cart | Add, view, edit quantities, save/restore, remove; revise changed lines |
| 4.2 Manage Offer Negotiation | Submit, view, accept, reject and withdraw offers |
| 4.3 Expire Offers | Identify eligible elapsed offers and record expiration |
| 4.4 Prepare Checkout Payload | Select ACTIVE lines, group by seller, supply revisions and offer references |

**External boundary flows**

- Buyer → 4.1: Cart requests.
- 4.1 → Buyer: Cart contents and outcomes.
- Buyer → 4.2: Offer requests.
- 4.2 → Buyer: Offer records and outcomes.
- Seller → 4.2: Offer query and decision.
- 4.2 → Seller: Offer records and decision outcomes.
- Buyer → 4.4: Checkout selection.

**Data-store flows**

- D2 → 4.1: Listing prices and stock.
- D4 → 4.1: Cart lines and revisions.
- 4.1 → D4: Cart line and revision updates.
- D2 → 4.2: Listing eligibility and offer floors.
- D4 → 4.2: Existing offers.
- D9 → 4.2: Offer expiration settings.
- 4.2 → D4: Offer lifecycle updates.
- 4.2 → D8: Negotiation notifications.
- D4 → 4.3: Offers and persisted deadlines.
- 4.3 → D4: Expired offer records.
- 4.3 → D8: Offer expiration notifications.
- D4 → 4.4: Active cart revisions and accepted offers.

**Internal flows**

- 4.1 → 4.4: Current cart selection.
- 4.2 → 4.4: Accepted offer references.
- 4.3 → 4.4: Expired offer references.

**Constraints**

- Offer expiry uses persisted `expires_at`; scheduled execution is internal.
- M5 revalidates all checkout inputs.
- Checkout alone does not remove cart lines.

---

## C.5 M5 — Manage Order and Payment

**External entities:** Buyer, Seller.  
**Data stores:** D1, D2, D4, D5, D8, D9.  
**Neighbouring processes:** 2.0, 4.0, 7.0, 8.0.

| Sub-process | Responsibility |
|---|---|
| 5.1 Create Orders | Atomic checkout, seller grouping, snapshots, offer redemption, reservations |
| 5.2 View Orders | Return authorised order/payment history |
| 5.3 Process Payment | Simulated settlement, deadline validation, stock deduction |
| 5.4 Cancel Order | Cancel eligible unpaid order and release reservations |
| 5.5 Expire Order | Cancel overdue unpaid order once |
| 5.6 Execute Refund | Validate and record an authorised simulated refund |
| 5.7 Complete Order | Validate authorised receipt and record COMPLETED once |

**External boundary flows**

- 5.1 → Buyer: Checkout results.
- Buyer/Seller → 5.2: Order queries.
- 5.2 → Buyer/Seller: Order and payment records.
- Buyer → 5.3: Simulated payment details.
- 5.3 → Buyer: Payment outcomes.
- Buyer/Seller → 5.4: Unpaid cancellation request.
- 5.4 → Buyer/Seller: Cancellation outcome.

**Data-store flows**

- D1 → 5.1: Account and address ownership.
- D2 → 5.1: Current listing eligibility and prices.
- D4 → 5.1: Current cart revisions and offers.
- D5 → 5.1: Existing orders and offer redemptions.
- D9 → 5.1: Payment timeout settings.
- 5.1 → D5: Pending orders snapshots and redemptions.
- D5 → 5.2: Order and payment records.
- D5 → 5.3: Pending order totals and payment records.
- 5.3 → D5: Payment outcome and paid order.
- 5.3 → D8: Payment notifications.
- D5 → 5.4: Order state and reserved quantities.
- 5.4 → D5: Cancelled order and reason.
- 5.4 → D8: Cancellation notifications.
- D5 → 5.5: Pending orders and persisted deadlines.
- 5.5 → D5: Expired cancellation records.
- 5.5 → D8: Expiration notifications.
- D5 → 5.6: Payment and prior refund records.
- 5.6 → D5: Authorised refund records.
- 5.6 → D8: Refund notifications.
- D5 → 5.7: Current order state.
- 5.7 → D5: Completed order.
- 5.7 → D8: Completion notifications.

**Internal flows**

- 5.1 → 5.3: Created order references and amounts.
- 5.3 → 5.5: Overdue unpaid order candidate.

**Constraints**

- Inventory subflows specialise Diagram 0’s “Inventory mutations/results”.
- Checkout, settlement and release operations each share a transaction with M2.
- Expiration is internal; no Scheduler external entity.
- Refund authorisation does not imply automatic restocking.
- M6 reads completed orders from D5 for review eligibility.

---

## C.6 M6 — Manage Review and Dispute

**External entities:** Buyer, Seller.  
**Data stores:** D1, D2, D5, D6, D8.  
**Neighbouring process:** 7.0.

| Sub-process | Responsibility |
|---|---|
| 6.1 Maintain Reviews | Submit, view, edit and remove eligible transaction reviews |
| 6.2 Maintain Reports and Disputes | Submit, view and withdraw eligible cases |
| 6.3 Apply Case Resolution | Validate and persist M7-authorised case decisions |
| 6.4 Recalculate Reputation | Recompute cached reputation, review count and badge |

**External boundary flows**

- Buyer/Seller → 6.1: Review requests.
- 6.1 → Buyer/Seller: Review records and outcomes.
- Buyer/Seller → 6.2: Case requests.
- 6.2 → Buyer/Seller: Case records and outcomes.

**Data-store flows**

- D5 → 6.1: Completed orders and participants.
- D6 → 6.1: Existing reviews.
- 6.1 → D6: Review additions edits and removals.
- D1 → 6.2: Case subject accounts.
- D2 → 6.2: Case subject listings.
- D5 → 6.2: Order references and participants.
- D6 → 6.2: Existing cases.
- 6.2 → D6: Case submissions and withdrawals.
- 6.2 → D8: Case submission notifications.
- D6 → 6.3: Current case records.
- 6.3 → D6: Case resolution records.
- 6.3 → D8: Case resolution notifications.
- D6 → 6.4: Active review ratings.
- D5 → 6.4: Reviewed order participants.
- 6.4 → D1: Recalculated reputation.

**Internal flows**

- 6.1 → 6.4: Affected review subject.

**Constraints**

- Reviews require completed orders, participant ownership and integer ratings 1–5.
- Case subject references depend on USER_REPORT, PRODUCT_REPORT or ORDER_DISPUTE.
- Refund execution remains in M5; M7 supplies authorisation.

---

## C.7 M7 — Administer Platform

**External entity:** Admin.  
**Data stores:** D1, D2, D5, D6, D7, D8, D9.  
**Neighbouring processes:** 5.0, 6.0.

| Sub-process | Responsibility |
|---|---|
| 7.1 View Oversight and Statistics | Inspect users, listings, transactions, deliveries and cases |
| 7.2 Maintain Categories and Moderation | Maintain categories; suspend/restore accounts; moderate listings |
| 7.3 Authorise Case and Refund Actions | Route authorised case decisions and refund instructions |
| 7.4 Maintain Platform Settings | View, validate and update timing settings |

**External boundary flows**

- Admin → 7.1: Oversight query.
- 7.1 → Admin: Oversight records and statistics.
- Admin → 7.2: Category and moderation changes.
- 7.2 → Admin: Administration outcomes.
- Admin → 7.3: Case decisions and refund authorisations.
- 7.3 → Admin: Case and refund outcomes.
- Admin → 7.4: Settings query and changes.
- 7.4 → Admin: Settings records and outcomes.

**Data-store flows**

- D1 → 7.1: User oversight records.
- D2 → 7.1: Catalog oversight records.
- D5 → 7.1: Transaction oversight records.
- D6 → 7.1: Case oversight records.
- D7 → 7.1: Delivery oversight records.
- D1 → 7.2: Current account status.
- D2 → 7.2: Categories and listing dependencies.
- 7.2 → D1: Account status updates.
- 7.2 → D2: Category and moderation updates.
- 7.2 → D8: Moderation notifications.
- D5 → 7.3: Order payment and refund evidence.
- D6 → 7.3: Case evidence and status.
- D9 → 7.4: Platform settings.
- 7.4 → D9: Validated settings updates.

**Internal flows**

- 7.1 → 7.2: Selected moderation subject.
- 7.1 → 7.3: Selected case and transaction references.

**Constraints**

- Admin-only access.
- Delete categories only when unused.
- Preserve transaction-linked records.
- Settings include payment timeout, offer expiration and delivery cooldown.
- Listing moderation updates eligibility and derived status consistently.

---

## C.8 M8 — Manage Delivery and Transaction

**External entities:** Buyer, Seller.  
**Data stores:** D5, D7, D8, D9.  
**Neighbouring process:** 5.0.

| Sub-process | Responsibility |
|---|---|
| 8.1 Establish and Register Delivery | Create paid-order delivery; validate shipment details |
| 8.2 View Delivery Tracking | Return timeline, state and action eligibility |
| 8.3 Confirm Shipment | Validate seller; record SHIPPED and automatic advancement deadline |
| 8.4 Advance to In Transit | Internal TrackingService validates due delivery and records IN_TRANSIT |
| 8.5 Confirm Delivery and Receipt | Buyer-confirmed DELIVERED; separate receipt acknowledgement; coordinate M5 completion |
| 8.6 Cancel Pre-shipment Delivery | Validate eligible cancellation before shipment |

**External boundary flows**

- Seller → 8.1: Shipment registration details.
- 8.1 → Seller: Shipment registration outcome.
- Buyer/Seller → 8.2: Tracking query.
- 8.2 → Buyer/Seller: Delivery history and action eligibility.
- Seller → 8.3: Shipment confirmation.
- 8.3 → Seller: Shipment confirmation outcome.
- Buyer → 8.5: Delivery confirmation.
- 8.5 → Buyer: Delivery confirmation outcome.
- Buyer → 8.5: Receipt acknowledgement.
- 8.5 → Buyer: Receipt and completion outcome.
- Seller → 8.6: Pre-shipment cancellation request.
- 8.6 → Seller: Delivery cancellation outcome.

**Data-store flows**

- D5 → 8.1: Paid order and ownership state.
- D7 → 8.1: Existing delivery record.
- 8.1 → D7: Pending delivery and shipment details.
- D5 → 8.2: Order ownership and state.
- D7 → 8.2: Delivery records and tracking history.
- D5 → 8.3: Current payment and seller ownership.
- D7 → 8.3: Current delivery state.
- D9 → 8.3: Delivery cooldown settings.
- 8.3 → D7: SHIPPED event and advancement deadline.
- 8.3 → D8: Shipment notification.
- D5 → 8.4: Current order eligibility.
- D7 → 8.4: SHIPPED deliveries and persisted deadlines.
- 8.4 → D7: IN_TRANSIT timestamp and event.
- 8.4 → D8: Transit notification.
- D5 → 8.5: Buyer ownership and order state.
- D7 → 8.5: Delivery and receipt state.
- 8.5 → D7: DELIVERED event and receipt timestamp.
- 8.5 → D8: Delivery confirmation notification.
- D5 → 8.6: Order ownership and eligibility.
- D7 → 8.6: Pre-shipment delivery state.
- 8.6 → D7: Cancelled delivery and tracking record.
- 8.6 → D8: Delivery cancellation notification.

**Internal flows**

- 8.1 → 8.3: Registered delivery reference.
- 8.3 → 8.4: Persisted advancement reference.
- 8.4 → 8.5: In-transit delivery reference.

**Constraints**

- TrackingService remains inside M8; 8.4 is its timed advancement responsibility.
- Only `SHIPPED → IN_TRANSIT` is automatic.
- Buyer confirms DELIVERED, then separately acknowledges receipt.
- Receipt does not create a `RECEIPT` delivery status.
- M5 alone records COMPLETED.
- Repeated actions preserve original timestamps and avoid duplicate events/notifications.
- Internal arrows carry data, not an unconditional sequence of actions.
