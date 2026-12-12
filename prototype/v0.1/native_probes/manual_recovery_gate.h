// SPDX-License-Identifier: MIT
#pragma once
#include <QElapsedTimer>

// Per-provider throttle for explicit recovery only. Ordinary observation is
// independent; no timer, queued retries or service restarts are created here.
class ManualRecoveryGate final {
public:
    bool accept(bool detectionError, bool occupied) {
        if (!detectionError || occupied) return false;
        if (m_last.isValid() && m_last.elapsed() < 5000) return false;
        m_last.start();
        return true;
    }
private:
    QElapsedTimer m_last;
};
