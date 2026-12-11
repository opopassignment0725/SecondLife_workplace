"""Regression tests for bounded random simulated delivery, without database access."""
import unittest
from datetime import datetime,timedelta
from unittest.mock import patch
from app.shipping import deadlines,eta_note,parse_eta

class DeliveryRangeTests(unittest.TestCase):
    def test_bounds_and_stage_order(self):
        now=datetime(2026,12,11,12)
        for cap in (3,4,5,30,60,1800,86400,604800):
            for demo in (False,True):
                for _ in range(100):
                    first,eta=deadlines(now,demo,max_seconds=cap)
                    self.assertTrue(now<first<eta)
                    self.assertGreaterEqual((eta-now).total_seconds(),max(2,(cap*2+4)//5))
                    self.assertLessEqual((eta-now).total_seconds(),cap)
                    self.assertEqual(parse_eta(eta_note(eta)),eta)
    def test_random_endpoints(self):
        now=datetime(2026,12,11,12)
        for choose,expected in ((min,720),(max,1800)):
            with patch('app.shipping.random.randint',side_effect=lambda a,b: choose(a,b)):
                first,eta=deadlines(now,max_seconds=1800)
                self.assertEqual(eta-now,timedelta(seconds=expected))
                self.assertTrue(now<first<eta)
    def test_invalid_cap(self):
        for cap in (0,1,2,604801,3.5,True):
            with self.assertRaises(ValueError):deadlines(datetime.now(),max_seconds=cap)
