// SPDX-License-Identifier: MIT
#pragma once
#include <cerrno>
#include <cstdlib>
#include <fcntl.h>
#include <signal.h>
#include <sys/prctl.h>
#include <sys/stat.h>
#include <unistd.h>

namespace SmartBarSession {
// Retain the shared supervisor flock until this island exits, but never
// transmit the descriptor through exec to applications launched by Qt.
inline bool bindSupervisor(const char *expected) {
    if (!expected || !*expected) return false;
    char *end = nullptr;
    errno = 0;
    const long parent = std::strtol(expected, &end, 10);
    if (errno || *end || parent <= 1 || parent != getppid()) return false;
    struct stat info {};
    const int flags = fcntl(9, F_GETFD);
    if (flags < 0 || fstat(9, &info) < 0 || !S_ISREG(info.st_mode) ||
        info.st_uid != getuid() || fcntl(9, F_SETFD, flags | FD_CLOEXEC) < 0)
        return false;
    // Catch unexpected supervisor death, including SIGKILL. Recheck the
    // parent after arming to close the startup race.
    if (prctl(PR_SET_PDEATHSIG, SIGTERM) < 0 || getppid() != parent)
        return false;
    return true;
}
}
