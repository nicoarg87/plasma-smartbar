#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Private virtual-KWin fixture relay. Forward only explicit data frames.
Normal diagnostic lines go to stderr; never log the UUID payload. The child
command is fixed by CI, not obtained from the wire or an external process.
"""
import subprocess
import sys

PREFIX = b"qml: SMARTBAR_T56_PIPE_FRAME "
MAX_FRAME = 128 * 1024
if len(sys.argv) < 2:
    raise SystemExit(2)
with subprocess.Popen(sys.argv[1:], stdout=subprocess.PIPE, stderr=subprocess.STDOUT) as child:
    try:
        while True:
            line = child.stdout.readline(MAX_FRAME + 256)
            if not line:
                break
            if len(line) >= MAX_FRAME + 256 or not line.endswith(b"\n"):
                raise RuntimeError("oversized or unterminated fixture output")
            if line.startswith(PREFIX):
                frame = line[len(PREFIX):]
                if len(frame) > MAX_FRAME:
                    raise RuntimeError("oversized fixture frame")
                sys.stdout.buffer.write(frame)
                sys.stdout.buffer.flush()
            else:
                sys.stderr.buffer.write(line)
                sys.stderr.buffer.flush()
        raise SystemExit(child.wait())
    finally:
        if child.poll() is None:
            child.terminate()
