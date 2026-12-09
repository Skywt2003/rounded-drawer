#!/usr/bin/env python3
"""Measure expanded Safari toolbar edges from the saved light-theme demo screenshots.

Uses libpng's simplified RGB reader (no Python packages required).
The outer edge is the strongest inward RGB gradient averaged over a vertical
band through the straight side of the toolbar. Search only the outermost
4–44 logical px to exclude toolbar icons and interior controls.
"""
import csv
import ctypes as c
import ctypes.util
import json
import sys
from pathlib import Path
from statistics import mean


class PNG(c.Structure):
    _fields_ = [
        ('opaque', c.c_void_p), ('version', c.c_uint32),
        ('width', c.c_uint32), ('height', c.c_uint32),
        ('format', c.c_uint32), ('flags', c.c_uint32),
        ('colormap_entries', c.c_uint32), ('warning_or_error', c.c_uint32),
        ('message', c.c_char * 64),
    ]


lib = c.CDLL(ctypes.util.find_library('png16') or 'libpng16.so.16')
lib.png_image_begin_read_from_file.argtypes = [c.POINTER(PNG), c.c_char_p]
lib.png_image_finish_read.argtypes = [
    c.POINTER(PNG), c.c_void_p, c.c_void_p, c.c_int32, c.c_void_p,
]
lib.png_image_free.argtypes = [c.POINTER(PNG)]


def read_rgb(path):
    image = PNG()
    image.version = 1
    try:
        if not lib.png_image_begin_read_from_file(c.byref(image), str(path).encode()):
            raise ValueError(image.message)
        image.format = 2  # PNG_FORMAT_RGB
        buffer = (c.c_ubyte * (image.width * image.height * 3))()
        if not lib.png_image_finish_read(c.byref(image), None, buffer, 0, None):
            raise ValueError(image.message)
        return image.width, image.height, bytes(buffer)
    finally:
        lib.png_image_free(c.byref(image))


def measure(path, logical_width, mode):
    width, height, pixels = read_rgb(path)
    # The mini framebuffer is downsampled: nativeScale 2.88, not DPR 3.
    scale = width / logical_width
    lo, hi = {'compact': (52, 64), 'top': (46, 58), 'bottom': (54, 86)}[mode]

    def scan(mirror):
        candidates = []
        for x in range(round(4 * scale), round(44 * scale)):
            xx = width - 1 - x if mirror else x
            deltas = []
            for y in range(height - round(hi * scale), height - round(lo * scale)):
                index = (y * width + xx) * 3
                previous = index + (3 if mirror else -3)
                deltas.append(sum(pixels[index:index + 3]) - sum(pixels[previous:previous + 3]))
            candidates.append((mean(deltas), x / scale))
        return max(candidates)

    left, right = scan(False), scan(True)
    if min(left[0], right[0]) < 15 or abs(left[1] - right[1]) > 0.5:
        raise ValueError(f'Unresolved toolbar edge: {path}: {left}, {right}')
    return width, scale, left, right


def main():
    root = Path(__file__).resolve().parents[2] / 'evidence/all-iphone-26'
    writer = csv.writer(sys.stdout, lineterminator='\n')
    writer.writerow(['model', 'width', 'height', 'dpr', 'mode', 'imageWidth',
                     'nativeScale', 'leftInset', 'rightInset', 'leftContrast',
                     'rightContrast', 'screenshot'])
    for folder in sorted(root.glob('iPhone-*')):
        model = json.loads((folder / 'device.json').read_text())['model']
        for mode in ('compact', 'bottom', 'top'):
            path = folder / f'{mode}-demo-closed.png'
            width, scale, left, right = measure(path, model['width'], mode)
            writer.writerow([model['name'], model['width'], model['height'],
                             model['dpr'], mode, width, f'{scale:.3f}',
                             f'{left[1]:.3f}', f'{right[1]:.3f}',
                             f'{left[0]:.2f}', f'{right[0]:.2f}',
                             path.relative_to(root)])


if __name__ == '__main__':
    main()
