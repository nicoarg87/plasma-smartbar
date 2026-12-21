# SPDX-License-Identifier: MIT
"""Generate small original, deterministic test images. No Pillow/runtime dependency."""
import pathlib
import struct
import sys
import zlib

out = pathlib.Path(sys.argv[1])
def chunk(name, body):
    return struct.pack(">I",len(body))+name+body+struct.pack(">I", zlib.crc32(name+body)&0xffffffff)
for alpha in (True, False):
    width,height=61,37
    pixels=bytearray()
    for y in range(height):
        pixels.append(0)
        for x in range(width):
            pixels.extend(((x*9+y*3)%256,(x*2+y*11)%256,(x*5+y*7)%256))
            if alpha:
                pixels.append(255 if 16<x<44 and 10<y<27 else (x*13+y*17)%256)
    data=b"\x89PNG\r\n\x1a\n"
    data+=chunk(b"IHDR", struct.pack(">IIBBBBB",width,height,8,6 if alpha else 2,0,0,0))
    data+=chunk(b"IDAT",zlib.compress(pixels))
    data+=chunk(b"IEND",b"")
    (out/("rgba.png" if alpha else "opaque.png")).write_bytes(data)
