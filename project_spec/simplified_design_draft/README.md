# SecondLife 精简版设计草稿

状态：设计草稿，待下一阶段同步实施。本文及同目录文件不替代 workplace 下的正式基线，也不表示 Supabase 已迁移。

## 1. 目标与交付

将当前 19 张表、146 个字段精简为 **19 张表、112 个字段**，净减少 **34 个字段（约 23.3%）**。以 Diploma Mini Project 的可理解、可实现、可演示为目标，不追求企业级审计与高并发设计。

保留 Android WebView Container / Three-Tier Architecture、Buyer / Seller / Admin、8 个模块、9 个逻辑数据存储，以及 M2、M4、M5、M8 四个 Unique Features。保留原有 30 条外键关系。ID 沿用实际 DBML 的前缀加四位数字，不在此次精简中更换 ID 格式。

文件：

- [完整精简数据字典与 3NF 关系表达式](simplified_Data_Dictionary.md)：112 个字段、类型、PK/FK、必填性、默认值、说明及示例。
- [精简 DBML](simplified_schema.dbml)：候选物理定义，包含列、主外键、唯一性和行级约束。
- [ERD Mermaid 源码](simplified_ERD.mmd)：相同的 19 张表、112 个字段与 30 条关系。
- [UML Class Diagram Mermaid 源码](simplified_Class_Diagram.mmd)：同一系统类图，完整属性，无方法；连线表示表对应的关联。
- [逐表数量](field_counts.md)：146 → 112 的核算。

这里提供的是图表源码，尚未替换正式报告中嵌入的图片，也未声称完成图表视觉排版。

## 2. 具体删减

| Table | 删除或替换 | 净减少 |
|---|---|---:|
| Users | 删除 created_at、reputation_score、review_count、is_trusted_seller；信誉从有效评价计算 | 4 |
| Addresses | address_line、city、postcode、state、country 合并为 full_address；保留 recipient_name、phone | 4 |
| ProductModels | 删除 item_type、created_at；分类统一来自 Categories | 2 |
| Products | 删除 product_status、appearance_note、created_at；保留 listing_enabled；condition 改为 text 并容纳外观说明 | 3 |
| Wishlist | 删除 created_at；保留 note | 1 |
| CartItems | 删除 line_revision | 1 |
| Offers | 删除 created_at、decided_at；保留 expires_at | 2 |
| Orders | 七个收货快照字段合并为 shipping_address_snapshot，包含收件人、电话、完整地址 | 6 |
| OrderItems | 删除 source_cart_line_revision；product_condition_snapshot 改为 text，与 condition 一致 | 1 |
| Payments | 删除 refund_status、refunded_at；保留 refund_amount 和 refund_reason | 2 |
| Deliveries | 删除 shipped_at、in_transit_at、delivered_at；保留 next_auto_advance_at、receipt_confirmed_at | 3 |
| TrackingEvents | 删除 source；保留 event_type、event_time、remarks | 1 |
| Reviews | 删除 removed_at；改为硬删除 | 1 |
| Notifications | 删除 event_key；read_at 替换为 is_read | 1 |
| PlatformSettings | 删除 value_type、updated_at；后端维护允许的 key、类型和范围 | 2 |
| Categories / Cart / OfferRedemptions / ReportsDisputes | 保留 | 0 |
| **总计** | **字段替换按净减少计算** | **34** |

ReportsDisputes 保留 13 个字段：一张表承担用户举报、商品举报和订单纠纷，目标、处理人、处理说明及证据均有明确用途。没有为了让每张表一样短而删除这些业务信息。

## 3. 简化后的业务规则

### M1: User and Account Management

保留注册、登录、角色、账户状态与地址 CRUD。口令仍保存密码哈希。full_address 是一个完整邮寄地址文本，不能省略实际州属及邮编；不再提供城市/州属的结构化筛选。每个用户最多一个默认地址，继续通过事务及补充部分唯一索引保障。

### M2: Product Listing and Inventory Management

保留库存与价格、最低报价、商品成色和管理员下架决定。后端返回动态 product_status，但不将其存成 Products 的列：

1. listing_enabled = false → UNAVAILABLE。
2. 否则 on_hand_qty = 0 → SOLD。
3. 否则 on_hand_qty > reserved_qty → AVAILABLE。
4. 否则 → RESERVED。

