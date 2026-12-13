import json
import unittest
from pipelines.compile import ROOT, compile_records


class ReleaseTest(unittest.TestCase):
    def setUp(self):
        self.rows = json.loads((ROOT / "data/fractions.json").read_text())

    def test_order_independent(self):
        self.assertEqual(compile_records(self.rows), compile_records(self.rows[::-1]))

    def test_reject_bad_links(self):
        self.rows[0]["requires"] = ["mixed"]
        self.assertRaises(ValueError, compile_records, self.rows)

    def test_reject_duplicates(self):
        self.assertRaises(ValueError, compile_records, self.rows * 2)
