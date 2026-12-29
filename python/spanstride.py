"""NumPy bindings for the local Spanstride shared library."""
import ctypes as C
from pathlib import Path
import numpy as np

_SLICE = [C.c_void_p, C.c_size_t]


def _validate(a):
    if (not isinstance(a, np.ndarray) or a.dtype != np.int32 or a.ndim != 2
            or a.shape[1] != 2 or not a.flags.c_contiguous or not a.flags.aligned
            or np.ma.isMaskedArray(a)):
        raise TypeError("Expected aligned C-contiguous int32 endpoints of shape (N, 2)")


def _ref(a):
    return a.ctypes.data, a.size


class Spanstride:
    def __init__(self, path):
        lib = C.CDLL(str(Path(path).resolve(strict=True)))
        lib.ss_scan.argtypes = _SLICE + [C.c_uint32] + 2*_SLICE
        lib.ss_report.argtypes = _SLICE + [C.c_int32, C.c_int32] + _SLICE
        lib.ss_combine.argtypes = 2*_SLICE + [C.c_uint32] + _SLICE
        lib.ss_depth.argtypes = _SLICE + [C.c_int32, C.c_int32] + 4*_SLICE
        for f in (lib.ss_scan, lib.ss_report, lib.ss_combine, lib.ss_depth):
            f.restype = C.c_int32
        self.lib = lib

    def _scan(self, pairs, gaps):
        _validate(pairs)
        out = np.empty(pairs.shape, np.int32)
        totals = np.empty(3, np.int64)
        n = self.lib.ss_scan(*_ref(pairs), gaps, *_ref(out), *_ref(totals))
        if n < 0:
            raise ValueError("Expected positive intervals sorted by start")
        return out[:n].copy()

    def merge(self, pairs):
        return self._scan(pairs, 0)

    def gaps(self, pairs):
        return self._scan(pairs, 1)

    def report(self, pairs, low, high):
        _validate(pairs)
        if not all(type(x) is int and -(2**31) <= x < 2**31 for x in (low, high)):
            raise ValueError("Expected int32 window endpoints")
        totals = np.empty(3, np.int64)
        if self.lib.ss_report(*_ref(pairs), low, high, *_ref(totals)) != 1:
            raise ValueError("Invalid intervals or window")
        return dict(zip(("covered", "uncovered", "longest_gap"), map(int, totals)))

    def depth(self, pairs, low, high):
        """Count concurrent intervals in [low, high), with durations per count."""
        _validate(pairs)
        n = len(pairs)
        if n > 1_000_000 or not all(type(x) is int and -(2**31) <= x < 2**31
                                    for x in (low, high)):
            raise ValueError("Expected at most one million pairs and int32 bounds")
        ends = np.empty(n, np.int32)
        peaks = np.empty_like(pairs)
        durations = np.empty(n + 1, np.int64)
        totals = np.empty(5, np.int64)
        if self.lib.ss_depth(*_ref(pairs), low, high, *_ref(ends), *_ref(peaks),
                             *_ref(durations), *_ref(totals)) != 1:
            raise ValueError("Invalid intervals or window")
        covered, uncovered, longest, peak, count = map(int, totals)
        return dict(covered=covered, uncovered=uncovered, longest_gap=longest,
                    peak=peak, peak_ranges=peaks[:count].copy(),
                    durations=durations[:peak+1].copy())

    def combine(self, left, right, operation="intersection"):
        mode = ("intersection", "difference").index(operation)
        a, b = self.merge(left), self.merge(right)
        out = np.empty((len(a) + len(b), 2), np.int32)
        n = self.lib.ss_combine(*_ref(a), *_ref(b), mode, *_ref(out))
        if n < 0:
            raise ValueError("Invalid interval combination")
        return out[:n].copy()
