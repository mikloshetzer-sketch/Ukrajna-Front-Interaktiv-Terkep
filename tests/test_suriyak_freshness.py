import copy
import unittest

from scripts import update_suriyak_front as updater


def snapshot(name="frontline", offset=0, stamp="old"):
    return {"type": "FeatureCollection", "metadata": {}, "features": [
        {"type": "Feature", "properties": {"name": name, "updated_at": stamp},
         "geometry": {"type": "LineString", "coordinates": [[0, 0], [1 + offset, 1]]}}
    ]}


class SuriyakFreshnessTests(unittest.TestCase):
    def test_feature_order_and_capture_time_do_not_change_digest(self):
        old = snapshot()
        old["features"] += snapshot("another line")["features"]
        new = copy.deepcopy(old)
        new["features"].reverse()
        for feature in new["features"]:
            feature["properties"]["updated_at"] = "new"
        updater.apply_freshness(new, old, "check1")
        self.assertEqual(new["metadata"]["content_status"], "unchanged")
        self.assertEqual(new["metadata"]["geometry_status"], "unchanged")
        self.assertIsNone(new["metadata"]["geometry_changed_at"])
        self.assertEqual(new["features"][0]["properties"]["updated_at"], "old")

    def test_baseline_and_geometry_change(self):
        baseline = snapshot()
        updater.apply_freshness(baseline, None, "check1")
        self.assertEqual(baseline["metadata"]["geometry_status"], "baseline")
        self.assertIsNone(baseline["metadata"]["geometry_changed_at"])
        updated = snapshot(offset=0.1)
        updater.apply_freshness(updated, baseline, "check2")
        self.assertEqual(updated["metadata"]["geometry_status"], "changed")
        self.assertEqual(updated["metadata"]["geometry_changed_at"], "check2")
        unchanged = snapshot(offset=0.1)
        updater.apply_freshness(unchanged, updated, "check3")
        self.assertEqual(unchanged["metadata"]["geometry_changed_at"], "check2")
        self.assertEqual(unchanged["metadata"]["checked_at"], "check3")

    def test_only_label_change(self):
        updated = snapshot("renamed")
        updater.apply_freshness(updated, snapshot(), "check")
        self.assertEqual(updated["metadata"]["geometry_status"], "unchanged")
        self.assertEqual(updated["metadata"]["content_status"], "changed")

    def test_dated_frontline_classification(self):
        for rules in [updater.load_rules(), updater.DEFAULT_RULES]:
            for year in (2025, 2026, 2030):
                feature = snapshot(f"Frontline 31 December {year}")["features"][0]
                self.assertEqual(updater.classify_feature(feature, rules)["id"], "historical_frontline")
            self.assertEqual(updater.classify_feature(snapshot()["features"][0], rules)["id"], "current_frontline")

    def test_kml_conversion(self):
        fixture = """<kml xmlns="http://www.opengis.net/kml/2.2"><Document>
          <Placemark><name>Frontline 31 December 2025</name>
          <LineString><coordinates>0,0 1,1</coordinates></LineString></Placemark>
          <Placemark><name>Marker</name><Point><coordinates>0,0</coordinates></Point></Placemark>
          </Document></kml>"""
        full, summary, overlay, legend = updater.kml_to_geojson(fixture, updater.load_rules())
        self.assertEqual(len(full["features"]), 2)
        self.assertEqual(len(overlay["features"]), 1)
        self.assertEqual(legend["categories"][0]["id"], "historical_frontline")


if __name__ == "__main__":
    unittest.main()
