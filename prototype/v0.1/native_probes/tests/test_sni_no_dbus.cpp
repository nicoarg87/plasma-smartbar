// SPDX-License-Identifier: MIT
#include "../status_notifier_bridge.h"
#include <QCoreApplication>
int main(int argc, char **argv) {
    QCoreApplication app(argc, argv);
    StatusNotifierBridge bridge(true);
    QCoreApplication::processEvents();
    return !bridge.enabled() && !bridge.available() && bridge.entries().isEmpty() &&
        bridge.detectionState() == QStringLiteral("dependency_missing") && !bridge.requestRecovery() ? 0 : 1;
}
