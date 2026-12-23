import copy
import json
import unittest
from datetime import date
from pathlib import Path
from scripts.build_unit_registry import build_registry

class HistoricalRegistryTest(unittest.TestCase):
    def setUp(self):
        self.payload=json.loads(Path("data/unit_registry_historical_input.json").read_text())
        self.as_of=date(2026,12,23)

    def test_real_historical_sample(self):
        result=build_registry(self.payload,self.as_of)
        self.assertEqual(result["summary"]["records"],21)
        self.assertEqual(result["summary"]["by_service"],{"air_assault_forces":3,"ground_forces":16,"naval_forces":2})
        self.assertEqual(len(result["sources"]),1)

    def test_reject_duplicate(self):
        bad=copy.deepcopy(self.payload)
        bad["batches"][0]["items"].append(copy.deepcopy(bad["batches"][0]["items"][0]))
        with self.assertRaises(ValueError):
            build_registry(bad,self.as_of)

    def test_reject_location_field(self):
        bad=copy.deepcopy(self.payload)
        bad["batches"][0]["items"][0]["location"]="example"
        with self.assertRaises(ValueError):
            build_registry(bad,self.as_of)

    def test_reject_recent_source(self):
        bad=copy.deepcopy(self.payload)
        bad["batches"][0]["published_on"]="2026-12-01"
        with self.assertRaises(ValueError):
            build_registry(bad,self.as_of)

    def test_digest_stable(self):
        a=build_registry(self.payload,self.as_of)
        self.payload["batches"][0]["items"].reverse()
        b=build_registry(self.payload,self.as_of)
        self.assertEqual(a["content_sha256"],b["content_sha256"])

if __name__=="__main__":
    unittest.main()