库存修改、预留、付款和取消后重新计算即可，保持 **Automatic Product Status & Inventory Synchronization**。商品恢复上架仍由现有授权规则控制。condition 是描述文本，不承诺保留基于严格成色枚举的筛选；前端编辑表单合为一个字段。型号公共介绍继续在 ProductModels.model_description。

### M3: Product Discovery and Wishlist Management

保留商品浏览、关键字与分类筛选、收藏及备注。删除数据库创建时间后，商品列表采用明确的名称或 ID 排序，不把 ID 宣称为精确的发布时间。卖家平均分与评价数通过 Reviews → Orders.seller_id 聚合；无评价时平均分为 NULL、数量为 0。Trusted Seller 如继续展示，使用现有阈值规则即时计算，不存缓存标记。

### M4: Shopping Cart and Offer Management

保留 ACTIVE / SAVED_FOR_LATER、数量修改、移入移回、删除与报价协商。报价保留 PENDING / ACCEPTED / REJECTED / WITHDRAWN / EXPIRED，期限从 PlatformSettings 读取并在创建时固化到 expires_at。创建时由后端验证期限在未来，数据库不再使用已删除的 created_at 做比较。

保留 **Smart Offer & Price Negotiation**，本草稿不另增“报价决定后冷却时间”功能；当前正式计划明确的可配置冷却是 M8 的物流冷却。报价到期是有效期，不应写成独立的重复报价冷却策略。若其他旧文档描述了报价冷却，下一阶段须统一文字，不能宣称仅凭 expires_at 可推算决定时间。

删除 revision 后，采用作业级的简单规则：**同一买家、同一商品存在 PENDING 订单时，对应购物车项禁止修改数量、保存稍后、删除、重复加入或再次结账。** 锁定状态通过 Orders 与 OrderItems 联查计算，不新增字段。

### M5: Order and Payment Management

保留 **State Machine Checkout and Payment Validation**。继续按卖家分单、整批原子创建、预留库存、校验报价、保存历史快照，以及付款超时取消。用户提交的是选择与确认，金额仍由后端计算。

- 创建订单时购物车项仍保留，但按 M4 规则锁定。
- 付款成功后删除当前买家购物车内该订单商品对应的锁定项；同买家同商品不能有另一笔 PENDING 订单。若发现数量与订单不一致，拒绝事务并报告异常，不猜测性删除。
- 取消或超时释放库存并解除锁定；不删除购物车项。
- 上述检查和写入必须在同一事务中执行，所有购物车变更路径都遵守同一串行化策略。可以保留现有短事务锁来减少实现分支，不因删除版本号而删除 ACID 与库存检查。
- 商品价格改变时重新验证报价/价格，必要时让用户重新确认；不能仅比较购物车数量。
- 不允许重复付款、重复退款或重复扣减库存；通过合法前置状态及受保护的事务实现。

shipping_address_snapshot 是结账当时的收件人、电话及完整地址文本。它从订单创建起不可修改，也不能在显示旧订单时改为查询用户当前地址。OrderItems 继续保留标题、成色与价格快照。

### M6: Review and Dispute Management

评价仍只允许符合条件的已完成订单；一位评价人每笔订单最多一条评价。删除采用硬删除，之后可按资格重新评价；管理员删除评价的历史不再永久保留。信誉统计随查询变化，不需要同步缓存。

纠纷仍支持 OPEN / RESOLVED / WITHDRAWN，保留处理人、处理说明及时间。继续支持经过管理员批准的一次部分或全额模拟退款：refund_amount 为实际执行金额，payment_status = REFUNDED 表示这次退款已执行，不表示必然全额退款；界面必须显示金额。删除 refund_status 避免重复状态，删除 refunded_at 表示不再提供独立的退款执行时刻。不能把 resolved_at 冒充退款执行时刻。

继续保留当前处理说明中的退款授权数据兼容方式，下一阶段同步验证前端、后端均解释同一金额；不因去掉字段改成未经批准的退款。

### M7: Admin and Platform Management

保留用户暂停/恢复、分类、商品下架/恢复、纠纷处理与平台设置。PlatformSettings 保留 updated_by，不保留修改时间；后端只接受明确允许的 key，按代码定义的类型和数值范围校验 setting_value。时限与最低报价比例仍为动态配置，而非硬编码固定值。

通知只保留收件人、消息、创建时间及 is_read。消息与业务变更在同一事务内写入，只有状态实际改变才写通知；轮询不生成通知。删除 event_key 后不再提供独立的数据库事件去重键，不建设外部消息队列或通用通知重试系统。

