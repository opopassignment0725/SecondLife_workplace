# Data Dictionary - 19 tables, 129 fields


### **Users**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| user\_id | Text | UIDNNNN | 8 | Unique identifier for the user (PK). | UID1001 |
| name | Text | \- | 120 | Account display name. | Jane |
| region | Text | State or city | 120 | Public seller state/city. Required by application on seller registration/profile save; nullable for legacy accounts and other roles. | Selangor |
| email | Text | xxx@xxx.xxx | 120 | Trimmed, lowercased login email; unique. | jane@gmail.com |
| password\_encoded  | Text | 24-36 characters; length divisible by 3; a-z, A-Z, 0-9, \$, \#  | 36 | Simulated password encryption using reversible character substitution. Each input character is represented by one of three assigned three-character codes. | Q7\$x4An5ZQ7\$x4An5ZQ7\$x4A |
| role | Text | \- | 20 | Access role: BUYER, SELLER, or ADMIN. | BUYER |
| account\_status | Text | \- | 50 | Account lifecycle state. | ACTIVE |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Account creation time, stored in UTC. | 2026-10-01 00:00:00 |


### **Addresses**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| address\_id | Text | ADDNNNN | 8 | Unique identifier of the address (PK). | ADD1001 |
| user\_id\* | Text | UIDNNNN | 8 | References Users.user\_id (FK). | UID1001 |
| recipient\_name | Text | \- | 120 | Recipient of the shipping address. | Jane |
| phone | Text | \- | 30 | Contact number including prefix. | \+60123456789 |
| full\_address | Text | \-  | 120 | Detailed information for users | 12, Jalan Bukit Bintang, 52100, Wilayah Persekutuan Kuala Lumpur, Malaysia |
| is\_default | Boolean | TRUE / FALSE | 5 | Default flag; at most one TRUE per user. | TRUE |


### **Categories**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| category\_id | Text | CATNNNN | 8 | Unique identifier of the category (PK). | CAT1001 |
| category\_name | Text | \- | 100 | Unique category display name. | Cameras |


### **ProductModels**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| model\_id | Text | MODNNNN | 8 | Unique identifier of the model (PK). | MOD1001 |
| category\_id\* | Text | CATNNNN | 8 | References Categories.category\_id (FK). | CAT1001 |
| model\_name | Text | \- | 120 | Shared catalogue model name. | Canon EOS 200D |
| brand | Text | \- | 100 | Optional model brand. | Canon |
| model\_description | Text | \- | 120 | Optional shared model description. | Entry-level DSLR, shared catalogue entry. |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Creation time, stored in UTC. | 2026-10-02 00:00:00 |


### **Products**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| product\_id | Text | PRODNNNN | 8 | Unique identifier of the product (PK). | PROD1001 |
| model\_id\* | Text | MODNNNN | 8 | References ProductModels.model\_id (FK). | MOD1001 |
| seller\_id\* | Text | UIDNNNN | 8 | References Users.user\_id (FK). | UID1005 |
| price | Decimal | NNNNNNNN.NN | 10,2 | Current seller unit price; greater than zero. | 850.00 |
| condition | Text | \- | 50 | Required item condition description. | Good |
| appearance\_note | Text | \- | 120 | Optional seller-specific appearance details. | Minor cosmetic marks |
| image\_url | Text | HTTPS URL | 120 | Public product photo URL. Nullable for legacy records; application requires a photo on every create/save. New or replaced photos require a seller-bound upload receipt. DB checks HTTPS prefix and no whitespace; API validates the URL. | https://example.com/product.jpg |
| minimum\_offer\_price | Decimal | NNNNNNNN.NN | 10,2 | Minimum acceptable offer price. | 750.00 |
| on\_hand\_qty | Integer | \- | 10 | Physical quantity; non-negative. | 1 |
| reserved\_qty | Integer | \- | 10 | Units reserved by pending orders. | 0 |
| listing\_enabled | Boolean | TRUE / FALSE | 5 | Whether the listing is active. | TRUE |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Creation time, stored in UTC. | 2026-10-03 00:00:00 |


### **Wishlist**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| wishlist\_id | Text | WISHNNNN | 8 | Unique identifier of the wishlist (PK). | WISH1001 |
| user\_id\* | Text | UIDNNNN | 8 | References Users.user\_id (FK). | UID1001 |
| product\_id\* | Text | PRODNNNN | 8 | References Products.product\_id (FK). | PROD1001 |
| note | Text | \- | 120 | Optional buyer annotation. | Compare with other listings |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Creation time, stored in UTC. | 2026-11-02 07:00:00 |



### **Cart**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| cart\_id | Text | CARTNNNN | 8 | Unique identifier of the cart (PK). | CART1001 |
| user\_id\* | Text | UIDNNNN | 8 | References Users.user\_id (FK, Unique). | UID1001 |

