import unittest
from datetime import datetime
from unittest.mock import patch
from app.shipping import deadlines, delivery_stage_ranges, STAGE_KEYS, valid_stage_ranges, eta_note, parse_eta

class TwoDeliveryRangesTests(unittest.TestCase):
    def test_independent_stages(self):
        now=datetime(2026,12,11)
        for limits in [(1,1,1,2),(10,30,20,60),(30,30,90,90),(1,604799,1,1),(1,604800,1,79200),(1,604800,1,604800)]:
            a,b,c,d=limits
            for _ in range(300):
                first,eta=deadlines(now,stage_ranges=limits)
                self.assertTrue(a <= (first-now).total_seconds() <= b)
                self.assertTrue(c <= (eta-first).total_seconds() <= d)
                self.assertEqual(parse_eta(eta_note(eta)),eta)
            for choice in (min,max):
                with patch('app.shipping.random.randint',side_effect=choice):
                    first,eta=deadlines(now,stage_ranges=limits)
                    self.assertEqual((first-now).total_seconds(),choice(a,b))
                    self.assertEqual((eta-first).total_seconds(),choice(c,d))
    def test_persisted_settings_and_legacy(self):
        for cap in (3,30,45,604800,684000,1209600):
            r=delivery_stage_ranges({'delivery_cooldown_seconds':cap})
            self.assertTrue(valid_stage_ranges(r));self.assertEqual(r[1]+r[3],cap)
        r=(10,30,20,60)
        self.assertEqual(delivery_stage_ranges(dict(zip(STAGE_KEYS,r),delivery_cooldown_seconds=90)),r)
    def test_invalid(self):
        for limits in ((0,30,20,60),(31,30,20,60),(1,1,1,1),(1,604801,1,1),(1,604800,1,604801),(True,30,20,60)):
            with self.assertRaises(ValueError): deadlines(datetime.now(),stage_ranges=limits)

# SL_DELIVERY_DAYS_FIX_V3
