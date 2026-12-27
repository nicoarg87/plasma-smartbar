// SPDX-License-Identifier: MIT
#pragma once
#include <QList>
#include "window.h"
namespace KWin {
struct Workspace {
    QList<Window *> windows;
    const QList<Window *> &stackingOrder() const { return windows; }
};
inline Workspace *workspace() { static Workspace instance; return &instance; }
}