### **CartItems**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| cart\_item\_id | Text | CTINNNN | 8 | Unique identifier of the cart item (PK). | CTI1001 |
| cart\_id\* | Text | CARTNNNN | 8 | References Cart.cart\_id (FK). | CART1001 |
| product\_id\* | Text | PRODNNNN | 8 | References Products.product\_id (FK). | PROD1001 |
| quantity | Integer | \- | 10 | Positive number of units. | 1 |
| item\_status | Text | \- | 50 | ACTIVE or SAVED\_FOR\_LATER. | ACTIVE |
| line\_revision | Text | CLRNNNN | 8 | Unique identifier for each retained cart-line change. | CLR1001 |


### **Offers**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| offer\_id | Text | OFRNNNN | 8 | Unique identifier of the offer (PK). | OFR1001 |
| product\_id\* | Text | PRODNNNN | 8 | References Products.product\_id (FK). | PROD1001 |
| buyer\_id\* | Text | UIDNNNN | 8 | References Users.user\_id (FK). | UID1001 |
| offer\_price | Decimal | NNNNNNNN.NN | 10,2 | Proposed unit price. | 780.00 |
| offer\_status | Text | \- | 50 | Negotiation lifecycle status. | ACCEPTED |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Offer creation time. | 2026-11-02 08:00:00 |
| expires\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Deadline derived from settings. | 2026-11-03 08:00:00 |
| decided\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Decision time; NULL before decision. | 2026-11-02 08:15:00 |

### **Orders**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| order\_id | Text | ORDNNNN | 8 | Unique identifier of the order (PK). | ORD1001 |
| buyer\_id\* | Text | UIDNNNN | 8 | References Users.user\_id (FK). | UID1001 |
| seller\_id\* | Text | UIDNNNN | 8 | References Users.user\_id (FK). | UID1005 |
| order\_status | Text | \- | 50 | Order lifecycle state. | COMPLETED |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Order creation time. | 2026-10-02 09:00:00 |
| expires\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Persisted payment deadline. | 2026-10-02 09:30:00 |
| cancellation\_reason | Text | \- | 120 | Reason required for CANCELLED orders. | NULL |
| recipient\_name\_snapshot | Text | \- | 120 | Immutable recipient name. | Jane |
| phone\_snapshot | Text | \- | 100 | Immutable phone number. | \+60123456789 |
| shipping\_address\_snapshot | Text | \- | 120 | Immutable address information. | 12, Jalan Bukit Bintang, 55100, Wilayah Persekutuan Kuala Lumpur, Malaysia |


### **OrderItems**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| order\_item\_id | Text | OITNNNN | 8 | Unique identifier of the order item (PK). | OIT1001 |
| order\_id\* | Text | ORDNNNN | 8 | References Orders.order\_id (FK). | ORD1001 |
| product\_id\* | Text | PRODNNNN | 8 | References Products.product\_id (FK). | PROD1001 |
| quantity | Integer | \- | 10 | Purchased unit quantity; greater than zero. | 1 |
| unit\_price\_snapshot | Decimal | NNNNNNNN.NN | 10,2 | Immutable agreed unit price at checkout. | 780.00 |
| product\_title\_snapshot | Text | \- | 120 | Immutable product title snapshot. | Canon EOS 200D |
| product\_condition\_snapshot | Text | \- | 50 | Immutable product condition snapshot. | Good |
| source\_cart\_line\_revision | Text | CLRNNNN | 8 | Unique source cart-line revision used to create this order item. Each revision may be used by only one order item. | CLR1001 |


### **OfferRedemptions**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| order\_item\_id\* | Text | OITNNNN | 8 | References OrderItems.order\_item\_id (FK). | OIT1001 |
| offer\_id\* | Text | OFRNNNN | 8 | References Offers.offer\_id (PK, FK). | OFR1001 |


### **Payments**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| payment\_id | Text | PAYNNNN | 8 | Unique identifier of the payment (PK). | PAY1001 |
| order\_id\* | Text | ORDNNNN | 8 | References Orders.order\_id (FK, Unique). | ORD1001 |
| amount | Decimal | NNNNNNNN.NN | 10,2 | Total paid amount in MYR; greater than zero. | 780.00 |
| payment\_method | Text | \- | 50 | Payment channel (e.g., FPX, E\_WALLET, CARD). | FPX |
| payment\_status | Text | \- | 50 | Payment transaction lifecycle state. | SUCCESS |
| paid\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Timestamp of successful payment; NULL if unpaid. | 2026-10-02 09:05:12 |
| refund\_amount | Decimal | NNNNNNNN.NN | 10,2 | Refunded amount; 0 if none. | 0.00 |
| refund\_reason | Text | \- | 120 | Reason for refund; NULL if none. | NULL |
| refunded\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Refund execution timestamp. | NULL |
| transaction\_ref | Text | \- | 100 | External or simulated gateway reference ID. | FPX20261002090512MY |

