#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Explicitly launched private producer. No sockets, no native input, no files."""
import json
import sys
import uuid

A = "{00000000-0000-0000-0000-000000000001}"
B = "{00000000-0000-0000-0000-000000000002}"
C = "{00000000-0000-0000-0000-000000000003}"
if len(sys.argv) == 4:
    A, B, C = ("{" + str(uuid.UUID(value)) + "}" for value in sys.argv[1:])
    if len({A, B, C}) != 3:
        raise SystemExit(2)
elif len(sys.argv) != 1:
    raise SystemExit(2)

def snapshot(order):
    return {"groups": [{"ids": [uid]} for uid in order],
            "windows": [{"uuid": A, "row": 29}, {"uuid": B, "row": 17}, {"uuid": C, "row": 2}]}

def wire(rev, payload):
    return json.dumps({"version": 1, "revision": rev, "snapshot": payload},
                      separators=(",", ":")).encode() + b"\n"

def emit(data):
    sys.stdout.buffer.write(data)
    sys.stdout.buffer.flush()

rev = 0
partial = b""
for line in sys.stdin:
    command = line.strip()
    if command == "first":
        rev += 1
        emit(wire(rev, snapshot([C, B, A])))
    elif command == "split":
        rev += 1
        data = wire(rev, snapshot([A, B, C]))
        partial = data[17:]
        emit(data[:17])
    elif command == "tail":
        emit(partial)
        partial = b""
    elif command == "null":
        rev += 1
        emit(wire(rev, None))
    elif command == "duplicate":
        emit(wire(rev, snapshot([C, B, A])))
    elif command == "skip":
        emit(wire(rev + 2, snapshot([C, B, A])))
    elif command == "metadata":
        rev += 1
        data = snapshot([C, B, A])
        data["groups"][0]["name"] = "forbidden"
        emit(wire(rev, data))
    elif command == "bad":
        emit(b"not JSON\n")
    elif command == "flood":
        emit(b"x" * (128 * 1024 + 1))
    elif command == "exit":
        sys.exit(0)
    else:
        sys.exit(2)
