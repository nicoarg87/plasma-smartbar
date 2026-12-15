// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import "../wallpaper-fade/contents/ui" as Fade

Item {
    width: 64
    height: 64
    Fade.FadeSurface {
        id: surface
        anchors.fill: parent
        assetRoot: Qt.resolvedUrl("fade-fixtures/")
        imageFillMode: Image.Stretch
    }
    TestCase {
        name: "RealWallpaperCrossfade"
        when: windowShown
        function request(theme, ms) { surface.request = JSON.stringify({theme:theme,durationMs:ms}) }
        function test_actualCrossfade() {
            request("day", 0)
            tryCompare(surface,"displayedTheme","day",3000)
            verify(!surface.transitioning)
            waitForRendering(surface)
            let frame = grabImage(surface)
            verify(frame.red(20,20)>240 && frame.blue(20,20)<15)
            request("night", 1000)
            tryVerify(function() { return surface.incomingOpacity > 0.20 && surface.incomingOpacity < 0.75 },2000)
            verify(surface.transitioning)
            compare(surface.displayedTheme,"day")
            frame = grabImage(surface)
            verify(frame.red(20,20)>20 && frame.blue(20,20)>20, "Debe existir mezcla real de ambos píxeles, no un retardo")
            tryCompare(surface,"displayedTheme","night",2500)
            verify(!surface.transitioning)
            waitForRendering(surface)
            frame = grabImage(surface)
            verify(frame.blue(20,20)>240 && frame.red(20,20)<15)
            request("sunset",30000)
            tryVerify(function() { return surface.incomingOpacity > 0 },3000)
            compare(surface.transitionMs,30000)
            verify(surface.transitioning)
            request("night",0)
            tryCompare(surface,"transitioning",false,1000)
            compare(surface.displayedTheme,"night")
            request("sunset",60001)
            wait(50)
            compare(surface.displayedTheme,"night")
            verify(!surface.transitioning)
            request("sunset",60000)
            tryVerify(function() { return surface.incomingOpacity > 0 },3000)
            compare(surface.transitionMs,60000)
            request("night",0)
            tryCompare(surface,"transitioning",false,1000)
            request("unknown",30000)
            wait(50)
            compare(surface.displayedTheme,"night")
            verify(!surface.transitioning)
            console.log("WALLPAPER_FADE_QT: real mixed pixels, 30000 ms configured, rollback and idle verified")
        }
    }
}
