import sys
from pathlib import Path
import unittest
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "python"))
from spanstride import Spanstride

api = Spanstride(sys.argv.pop(1))


class TestBinding(unittest.TestCase):
    def test_intervals(self):
        data = np.array([[-4, 7], [0, 4], [2, 9], [12, 14]], np.int32)
        original = data.copy()
        data.flags.writeable = False
        self.assertEqual(api.merge(data).tolist(), [[-4, 9], [12, 14]])
        self.assertEqual(api.gaps(data).tolist(), [[9, 12]])
        excluded = np.array([[5, 11]], np.int32)
        self.assertEqual(api.combine(data, excluded).tolist(), [[5, 9]])
        self.assertEqual(api.combine(data, excluded, "difference").tolist(), [[-4, 5], [12, 14]])
        self.assertTrue(np.array_equal(data, original))
        empty = np.empty((0, 2), np.int32)
        self.assertEqual(api.merge(empty).shape, (0, 2))
        self.assertEqual(api.report(empty, -2**31, 2**31-1)["uncovered"], 2**32-1)
        for bad in (data.ravel(), data[::2], data.astype(np.int64), np.ma.array(data)):
            with self.assertRaises(TypeError):
                api.merge(bad)
        with self.assertRaises(ValueError):
            api.report(data, 0, 2**31)

    def test_depth(self):
        rng = np.random.default_rng(902)
        for n in range(101):
            lo = np.sort(rng.integers(-25, 25, n, dtype=np.int32))
            pairs = np.column_stack([lo, lo+rng.integers(1, 14, n, dtype=np.int32)])
            pairs.flags.writeable = False
            report = api.depth(pairs, -10, 15)
            counts = [sum(int(a <= x < b) for a, b in pairs) for x in range(-10, 15)]
            self.assertEqual(report["peak"], max(counts))
            self.assertEqual(report["durations"].tolist(), np.bincount(counts).tolist())
            expected = [x for x, c in enumerate(counts, -10) if c and c == max(counts)]
            self.assertEqual([x for a, b in report["peak_ranges"] for x in range(a, b)], expected)
        with self.assertRaises(ValueError):
            api.depth(pairs, -2**31 - 1, 4)
        with self.assertRaises(ValueError):
            api.depth(np.array([[2, 4], [1, 2]], np.int32), 0, 4)
        with self.assertRaises(TypeError):
            api.depth(pairs.astype(np.uint32), 0, 4)

    def test_scalar_occupancy(self):
        rng = np.random.default_rng(331)
        for n in range(100):
            lo = np.sort(rng.integers(-40, 40, n, dtype=np.int32))
            data = np.column_stack([lo, lo+rng.integers(1, 16, n, dtype=np.int32)])
            expected = {v for a,b in data for v in range(a,b)}
            self.assertEqual({v for a,b in api.merge(data) for v in range(a,b)}, expected)
            self.assertEqual(api.report(data, -40, 60)["covered"], len(expected))


if __name__ == "__main__":
    unittest.main()
