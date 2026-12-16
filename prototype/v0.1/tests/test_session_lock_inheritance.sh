#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cat >"$work/probe.cpp" <<'CPP'
#include "session_parent_guard.h"
#include <cstdio>
#include <sys/wait.h>
int main() {
    if (!SmartBarSession::bindSupervisor(std::getenv("SMARTBAR_SUPERVISOR_PID"))) return 6;
    const auto child = fork();
    if (child == 0) {
        execl("/bin/sh", "sh", "-c", "test ! -e /proc/self/fd/9", (char*)nullptr);
        _exit(9);
    }
    int status = 0;
    if (child < 0 || waitpid(child, &status, 0) != child || !WIFEXITED(status) || WEXITSTATUS(status)) return 7;
    std::printf("%ld\n", static_cast<long>(getpid()));
    std::fflush(stdout);
    for (;;) pause();
}
CPP
c++ -std=c++17 -Wall -Wextra -I"$root/native_probes" "$work/probe.cpp" -o "$work/probe"
python3 - "$work" <<'PY'
import os, pathlib, select, signal, subprocess, sys
root=pathlib.Path(sys.argv[1])
binary=str(root/"probe")
lock=str(root/"session.lock")
assert subprocess.run([binary],env={**os.environ,"SMARTBAR_SUPERVISOR_PID":"1"}).returncode==6
for sig in (signal.SIGKILL, signal.SIGTERM):
    parent=subprocess.Popen(["bash","-c",'exec 9>"$1"; flock -n 9 || exit 8; SMARTBAR_SUPERVISOR_PID=$$ "$2" & wait',"_",lock,binary],stdout=subprocess.PIPE,text=True)
    pidfd=None
    try:
        assert select.select([parent.stdout],[],[],5)[0], "native guard startup timeout"
        pid=int(parent.stdout.readline().strip())
        pidfd=os.pidfd_open(pid)
        assert subprocess.run(["flock","-n",lock,"true"]).returncode!=0
        # A stopped child cannot handle SIGTERM; lock must remain after
        # the supervisor dies, then be released when the island exits.
        signal.pidfd_send_signal(pidfd,signal.SIGSTOP)
        for _ in range(100):
            if pathlib.Path(f"/proc/{pid}/stat").read_text().rsplit(")",1)[1].split()[0]=="T":break
            import time;time.sleep(.01)
        else:raise AssertionError("island did not stop")
        parent.send_signal(sig);parent.wait(timeout=5)
        assert subprocess.run(["flock","-n",lock,"true"]).returncode!=0, "lost exclusion with live orphan"
        signal.pidfd_send_signal(pidfd,signal.SIGCONT)
        poll=select.poll();poll.register(pidfd,select.POLLIN)
        assert poll.poll(5000), "island survived supervisor death"
        assert subprocess.run(["flock","-n",lock,"true"]).returncode==0
    finally:
        if parent.poll() is None:parent.kill();parent.wait()
        if pidfd is not None:
            try:signal.pidfd_send_signal(pidfd,signal.SIGKILL)
            except ProcessLookupError:pass
            os.close(pidfd)
        parent.stdout.close()
PY
bash -n "$root/probar_islas_juntas.sh"
grep -F 'SMARTBAR_SUPERVISOR_PID="$$"' "$root/probar_islas_juntas.sh" >/dev/null
printf 'SESSION_PARENT_GUARD: muerte del supervisor, exclusión hasta salida y CLOEXEC comprobados\n'