### **Deliveries**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| delivery\_id | Text | DLVNNNN | 8 | Unique identifier of the delivery (PK). | DLV1001 |
| order\_id\* | Text | ORDNNNN | 8 | References Orders.order\_id (FK, Unique). | ORD1001 |
| courier\_name | Text | \- | 100 | Logistics provider name. | J\&T Express |
| tracking\_number | Text | \- | 100 | Courier waybill / tracking code. | MY600123456789 |
| delivery\_status | Text | \- | 50 | Shipment lifecycle status. | DELIVERED |
| next\_auto\_advance\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Deadline for auto-advance to transit. | 2026-10-03 14:21:00 |
| receipt\_confirmed\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Timestamp when buyer confirmed receipt. | 2026-10-05 12:00:00 |


### **TrackingEvents**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| event\_id | Text | EVTNNNN | 8 | Unique identifier of the tracking event (PK). | EVT1001 |
| delivery\_id\* | Text | DLVNNNN | 8 | References Deliveries.delivery\_id (FK). | DLV1001 |
| event\_type | Text | \- | 50 | Milestone status code. | SHIPPED |
| event\_time | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Timestamp of the tracking checkpoint. | 2026-10-03 14:20:00 |
| remarks | Text | \- | 120 | Detailed courier checkpoint note. | Parcel picked up by courier. |


### **Reviews**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| review\_id | Text | REVNNNN | 8 | Unique identifier of the review (PK). | REV1001 |
| order\_id\* | Text | ORDNNNN | 8 | References Orders.order_id (FK, Unique, NOT NULL). At most one review record per order. | ORD1001 |
| reviewer\_id\* | Text | UIDNNNN | 8 | References Users.user_id (FK); must equal the buyer_id of the referenced order. | UID1001 |
| rating | Integer | N | 1 | Star rating score between 1 and 5\. | 5 |
| comment | Text | \- | 120 | Optional written feedback from buyer. | Camera works great, fast delivery in KL\! |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Review submission timestamp. | 2026-10-05 18:30:00 |
| removed\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Soft removal timestamp; NULL if active. Editing or restoring updates the same review record. | NULL |


### **ReportsDisputes**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| case\_id | Text | CASNNNN | 8 | Unique identifier of the dispute case (PK). | CAS1001 |
| order\_id\* | Text | ORDNNNN | 8 | References Orders.order\_id (FK). | ORD1001 |
| reporter\_id\* | Text | UIDNNNN | 8 | References Users.user\_id (FK). | UID1001 |
| reported\_user\_id\* | Text | UIDNNNN | 8 | References Users.user\_id (FK). | UID1005 |
| product\_id\* | Text | PRODNNNN | 8 | References Products.product\_id (FK). | PROD1001 |
| case\_type | Text | \- | 50 | USER\_REPORT, PRODUCT\_REPORT, or ORDER\_DISPUTE. | ORDER\_DISPUTE |
| description | Text | \- | 120 | Detailed issue explanation by reporter. | Lens cap missing from parcel. |
| case\_status | Text | \- | 50 | Case lifecycle state (OPEN, RESOLVED, WITHDRAWN). | RESOLVED |
| resolved\_by\* | Text | UIDNNNN | 8 | References Users.user\_id for Admin (FK). | UID1002 |
| resolution\_note | Text | \- | 120 | Admin decision summary; NULL while open. | Partial refund agreed by both parties. |
| evidence\_url | Text | https\://... | 120 | Optional uploaded proof image URL. | [https\://cdn.secondlife.my/evidence/001.jpg](https://cdn.secondlife.my/evidence/001.jpg) |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Case creation timestamp. | 2026-10-06 10:00:00 |
| resolved\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Case closure timestamp; NULL while open. | 2026-10-07 15:00:00 |


### **Notifications**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| notification\_id | Text | NTFNNNN | 8 | Unique identifier of the notification (PK). | NTF1001 |
| recipient\_id\* | Text | UIDNNNN | 8 | References Users.user\_id (FK). | UID1001 |
| event\_key | Text | \- | 100 | Stable event identity for deduplication. | ORDER\_COMPLETED:ORD1001 |
| message | Text | \- | 120 | Notification body text. | Your order ORD1001 has been completed. |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Notification dispatch timestamp. | 2026-10-05 11:45:05 |
| read\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Read acknowledgement timestamp; NULL if unread. | NULL |


### **PlatformSettings**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| setting\_key | Text | \- | 100 | Unique configuration parameter name (PK). | payment\_timeout\_seconds |
| setting\_value | Text | \- | 120 | Serialized configuration value. | 1800 |
| value\_type | Text | \- | 50 | Expected runtime data type (INTEGER, DECIMAL, BOOLEAN). | INTEGER |
| description | Text | \- | 120 | Purpose of the system configuration rule. | Payment deadline interval in seconds. |
| updated\_by\* | Text | UIDNNNN | 8 | References Users.user\_id for Admin (FK). | UID1002 |
| updated\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Last modification timestamp. | 2026-10-01 08:00:00 |
