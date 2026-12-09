// SPDX-License-Identifier: MIT
#include <QObject>
class FixtureWrongId final : public QObject {
    Q_OBJECT
    Q_PLUGIN_METADATA(IID "org.kde.KPluginFactory" FILE "fixture_applet_wrong_id.json")
};
#include "fixture_applet_wrong_id.moc"
