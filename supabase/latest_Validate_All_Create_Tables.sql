-- STEP 2: read-only exact column/type/nullability and constraint-count checks.
WITH expected(table_name,column_name,data_type,nullable) AS (VALUES
('users','user_id','character varying(8)',false),
('users','name','character varying(120)',false),
('users','region','character varying(120)',true),
('users','email','character varying(120)',false),
('users','password_encoded','character varying(36)',false),
('users','role','character varying(20)',false),
('users','account_status','character varying(50)',false),
('users','created_at','timestamp without time zone',false),
('addresses','address_id','character varying(8)',false),
('addresses','user_id','character varying(8)',false),
('addresses','recipient_name','character varying(120)',false),
('addresses','phone','character varying(30)',false),
('addresses','full_address','character varying(120)',false),
('addresses','is_default','boolean',false),
('categories','category_id','character varying(8)',false),
('categories','category_name','character varying(100)',false),
('productmodels','model_id','character varying(8)',false),
('productmodels','category_id','character varying(8)',false),
('productmodels','model_name','character varying(120)',false),
('productmodels','brand','character varying(100)',true),
('productmodels','model_description','character varying(120)',true),
('productmodels','created_at','timestamp without time zone',false),
('products','product_id','character varying(8)',false),
('products','model_id','character varying(8)',false),
('products','seller_id','character varying(8)',false),
('products','price','numeric(10,2)',false),
('products','condition','character varying(50)',false),
('products','appearance_note','character varying(120)',true),
('products','image_url','character varying(120)',true),
('products','minimum_offer_price','numeric(10,2)',false),
('products','on_hand_qty','integer',false),
('products','reserved_qty','integer',false),
('products','listing_enabled','boolean',false),
('products','created_at','timestamp without time zone',false),
('wishlist','wishlist_id','character varying(8)',false),
('wishlist','user_id','character varying(8)',false),
('wishlist','product_id','character varying(8)',false),
('wishlist','note','character varying(120)',true),
('wishlist','created_at','timestamp without time zone',false),
('cart','cart_id','character varying(8)',false),
('cart','user_id','character varying(8)',false),
('cartitems','cart_item_id','character varying(8)',false),
('cartitems','cart_id','character varying(8)',false),
('cartitems','product_id','character varying(8)',false),
('cartitems','quantity','integer',false),
('cartitems','item_status','character varying(50)',false),
('cartitems','line_revision','character varying(8)',false),
('offers','offer_id','character varying(8)',false),
('offers','product_id','character varying(8)',false),
('offers','buyer_id','character varying(8)',false),
('offers','offer_price','numeric(10,2)',false),
('offers','offer_status','character varying(50)',false),
('offers','created_at','timestamp without time zone',false),
('offers','expires_at','timestamp without time zone',false),
('offers','decided_at','timestamp without time zone',true),
('orders','order_id','character varying(8)',false),
('orders','buyer_id','character varying(8)',false),
('orders','seller_id','character varying(8)',false),
('orders','order_status','character varying(50)',false),
('orders','created_at','timestamp without time zone',false),
('orders','expires_at','timestamp without time zone',false),
('orders','cancellation_reason','character varying(120)',true),
('orders','recipient_name_snapshot','character varying(120)',false),
('orders','phone_snapshot','character varying(100)',false),
('orders','shipping_address_snapshot','character varying(120)',false),
('orderitems','order_item_id','character varying(8)',false),
('orderitems','order_id','character varying(8)',false),
('orderitems','product_id','character varying(8)',false),
('orderitems','quantity','integer',false),
('orderitems','unit_price_snapshot','numeric(10,2)',false),
('orderitems','product_title_snapshot','character varying(120)',false),
('orderitems','product_condition_snapshot','character varying(50)',false),
('orderitems','source_cart_line_revision','character varying(8)',false),
('offerredemptions','order_item_id','character varying(8)',false),
('offerredemptions','offer_id','character varying(8)',false),
('payments','payment_id','character varying(8)',false),
('payments','order_id','character varying(8)',false),
('payments','amount','numeric(10,2)',false),
('payments','payment_method','character varying(50)',false),
('payments','payment_status','character varying(50)',false),
('payments','paid_at','timestamp without time zone',true),
('payments','refund_amount','numeric(10,2)',false),
('payments','refund_reason','character varying(120)',true),
('payments','refunded_at','timestamp without time zone',true),
('payments','transaction_ref','character varying(100)',true),
('deliveries','delivery_id','character varying(8)',false),
('deliveries','order_id','character varying(8)',false),
('deliveries','courier_name','character varying(100)',false),
('deliveries','tracking_number','character varying(100)',false),
('deliveries','delivery_status','character varying(50)',false),
('deliveries','next_auto_advance_at','timestamp without time zone',true),
('deliveries','receipt_confirmed_at','timestamp without time zone',true),
('trackingevents','event_id','character varying(8)',false),
('trackingevents','delivery_id','character varying(8)',false),
('trackingevents','event_type','character varying(50)',false),
('trackingevents','event_time','timestamp without time zone',false),
('trackingevents','remarks','character varying(120)',true),
('reviews','review_id','character varying(8)',false),
('reviews','order_id','character varying(8)',false),
('reviews','reviewer_id','character varying(8)',false),
('reviews','rating','integer',false),
('reviews','comment','character varying(120)',true),
('reviews','created_at','timestamp without time zone',false),
('reviews','removed_at','timestamp without time zone',true),
('reportsdisputes','case_id','character varying(8)',false),
('reportsdisputes','order_id','character varying(8)',true),
('reportsdisputes','reporter_id','character varying(8)',false),
('reportsdisputes','reported_user_id','character varying(8)',true),
('reportsdisputes','product_id','character varying(8)',true),
('reportsdisputes','case_type','character varying(50)',false),
('reportsdisputes','description','character varying(120)',false),
('reportsdisputes','case_status','character varying(50)',false),
('reportsdisputes','resolved_by','character varying(8)',true),
('reportsdisputes','resolution_note','character varying(120)',true),
('reportsdisputes','evidence_url','character varying(120)',true),
('reportsdisputes','created_at','timestamp without time zone',false),
('reportsdisputes','resolved_at','timestamp without time zone',true),
('notifications','notification_id','character varying(8)',false),
('notifications','recipient_id','character varying(8)',false),
('notifications','event_key','character varying(100)',false),
('notifications','message','character varying(120)',false),
('notifications','created_at','timestamp without time zone',false),
('notifications','read_at','timestamp without time zone',true),
('platformsettings','setting_key','character varying(100)',false),
('platformsettings','setting_value','character varying(120)',false),
('platformsettings','value_type','character varying(50)',false),
('platformsettings','description','character varying(120)',false),
('platformsettings','updated_by','character varying(8)',false),
('platformsettings','updated_at','timestamp without time zone',false)
), actual AS (SELECT c.relname::text table_name,a.attname::text column_name,format_type(a.atttypid,a.atttypmod) data_type,NOT a.attnotnull nullable FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname IN ('users','addresses','categories','productmodels','products','wishlist','cart','cartitems','offers','orders','orderitems','offerredemptions','payments','deliveries','trackingevents','reviews','reportsdisputes','notifications','platformsettings') AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped), differences AS (SELECT * FROM ((SELECT * FROM expected EXCEPT SELECT * FROM actual) UNION ALL (SELECT * FROM actual EXCEPT SELECT * FROM expected)) d), checks AS (
SELECT 'Exact columns, types and nullability'::text AS check_name, (SELECT count(*) FROM differences)::bigint AS failures
UNION ALL
SELECT 'Users: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.users') AND contype='p')-1)
UNION ALL
SELECT 'Users: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.users') AND contype='f')-0)
UNION ALL
SELECT 'Users: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.users') AND contype='u')-1)
UNION ALL
SELECT 'Users: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.users') AND contype='c')-5)
UNION ALL
SELECT 'Addresses: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.addresses') AND contype='p')-1)
UNION ALL
SELECT 'Addresses: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.addresses') AND contype='f')-1)
UNION ALL
SELECT 'Addresses: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.addresses') AND contype='u')-0)
UNION ALL
SELECT 'Addresses: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.addresses') AND contype='c')-1)
UNION ALL
SELECT 'Categories: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.categories') AND contype='p')-1)
UNION ALL
SELECT 'Categories: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.categories') AND contype='f')-0)
UNION ALL
SELECT 'Categories: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.categories') AND contype='u')-1)
UNION ALL
SELECT 'Categories: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.categories') AND contype='c')-1)
UNION ALL
SELECT 'ProductModels: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.productmodels') AND contype='p')-1)
UNION ALL
SELECT 'ProductModels: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.productmodels') AND contype='f')-1)
UNION ALL
SELECT 'ProductModels: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.productmodels') AND contype='u')-0)
UNION ALL
SELECT 'ProductModels: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.productmodels') AND contype='c')-1)
UNION ALL
SELECT 'Products: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.products') AND contype='p')-1)
UNION ALL
SELECT 'Products: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.products') AND contype='f')-2)
UNION ALL
SELECT 'Products: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.products') AND contype='u')-0)
UNION ALL
SELECT 'Products: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.products') AND contype='c')-4)
UNION ALL
SELECT 'Wishlist: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.wishlist') AND contype='p')-1)
UNION ALL
SELECT 'Wishlist: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.wishlist') AND contype='f')-2)
UNION ALL
SELECT 'Wishlist: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.wishlist') AND contype='u')-1)
UNION ALL
SELECT 'Wishlist: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.wishlist') AND contype='c')-1)
UNION ALL
SELECT 'Cart: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.cart') AND contype='p')-1)
UNION ALL
SELECT 'Cart: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.cart') AND contype='f')-1)
UNION ALL
SELECT 'Cart: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.cart') AND contype='u')-1)
UNION ALL
SELECT 'Cart: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.cart') AND contype='c')-1)
UNION ALL
SELECT 'CartItems: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.cartitems') AND contype='p')-1)
UNION ALL
SELECT 'CartItems: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.cartitems') AND contype='f')-2)
UNION ALL
SELECT 'CartItems: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.cartitems') AND contype='u')-1)
UNION ALL
SELECT 'CartItems: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.cartitems') AND contype='c')-4)
UNION ALL
SELECT 'Offers: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.offers') AND contype='p')-1)
UNION ALL
SELECT 'Offers: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.offers') AND contype='f')-2)
UNION ALL
SELECT 'Offers: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.offers') AND contype='u')-0)
UNION ALL
SELECT 'Offers: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.offers') AND contype='c')-4)
UNION ALL
SELECT 'Orders: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.orders') AND contype='p')-1)
UNION ALL
SELECT 'Orders: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.orders') AND contype='f')-2)
UNION ALL
SELECT 'Orders: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.orders') AND contype='u')-0)
UNION ALL
SELECT 'Orders: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.orders') AND contype='c')-5)
UNION ALL
SELECT 'OrderItems: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.orderitems') AND contype='p')-1)
UNION ALL
SELECT 'OrderItems: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.orderitems') AND contype='f')-2)
UNION ALL
SELECT 'OrderItems: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.orderitems') AND contype='u')-2)
UNION ALL
SELECT 'OrderItems: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.orderitems') AND contype='c')-3)
UNION ALL
SELECT 'OfferRedemptions: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.offerredemptions') AND contype='p')-1)
UNION ALL
SELECT 'OfferRedemptions: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.offerredemptions') AND contype='f')-2)
UNION ALL
SELECT 'OfferRedemptions: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.offerredemptions') AND contype='u')-0)
UNION ALL
SELECT 'OfferRedemptions: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.offerredemptions') AND contype='c')-0)
UNION ALL
SELECT 'Payments: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.payments') AND contype='p')-1)
UNION ALL
SELECT 'Payments: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.payments') AND contype='f')-1)
UNION ALL
SELECT 'Payments: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.payments') AND contype='u')-1)
UNION ALL
SELECT 'Payments: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.payments') AND contype='c')-5)
UNION ALL
SELECT 'Deliveries: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.deliveries') AND contype='p')-1)
UNION ALL
SELECT 'Deliveries: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.deliveries') AND contype='f')-1)
UNION ALL
SELECT 'Deliveries: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.deliveries') AND contype='u')-1)
UNION ALL
SELECT 'Deliveries: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.deliveries') AND contype='c')-4)
UNION ALL
SELECT 'TrackingEvents: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.trackingevents') AND contype='p')-1)
UNION ALL
SELECT 'TrackingEvents: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.trackingevents') AND contype='f')-1)
UNION ALL
SELECT 'TrackingEvents: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.trackingevents') AND contype='u')-1)
UNION ALL
SELECT 'TrackingEvents: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.trackingevents') AND contype='c')-2)
UNION ALL
SELECT 'Reviews: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.reviews') AND contype='p')-1)
UNION ALL
SELECT 'Reviews: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.reviews') AND contype='f')-2)
UNION ALL
SELECT 'Reviews: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.reviews') AND contype='u')-1)
UNION ALL
SELECT 'Reviews: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.reviews') AND contype='c')-2)
UNION ALL
SELECT 'ReportsDisputes: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.reportsdisputes') AND contype='p')-1)
UNION ALL
SELECT 'ReportsDisputes: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.reportsdisputes') AND contype='f')-5)
UNION ALL
SELECT 'ReportsDisputes: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.reportsdisputes') AND contype='u')-0)
UNION ALL
SELECT 'ReportsDisputes: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.reportsdisputes') AND contype='c')-5)
UNION ALL
SELECT 'Notifications: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.notifications') AND contype='p')-1)
UNION ALL
SELECT 'Notifications: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.notifications') AND contype='f')-1)
UNION ALL
SELECT 'Notifications: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.notifications') AND contype='u')-1)
UNION ALL
SELECT 'Notifications: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.notifications') AND contype='c')-1)
UNION ALL
SELECT 'PlatformSettings: p constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.platformsettings') AND contype='p')-1)
UNION ALL
SELECT 'PlatformSettings: f constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.platformsettings') AND contype='f')-1)
UNION ALL
SELECT 'PlatformSettings: u constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.platformsettings') AND contype='u')-0)
UNION ALL
SELECT 'PlatformSettings: c constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.platformsettings') AND contype='c')-1)
) SELECT check_name,CASE WHEN failures=0 THEN 'PASS' ELSE 'FAIL' END AS result,failures FROM checks ORDER BY check_name;
