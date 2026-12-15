// SPDX-License-Identifier: MIT
#include "../native_battery_indicator.h"
#include <QGuiApplication>
#include <QDebug>
#include <limits>
int main(int argc, char **argv) {
    QGuiApplication app(argc, argv);
    QString state;
    QVariantMap values{{"IsPresent", true}, {"Type", 2u}, {"Percentage", 52.0}, {"State", 2u}};
    const auto valid = NativeBatteryIndicator::observe(values, state);
    if (state != "present" || valid.size() != 1) return 1;
    const auto entry = valid.first().toMap();
    if (entry.value("itemId").toString() != "org.kde.plasma.battery" ||
        entry.value("provider").toString() != "native-applet" ||
        entry.value("objectPath").toString() != "/" ||
        !entry.value("title").toString().contains("52 %") ||
        !entry.value("title").toString().contains("descargando") ||
        entry.value("iconSource").toString().isEmpty()) return 2;
    values["State"] = 1u;
    const auto charging = NativeBatteryIndicator::observe(values, state);
    if (charging.size() != 1 || !charging.first().toMap().value("title").toString().contains("cargando")) return 3;
    values["IsPresent"] = false;
    if (!NativeBatteryIndicator::observe(values,state).isEmpty() || state != "absent") return 4;
    values["IsPresent"] = QStringLiteral("true");
    if (!NativeBatteryIndicator::observe(values,state).isEmpty() || state != "detection_error") return 5;
    values["IsPresent"] = true;
    values["Type"] = 3u;
    if (!NativeBatteryIndicator::observe(values,state).isEmpty() || state != "not_battery") return 6;
    values["Type"] = 2u;
    values["Percentage"] = 101.0;
    if (!NativeBatteryIndicator::observe(values,state).isEmpty() || state != "detection_error") return 7;
    values["Percentage"] = std::numeric_limits<double>::quiet_NaN();
    if (!NativeBatteryIndicator::observe(values,state).isEmpty() || state != "detection_error") return 8;
    values["Percentage"] = 0.0;
    if (NativeBatteryIndicator::observe(values,state).size() != 1 || state != "present") return 9;
    values["Percentage"] = 100.0;
    values["State"] = 4u;
    if (NativeBatteryIndicator::observe(values,state).size() != 1 || state != "present") return 10;
    values.remove("State");
    if (!NativeBatteryIndicator::observe(values,state).isEmpty() || state != "detection_error") return 11;
    NativeBatteryIndicator disabled(false);
    if (!disabled.entries().isEmpty() || disabled.openSettings()) return 12;
    qInfo() << "BATTERY_OBSERVATION: valid, charging, absent, invalid, UPS, zero, full, disabled verified";
    return 0;
}
