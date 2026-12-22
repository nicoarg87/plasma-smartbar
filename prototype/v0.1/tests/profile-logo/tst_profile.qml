// SPDX-License-Identifier: MIT
// Isolated Qt Quick fixture; never loaded by SmartBar.
import QtQuick
import QtTest
import "Scenario.js" as Scenario

Rectangle {
    id: root
    width: 220; height: 100
    color: "#25354b"
    property bool running: false
    readonly property bool isLogo: Scenario.mode.includes("logo-")
    readonly property bool playing: Scenario.mode.endsWith("-playing") || Scenario.mode === "decode-only"
    property int frameChanges: 0
    property var animation: null
    Rectangle {
        id: box
        x: 20; y: 20; width: 88; height: 46
        color: root.color; clip: true
        Loader {
            id: artwork
            anchors.fill: parent
            sourceComponent: root.isLogo ? (Scenario.mode.startsWith("ref-") ? referenceLogo : logo) : bare
        }
    }
    Component {
        id: bare
        AnimatedImage {
            source: Qt.resolvedUrl("so-tropical.gif")
            cache: false
            playing: root.running && root.playing
            visible: Scenario.mode !== "decode-only"
            fillMode: Image.PreserveAspectCrop
            smooth: true
        }
    }
    Component {
        id: logo
        LogoArtwork {
            imageUrl: Qt.resolvedUrl("so-tropical.gif")
            animateGif: true
            animationAllowed: root.running && root.playing
            cropShape: Scenario.mode.includes("capsule") ? "capsule" : "square"
            fitMode: "crop"
        }
    }
    Component {
        id: referenceLogo
        ReferenceLogo {
            imageUrl: Qt.resolvedUrl("so-tropical.gif")
            animateGif: true
            animationAllowed: root.running && root.playing
            cropShape: Scenario.mode.includes("capsule") ? "capsule" : "square"
            fitMode: "crop"
        }
    }
    Connections {
        target: root.animation
        function onCurrentFrameChanged() { root.frameChanges++ }
    }
    TestCase {
        name: "LogoProfile"
        when: windowShown
        function test_measure() {
            tryVerify(function() { return artwork.item && artwork.item.GraphicsInfo.api === GraphicsInfo.OpenGL })
            root.animation = root.isLogo ? findChild(artwork.item, "logoAnimatedSource") : artwork.item
            verify(root.animation !== null)
            tryCompare(root.animation, "status", Image.Ready)
            verify(root.animation.frameCount > 1, "GIF must be animated")
            root.running = true
            compare(root.animation.playing, root.playing)
            wait(1500)
            // Proof of visible or suppressed output before measuring; no readbacks during sampling.
            let shot = grabImage(box), painted = false
            for(let y=0; y<shot.height && !painted; y++)
                for(let x=0; x<shot.width && !painted; x++)
                    painted = !Qt.colorEqual(shot.pixel(x,y), box.color)
            compare(painted, Scenario.mode !== "decode-only")
            root.frameChanges = 0
            console.log("SMARTBAR_PROFILE_BEGIN " + JSON.stringify({
                mode: Scenario.mode, frames: root.animation.frameCount,
                width: root.animation.sourceSize.width, height: root.animation.sourceSize.height,
                dpr: artwork.item.Screen.devicePixelRatio, backend: "OpenGL"
            }))
            wait(6000)
            const changes = root.frameChanges
            console.log("SMARTBAR_PROFILE_DONE " + JSON.stringify({changes: changes}))
            // Keep the exact PID alive for the final procfs snapshot.
            wait(500)
            verify(root.playing ? changes > 0 : changes === 0, "frame activity mismatch")
        }
    }
}
