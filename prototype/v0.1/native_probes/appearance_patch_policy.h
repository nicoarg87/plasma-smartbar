// SPDX-License-Identifier: MIT
#pragma once
#include <QJsonObject>
#include <QJsonValue>
#include <QColor>
#include <cmath>
#include <initializer_list>

namespace AppearancePatch {
inline bool number(const QJsonValue &v, double low, double high, bool integer = false)
{
    if (!v.isDouble()) return false;
    const double n = v.toDouble();
    return std::isfinite(n) && n >= low && n <= high && (!integer || std::floor(n) == n);
}
inline bool oneOf(const QJsonValue &v, std::initializer_list<const char *> allowed)
{
    if (!v.isString()) return false;
    for (const char *s : allowed) if (v.toString() == QLatin1String(s)) return true;
    return false;
}
inline bool validColor(const QJsonValue &v)
{
    if (!v.isString()) return false;
    const QString name = v.toString();
    if (name.size() > 64) return false;
    // Qt 6.4 introduced this spelling; retain the CMake minimum Qt 6.2.
#if QT_VERSION >= QT_VERSION_CHECK(6, 4, 0)
    return QColor::isValidColorName(name);
#else
    return QColor::isValidColor(name);
#endif
}
inline bool validOutline(const QJsonValue &v)
{
    if (!v.isObject()) return false;
    const QJsonObject outlines = v.toObject();
    if (outlines.size() != 4) return false;
    for (const char *name : {"soledad", "malvina", "tray", "grip"}) {
        const auto entry = outlines.value(QLatin1String(name));
        if (!entry.isObject()) return false;
        const auto o = entry.toObject();
        if (o.size() != 4 ||
            !oneOf(o.value("style"), {"off", "solid", "double", "dashed", "dotted"}) ||
            !number(o.value("width"), 0.5, 5) ||
            !validColor(o.value("color")) ||
            !number(o.value("opacity"), 0, 1)) return false;
    }
    return true;
}
// Only the persisted names emitted by RuntimeAppearance.js and the two explicit
// autocollapse gestures. Keep this list checked against the producer in CI.
// Ranges follow the current editor controls; never normalize stored old values.
inline bool validValue(const QString &key, const QJsonValue &value)
{
    if (key == QLatin1String("demoPanelHeight")) return number(value, 40, 120, false);
    if (key == QLatin1String("demoSoledadHeight")) return number(value, 32, 116, false);
    if (key == QLatin1String("demoMalvinaHeight")) return number(value, 32, 116, false);
    if (key == QLatin1String("demoSoledadShape")) return oneOf(value, {"rounded", "square", "leftRoundRightSquare", "leftSquareRightRound", "leftTip"});
    if (key == QLatin1String("demoMalvinaShape")) return oneOf(value, {"rounded", "square", "leftRoundRightSquare", "leftSquareRightRound", "leftTip", "capsule"});
    if (key == QLatin1String("demoMalvinaGearButtonShape")) return oneOf(value, {"square", "rounded", "circle", "capsule"});
    if (key == QLatin1String("demoMalvinaSearchButtonShape")) return oneOf(value, {"square", "rounded", "circle", "capsule"});
    if (key == QLatin1String("demoSoledadRadius")) return number(value, 0, 60, false);
    if (key == QLatin1String("demoMalvinaRadius")) return number(value, 0, 60, false);
    if (key == QLatin1String("demoSoledadMinWidth")) return number(value, 0, 420, false);
    if (key == QLatin1String("demoMalvinaWidth")) return number(value, 52, 220, false);
    if (key == QLatin1String("demoGripShape")) return oneOf(value, {"square", "rounded"});
    if (key == QLatin1String("demoTrayButtonShape")) return oneOf(value, {"square", "rounded"});
    if (key == QLatin1String("demoSoButtonFrameShape")) return oneOf(value, {"square", "rectangle", "rounded", "capsule", "oval"});
    if (key == QLatin1String("demoSoButtonWidth")) return number(value, 44, 180, false);
    if (key == QLatin1String("demoSoledadColor")) return validColor(value);
    if (key == QLatin1String("demoMalvinaColor")) return validColor(value);
    if (key == QLatin1String("demoSoledadOpacity")) return number(value, 0, 1, false);
    if (key == QLatin1String("demoMalvinaOpacity")) return number(value, 0, 1, false);
    if (key == QLatin1String("demoSoledadGradientEnabled")) return value.isBool();
    if (key == QLatin1String("demoSoledadGradientEnd")) return validColor(value);
    if (key == QLatin1String("demoSoledadGradientThird")) return validColor(value);
    if (key == QLatin1String("demoSoledadGradientColorCount")) return number(value, 2, 3, true);
    if (key == QLatin1String("demoSoledadGradientDirection")) return oneOf(value, {"topBottom", "bottomTop", "leftRight", "rightLeft"});
    if (key == QLatin1String("demoSoledadGradientSyncBreathing")) return value.isBool();
    if (key == QLatin1String("demoSoledadGradientSyncIntensity")) return value.isBool();
    if (key == QLatin1String("demoSoledadGradientBreathingEnabled")) return value.isBool();
    if (key == QLatin1String("demoSoledadGradientBreathingIntensity")) return number(value, 0, 1, false);
    if (key == QLatin1String("demoSoledadGradientBreathingSpeed")) return number(value, 0.1, 3, false);
    if (key == QLatin1String("demoMalvinaGradientEnabled")) return value.isBool();
    if (key == QLatin1String("demoMalvinaGradientEnd")) return validColor(value);
    if (key == QLatin1String("demoMalvinaGradientThird")) return validColor(value);
    if (key == QLatin1String("demoMalvinaGradientColorCount")) return number(value, 2, 3, true);
    if (key == QLatin1String("demoMalvinaGradientDirection")) return oneOf(value, {"topBottom", "bottomTop", "leftRight", "rightLeft"});
    if (key == QLatin1String("demoMalvinaGradientSyncBreathing")) return value.isBool();
    if (key == QLatin1String("demoMalvinaGradientBreathingEnabled")) return value.isBool();
    if (key == QLatin1String("demoMalvinaGradientBreathingIntensity")) return number(value, 0, 1, false);
    if (key == QLatin1String("demoMalvinaGradientBreathingSpeed")) return number(value, 0.1, 3, false);
    if (key == QLatin1String("demoOutlineConfig")) return validOutline(value);
    if (key == QLatin1String("demoTaskDisplayMode")) return oneOf(value, {"text", "both", "icon"});
    if (key == QLatin1String("demoTaskFrameShape")) return oneOf(value, {"rounded", "square", "none"});
    if (key == QLatin1String("demoTaskFrameColor")) return validColor(value);
    if (key == QLatin1String("demoTaskFrameOpacity")) return number(value, 0, 1, false);
    if (key == QLatin1String("demoTaskFrameWidth")) return number(value, 0.5, 3, false);
    if (key == QLatin1String("demoTaskActiveGlowEnabled")) return value.isBool();
    if (key == QLatin1String("demoTaskActiveDoubleBorderEnabled")) return value.isBool();
    if (key == QLatin1String("demoTrayMenuColorOverride")) return value.isBool();
    if (key == QLatin1String("demoTrayMenuColor")) return validColor(value);
    if (key == QLatin1String("demoTrayButtonColorOverride")) return value.isBool();
    if (key == QLatin1String("demoTrayButtonColor")) return validColor(value);
    if (key == QLatin1String("demoTrayButtonOpacity")) return number(value, 0, 1, false);
    if (key == QLatin1String("demoGripButtonColorOverride")) return value.isBool();
    if (key == QLatin1String("demoGripButtonColor")) return validColor(value);
    if (key == QLatin1String("demoGripButtonOpacity")) return number(value, 0, 1, false);
    if (key == QLatin1String("demoLauncherCategoryLayout")) return number(value, 0, 1, true);
    if (key == QLatin1String("demoLauncherSwitchShape")) return oneOf(value, {"capsule", "rounded", "square"});
    if (key == QLatin1String("demoLauncherSwitchColorOverride")) return value.isBool();
    if (key == QLatin1String("demoLauncherSwitchColor")) return validColor(value);
    if (key == QLatin1String("demoLauncherMaxSlots")) return number(value, 5, 20, true);
    if (key == QLatin1String("demoLauncherOpacityOverride")) return value.isBool();
    if (key == QLatin1String("demoLauncherOpacity")) return number(value, 0, 1, false);
    if (key == QLatin1String("demoLauncherIconsWithNames")) return value.isBool();
    if (key == QLatin1String("demoLauncherListMotion")) return value.isBool();
    if (key == QLatin1String("demoLauncherCarouselMotion")) return value.isBool();
    if (key == QLatin1String("demoTrayIconMotion")) return value.isBool();
    if (key == QLatin1String("demoMalvinaOptionsOpacityOverride")) return value.isBool();
    if (key == QLatin1String("demoMalvinaOptionsOpacity")) return number(value, 0, 1, false);
    if (key == QLatin1String("demoSoTextLabel")) return value.isString() && value.toString().size() <= 24;
    if (key == QLatin1String("demoSoTextColor")) return validColor(value);
    if (key == QLatin1String("demoSoTextBackground")) return validColor(value);
    if (key == QLatin1String("demoSoTextBackgroundOpacity")) return number(value, 0, 1, false);
    if (key == QLatin1String("demoSoTextFontFamily")) return value.isString() && value.toString().size() <= 40000;
    if (key == QLatin1String("demoSoTextFontSize")) return number(value, 8, 36, true);
    if (key == QLatin1String("demoSoTextBold")) return value.isBool();
    if (key == QLatin1String("demoSoTextBackgroundImage")) return value.isString() && value.toString().size() <= 40000;
    if (key == QLatin1String("demoSoClockFontFamily")) return value.isString() && value.toString().size() <= 40000;
    if (key == QLatin1String("demoSoClockFontSize")) return number(value, 9, 28, true);
    if (key == QLatin1String("demoSoClockTextColor")) return validColor(value);
    if (key == QLatin1String("demoSoActivityStyle")) return oneOf(value, {"off", "steady", "orbit", "glow", "breathe", "orbitGlow"});
    if (key == QLatin1String("demoSoActivityColor")) return validColor(value);
    if (key == QLatin1String("demoSoActivityStroke")) return number(value, 0.5, 2, false);
    if (key == QLatin1String("demoSoActivityMotion")) return value.isBool();
    if (key == QLatin1String("demoSoActivityOrbitSpeed")) return number(value, 0.1, 3, false);
    if (key == QLatin1String("demoSoActivityTrailPercent")) return number(value, 5, 85, true);
    if (key == QLatin1String("demoSoActivityTrailStyle")) return oneOf(value, {"solid", "dotted", "dashed"});
    if (key == QLatin1String("demoSoActivityGlowColor")) return validColor(value);
    if (key == QLatin1String("demoSoActivityGlowIntensity")) return number(value, 0, 1, false);
    if (key == QLatin1String("demoSoActivityGlowSpread")) return number(value, 1, 8, false);
    if (key == QLatin1String("demoSoActivityPulseSpeed")) return number(value, 0.1, 3, false);
    if (key == QLatin1String("demoSoActivityPulseDepth")) return number(value, 0, 1, false);
    if (key == QLatin1String("demoSoActivityGlowGradient")) return value.isBool();
    if (key == QLatin1String("demoSoActivityShowWhenEmpty")) return value.isBool();
    if (key == QLatin1String("demoSoActivityShowWhenOpen")) return value.isBool();
    if (key == QLatin1String("demoSoLogoMode")) return oneOf(value, {"default", "custom", "text"});
    if (key == QLatin1String("demoSoLogoPath")) return value.isString() && value.toString().size() <= 40000;
    if (key == QLatin1String("demoSoLogoShape")) return oneOf(value, {"square", "circle", "diamond", "heart", "star"});
    if (key == QLatin1String("demoSoLogoFitMode")) return oneOf(value, {"fit", "crop", "stretch"});
    if (key == QLatin1String("demoSoLogoZoom")) return number(value, 1, 4, false);
    if (key == QLatin1String("demoSoLogoPanX")) return number(value, -1, 1, false);
    if (key == QLatin1String("demoSoLogoPanY")) return number(value, -1, 1, false);
    if (key == QLatin1String("demoSoLogoAnimate")) return value.isBool();
    if (key == QLatin1String("demoSoLogoRotation")) return number(value, -180, 180, false);
    if (key == QLatin1String("demoTaskCloseMode")) return oneOf(value, {"both", "preview", "chip"});
    if (key == QLatin1String("demoTaskAudioIndicatorEnabled")) return value.isBool();
    if (key == QLatin1String("demoTaskAudioMuteEnabled")) return value.isBool();
    if (key == QLatin1String("demoTaskAudioVolumeEnabled")) return value.isBool();
    if (key == QLatin1String("demoBackgroundColor")) return validColor(value);
    if (key == QLatin1String("demoBackgroundOpacity")) return number(value, 0, 1, false);
    if (key == QLatin1String("demoShowBackground")) return value.isBool();
    if (key == QLatin1String("demoAutoCollapseSO")) return value.isBool();
    if (key == QLatin1String("demoAutoCollapseTray")) return value.isBool();
    if (key == QLatin1String("demoAutoReturnRight")) return value.isBool();
    if (key == QLatin1String("demoSoLeftClickOpensLauncher")) return value.isBool();
    return false;
}
inline bool validPatch(const QJsonObject &patch)
{
    if (patch.isEmpty() || patch.size() > 113) return false;
    for (auto it = patch.constBegin(); it != patch.constEnd(); ++it)
        if (!validValue(it.key(), it.value())) return false;
    return true;
}
} // namespace AppearancePatch
