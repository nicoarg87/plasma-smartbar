#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Fast independent smoke on the existing disposable KWin virtual session."""
import json
import os
import selectors
import subprocess
import sys
import tempfile
import time
import uuid

def membership(data):
    if not isinstance(data, dict) or set(data) != {"groups", "windows"}:
        return False
    groups, rows = data["groups"], data["windows"]
    if len(groups) != 1 or len(rows) != 2 or set(groups[0]) != {"ids"}:
        return False
    if any(set(row) != {"uuid", "row"} for row in rows):
        return False
    ids = {uuid.UUID(row["uuid"]) for row in rows}
    return len(ids) == 2 and len({row["row"] for row in rows}) == 2 and ids == {uuid.UUID(value) for value in groups[0]["ids"]}

with tempfile.TemporaryFile() as diagnostic:
    with subprocess.Popen(sys.argv[1:], stdout=subprocess.PIPE, stderr=diagnostic, bufsize=0) as child:
        revision = 0
        pending = b""
        ready = False
        try:
            with selectors.DefaultSelector() as watch:
                watch.register(child.stdout, selectors.EVENT_READ)
                deadline = time.monotonic() + 15
                while time.monotonic() < deadline and not ready:
                    events = watch.select(max(0, deadline - time.monotonic()))
                    if not events:
                        break
                    chunk = os.read(child.stdout.fileno(), 131073)
                    if not chunk:
                        break
                    pending += chunk
                    if len(pending) > 131072:
                        raise ValueError("oversized provider frame")
                    while b"\n" in pending:
                        line, pending = pending.split(b"\n", 1)
                        frame = json.loads(line)
                        if set(frame) != {"version", "revision", "snapshot"} or frame["version"] != 1 or frame["revision"] != revision + 1:
                            raise ValueError("invalid revision envelope")
                        revision += 1
                        ready |= membership(frame["snapshot"])
            if not ready:
                diagnostic.seek(0)
                print(diagnostic.read(4096).decode(errors="replace"), file=sys.stderr)
                raise SystemExit("private model provider did not deliver two distinct real rows")
            print("SMARTBAR_T56_REAL_PROVIDER_SMOKE=pass real_2_rows_one_group no_activation private_permission")
        finally:
            if child.poll() is None:
                child.kill()
            child.wait(timeout=3)
