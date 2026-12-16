// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import "current" as Current

Item {
    width: 120
    height: 100
    QtObject {
        id: settings
        property string logoMode: "image"
        property string selectedImage: ""
        property string defaultImage: ""
        property string soTextBackgroundImage: ""
        property string paletteFeedback: ""
        property var sampledColors: []
        property string sampledSource: ""
        property string soledadColor: ""
        property string soledadGradientEnd: ""
        property string soledadGradientThird: ""
        property int soledadGradientColorCount: 0
        property bool soledadGradientEnabled: false
        function resetSampledColors() { sampledColors = []; sampledSource = "" }
    }
    Current.SoledadPaletteSampler {
        id: sampler
        settingsTarget: settings
        appearanceTargetIndex: 0
    }
    TestCase {
        name: "PaletteSamplerLifecycle"
        when: windowShown
        function test_release_after_requests() {
            const first = Qt.resolvedUrl("sample.ppm").toString()
            const second = Qt.resolvedUrl("second.ppm").toString()
            const missing = Qt.resolvedUrl("missing.ppm").toString()
            tryVerify(function() { return sampler.available })
            settings.selectedImage = first
            sampler.suggestFromImage("island")
            tryVerify(function() { return !sampler.pending && settings.sampledSource === first }, 6000)
            compare(settings.soledadColor, "#408bcc")
            compare(sampler.requestedUrl, "")
            verify(!sampler.isImageLoaded(first))
            settings.selectedImage = first
            sampler.suggestFromImage("island")
            settings.selectedImage = second
            sampler.suggestFromImage("island")
            tryVerify(function() { return !sampler.pending && settings.sampledSource === second }, 6000)
            compare(settings.soledadColor, "#34a464")
            verify(!sampler.isImageLoaded(first))
            verify(!sampler.isImageLoaded(second))
            settings.selectedImage = first
            sampler.suggestFromImage("island")
            settings.selectedImage = ""
            sampler.suggestFromImage("island")
            compare(sampler.pending, false)
            compare(sampler.requestedUrl, "")
            verify(!sampler.isImageLoaded(first))
            settings.selectedImage = missing
            sampler.suggestFromImage("island")
            tryVerify(function() { return !sampler.pending }, 6000)
            compare(sampler.requestedUrl, "")
            verify(!sampler.isImageLoaded(missing))
            settings.selectedImage = first
            sampler.suggestFromImage("island")
            tryVerify(function() { return !sampler.pending && settings.sampledSource === first }, 6000)
            compare(settings.soledadColor, "#408bcc")
            verify(!sampler.isImageLoaded(first))
            console.log("PALETTE_SAMPLER_QT release=pass replace=pass empty=pass timeout=pass retry=pass")
        }
    }
}
