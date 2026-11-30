from decimal import Decimal
import unittest
from app.views import notification_text

class NotificationCopyTests(unittest.TestCase):
    def test_legacy_payment_uses_event_and_real_amount(self):
        raw = {'payments': [{'order_id': 'ORD1008', 'amount': Decimal('23')}]}
        result = notification_text({'event_key': 'ORDER_PAID:ORD1008', 'message': 'Simulated payment recorded for ORD1008'}, raw)
        self.assertEqual(result, {'title': 'Payment received', 'body': 'Buyer paid RM 23.00 for ORD1008'})

    def test_completion_and_delivery_context(self):
        result = notification_text({'event_key': 'ORDER_COMPLETED:ORD1008', 'message': 'Order completed.'}, {})
        self.assertEqual(result['body'], 'Buyer confirmed receipt for ORD1008')
        raw = {'deliveries': [{'delivery_id': 'DEL1008', 'order_id': 'ORD1008'}]}
        result = notification_text({'event_key': 'SHIPPED:DEL1008', 'message': 'Your parcel has shipped.'}, raw)
        self.assertEqual(result['title'], 'Order shipped')
        self.assertIn('ORD1008', result['body'])

    def test_fallback_removes_simulated_without_inventing_amount(self):
        result = notification_text({'event_key': 'REFUNDED:ORD1008', 'message': 'Authorised simulated refund recorded.'}, {})
        self.assertNotIn('simulated', result['body'].lower())
        self.assertIn('ORD1008', result['body'])
        self.assertNotIn('RM', result['body'])

    def test_withdraw_offer_notifies_product_seller(self):
        from test_business_api import MemoryUnit
        from app.services import command
        from app.config import Settings
        u = MemoryUnit()
        buyer = u.one('users', 'UID1001')
        product = u.one('products', 'PROD1001')
        u.stock(product, on_hand_qty=10, reserved_qty=0, listing_enabled=True)
        config = Settings(_env_file=None, database_url='')
        command(u, buyer, 'offer.create', {'id': product['product_id'], 'price': str(product['price'])}, config)
        offer = u.rows('offers')[-1]
        command(u, buyer, 'offer.withdraw', {'id': offer['offer_id']}, config)
        notices = u.rows('notifications', event_key='OFFER_WITHDRAWN:' + offer['offer_id'])
        self.assertEqual(len(notices), 1)
        self.assertEqual(notices[0]['recipient_id'], product['seller_id'])

    def test_admin_case_view_includes_reported_user(self):
        from test_business_api import MemoryUnit
        from app.views import state
        from app.repository import utcnow
        u = MemoryUnit()
        admin = u.one('users', 'UID1006')
        case = u.add('reportsdisputes', reporter_id='UID1001', case_type='USER_REPORT',
                     reported_user_id='UID1005', product_id=None, order_id=None,
                     description='Please check this user', case_status='OPEN', created_at=utcnow(),
                     resolved_at=None, resolved_by=None, resolution_note=None)
        result = next(c for c in state(u, admin)['cases'] if c['id'] == case['case_id'])
        self.assertEqual(result['subjectId'], 'UID1005')
        self.assertEqual(result['caseType'], 'USER_REPORT')
