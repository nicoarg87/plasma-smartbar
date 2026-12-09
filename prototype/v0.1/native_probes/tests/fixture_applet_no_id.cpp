// SPDX-License-Identifier: MIT
#include <QObject>
class FixtureNoId final : public QObject {
    Q_OBJECT
    Q_PLUGIN_METADATA(IID "org.kde.KPluginFactory" FILE "fixture_applet_no_id.json")
};
#include "fixture_applet_no_id.moc"