### M8: Delivery and Transaction Management

保留 **Automated Delivery Status Workflow**：卖家 SHIPPED → 按配置冷却后系统 IN_TRANSIT → 买家确认 DELIVERED → 买家确认收货，订单 COMPLETED。不会将设计改成系统自动送达。

SHIPPED / IN_TRANSIT / DELIVERED 的发生时间从 TrackingEvents 读取，状态变化与事件写入在同一事务内完成。保留 UNIQUE(delivery_id, event_type)，防止同一里程碑重复记录。next_auto_advance_at 保留为已固化的倒计时截止时间，不能用之后修改的设置倒推历史截止时间。

receipt_confirmed_at 暂保留作为订单完成的直接判断依据；它与 RECEIPT_CONFIRMED 事件必须在同一事务使用同一时间。这是有意保留的一处便利冗余，并非声称草稿消除了所有重复。删除 source 后按事件类型解释操作者角色，真实权限仍由后端验证。

跨表的事件存在性、事件顺序、收货时间不早于送达时间，交由应用事务检查，不伪装成单表 CHECK。补充索引与应用校验需在实施时一并更新。

## 4. Chapter 1 与文档一致性

8 个正式模块名称与模块边界不变；4 个 Unique Features 的功能目标不变。Chapter 1 若提及缓存、结构化地址、购物车修订号或软删除等实现细节，下一阶段应同步修订文字，不能要求旧字段描述原封不动。

数据存储仍为：D1 Accounts and Addresses；D2 Catalog；D3 Wishlist；D4 Cart and Offers；D5 Orders and Payments；D6 Reviews and Cases；D7 Notifications；D8 Deliveries；D9 Platform Settings。

本草稿统一 snake_case。CartItems 的 PK 是 cart_item_id，并非复合主键；OfferRedemptions 的复合 PK 为 (order_item_id, offer_id)，另有 offer_id 唯一约束。最终 3NF 关系表达式与字典来自相同字段集合。学校报告若需要 1NF / 2NF 推导，下一阶段重新编写与最终结构相符的教学推导。

full_address 按项目用途视为单一邮寄显示值，不支持独立地区分析。历史快照是交易事实。删除派生缓存有助于减少更新异常，但字段数量减少并不自动证明符合 3NF。

## 5. 下一阶段实施顺序

1. 以本草稿的字段和简化规则同步正式 DBML、Data Dictionary、报告 2.3.1–2.3.3、UML 属性及项目计划；复核 DFD/Activity 中受影响的文字。
2. 更新建表与种子生成源、19 份 CREATE、19 份 INSERT、汇总 SQL、补充索引、序列/权限脚本；移除 CLR 修订号用途，新安装预计保留 17 个实体 ID 序列。
3. 修改后端查询/命令和前端表单、类型、排序与展示；保留统一业务代码供本地与 Render 使用。
4. 编写独立迁移：备份 → 新列/兼容准备 → 回填完整地址和快照 → 核对有效评价、物流事件与退款信息 → 切换兼容代码 → 最后删除旧列。先用数据库副本演练，不直接对公网运行 DROP COLUMN。
5. 一次小范围回归覆盖地址、下单/锁定/取消/付款、部分退款、下架、物流、评价和设置。验收重点是此次变动，不重新扩张成企业级测试计划。

迁移边界：旧软删除评价须排除或删除，不能意外恢复；已执行部分退款保留真实金额；旧 in_transit_at 等时间只有在对应事件存在且一致时才能删除。物流事件缺失时用可核实历史时间补齐，存在冲突时停止自动转换。read_at 非空转换为 is_read=true。保留数据库备份，因为合并文本后的地址拆分与已删审计字段无法无损逆推。

当前可能存在付款前已修改的购物车历史数据，不能直接套用新“锁定项付款后删除”规则；迁移前先处理所有 PENDING 订单及其购物车差异，或在业务确认后取消并释放预留，不能静默清空。历史数据问题由迁移检查具体列出，不在草稿阶段执行修改。

## 6. 草稿检查范围

生成时检查：19 个实体；146 → 112；净减少 34；30 个 FK 端点均存在；字典、DBML、ERD 和类图均使用同一字段集合。未运行 Supabase 迁移、未部署新代码，也未将现有业务验收结果视为精简版本已通过测试。
