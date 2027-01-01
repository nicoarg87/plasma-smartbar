// SPDX-License-Identifier: MIT
#pragma once

#include <QObject>
#include <cstdio>
#include <optional>

// Only the supervised Malvina host may emit this fixed logical-state record.
// Qt logging categories can be disabled by the desktop/user; the private
// session stream is already opened by the supervisor. No polling or new file.
class MalvinaVisibilityTrace final : public QObject {
    Q_OBJECT
public:
    explicit MalvinaVisibilityTrace(bool enabled, QObject *parent = nullptr)
        : QObject(parent), m_enabled(enabled) {}
    Q_INVOKABLE void record(bool visible) {
        if (!m_enabled || (m_previous && *m_previous == visible))
            return;
        if (std::fputs(visible ? "SmartBar MALVINA isla visible: true\n"
                              : "SmartBar MALVINA isla visible: false\n", stderr) >= 0 &&
            std::fflush(stderr) == 0)
            m_previous = visible;
    }
private:
    const bool m_enabled;
    std::optional<bool> m_previous;
};
