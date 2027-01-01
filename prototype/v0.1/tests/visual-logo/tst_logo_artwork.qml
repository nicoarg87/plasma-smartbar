// SPDX-License-Identifier: MIT
// Compare actual Qt Quick Effects output against the exact pre-change source.
import QtQuick
import QtTest
import "current" as Current
import "reference" as Reference

Item {
    id: root
    width: 420; height: 160
    property int artWidth: 88
    property int artHeight: 46
    property string shape: "square"
    property string fit: "fit"
    property real artZoom: 1
    property real minimumArtZoom: 1
    property real artPanX: 0
    property real artPanY: 0
    property real artRotation: 0
    property bool underfill: false
    property bool animated: false
    property bool allowAnimation: false
    property bool cacheBundled: true
    property int decodedLimit: 0
    property real artOpacity: 1
    property real artOffset: 0
    property url artUrl: Qt.resolvedUrl("rgba.png")

    Rectangle {
        id: actualBox
        x: root.artOffset; y: root.artOffset
        width: root.artWidth; height: root.artHeight
        color: "#25354b"
        Current.LogoArtwork {
            id: actual
            anchors.fill: parent
            cacheBundledAnimation: root.cacheBundled
            imageUrl: root.artUrl
            cropShape: root.shape
            fitMode: root.fit
            zoom: root.artZoom
            minimumZoom: root.minimumArtZoom
            allowUnderfillPan: root.underfill
            panX: root.artPanX; panY: root.artPanY
            imageRotation: root.artRotation
            animateGif: root.animated
            animationAllowed: root.allowAnimation
            maximumDecodedSize: root.decodedLimit
            opacity: root.artOpacity
        }
    }
    Rectangle {
        id: referenceBox
        x: 160 + root.artOffset; y: root.artOffset
        width: root.artWidth; height: root.artHeight
        color: actualBox.color
        Reference.LogoArtwork {
            id: reference
            anchors.fill: parent
            imageUrl: root.artUrl
            cropShape: root.shape
            fitMode: root.fit
            zoom: root.artZoom
            minimumZoom: root.minimumArtZoom
            allowUnderfillPan: root.underfill
            panX: root.artPanX; panY: root.artPanY
            imageRotation: root.artRotation
            animateGif: root.animated
            animationAllowed: root.allowAnimation
            maximumDecodedSize: root.decodedLimit
            opacity: root.artOpacity
        }
    }
    TestCase {
        name: "LogoArtworkRhi"
        when: windowShown
        property int compared: 0
        property var mismatches: []
        function initTestCase() {
            tryVerify(function() { return actual.GraphicsInfo.api === GraphicsInfo.OpenGL })
            console.log("LOGO_RHI_BACKEND api=OpenGL")
        }
        function resetArt() {
            root.shape="square"; root.fit="fit"; root.artZoom=1
            root.minimumArtZoom=1; root.artPanX=0; root.artPanY=0
            root.artRotation=0; root.underfill=false; root.artOpacity=1
            root.artWidth=88; root.artHeight=46; root.decodedLimit=0; root.artOffset=0
            root.animated=false; root.allowAnimation=false
        }
        property int noMaskCases: 0
        function checkRoute() {
            let masked=root.shape!=="square"
            let detached=!masked && (actual.Screen.devicePixelRatio===1 || actual.Screen.devicePixelRatio===2)
            compare(actual.detachedMask,detached)
            let mask=findChild(actual,"logoMaskTexture")
            let rendered=findChild(actual,"logoRenderedSource")
            let compositor=findChild(actual,"logoCompositor")
            verify(mask!==null && rendered!==null && compositor!==null)
            compare(mask.sourceItem!==null,!detached)
            compare(mask.live,!detached)
            verify(rendered.sourceItem!==null && rendered.live)
            compare(rendered.recursive,false)
            compare(compositor.source,rendered)
            compare(compositor.maskEnabled,masked)
            compare(compositor.maskSource!==null,!detached)
            return detached
        }
        function comparePixels(label) {
            tryCompare(actual,"ready",true)
            tryCompare(reference,"ready",true)
            wait(140)
            let a=grabImage(actualBox), b=grabImage(referenceBox)
            compare(a.width,b.width); compare(a.height,b.height)
            // The reference must not be blank: check every pixel, not merely corners.
            let painted=false
            for(let y=0;y<b.height && !painted;y++)
                for(let x=0;x<b.width && !painted;x++)
                    painted=!Qt.colorEqual(b.pixel(x,y),referenceBox.color)
            verify(painted,"reference blank: "+label)
            if(!a.equals(b)) {
                let changes=0, maxDelta=0
                for(let y=0;y<b.height;y++)
                    for(let x=0;x<b.width;x++) {
                        let delta=Math.max(Math.abs(a.red(x,y)-b.red(x,y)),
                            Math.abs(a.green(x,y)-b.green(x,y)),
                            Math.abs(a.blue(x,y)-b.blue(x,y)),
                            Math.abs(a.alpha(x,y)-b.alpha(x,y)))
                        if(delta>0) changes++
                        maxDelta=Math.max(maxDelta,delta)
                    }
                mismatches.push(label+" different="+changes+" maxChannelDelta="+maxDelta)
            }
            if(checkRoute()) noMaskCases++
            compared++
        }
        function test_static_matrix() {
            resetArt(); compared=0; noMaskCases=0; mismatches=[]
            for(const file of ["rgba.png","opaque.png"]) {
                root.artUrl=Qt.resolvedUrl(file)
                for(const form of ["square","circle","rounded","capsule","oval","diamond","heart","star","square"]) {
                    root.shape=form
                    for(const mode of ["fit","crop","stretch"]) {
                        root.fit=mode
                        root.artZoom=1; root.artPanX=0; root.artPanY=0
                        root.artRotation=0; root.artOpacity=1; root.decodedLimit=0
                        comparePixels(file+" "+form+" "+mode)
                    }
                }
                root.shape="square"; root.artWidth=77; root.artHeight=29
                root.artZoom=1; root.artOpacity=1; root.artRotation=0
                for(const mode of ["fit","crop","stretch"]) {
                    root.fit=mode; root.artOffset=0
                    comparePixels(file+" odd "+mode)
                    root.artOffset=.5
                    comparePixels(file+" odd fractional placement "+mode)
                }
                root.artOffset=0
                root.shape="square"; root.fit="crop"; root.artZoom=1.45
                root.artPanX=.5; root.artPanY=-.35; root.artRotation=25
                root.artOpacity=.6; root.artWidth=76; root.artHeight=29
                comparePixels(file+" rotated zoom opacity")
                root.artRotation=-15; root.minimumArtZoom=.5; root.artZoom=.75
                root.underfill=true; root.decodedLimit=24; root.fit="fit"
                comparePixels(file+" underfill pan decoded")
                resetArt()
            }
            compare(compared,70)
            console.log("LOGO_STATIC_PIXEL_MATRIX cases="+compared+" mismatch="+mismatches.length+" without_mask="+noMaskCases+" dpr="+actual.Screen.devicePixelRatio)
            verify(mismatches.length===0,mismatches.join("\n"))
        }
        function test_each_gif_frame() {
            resetArt(); compared=0; noMaskCases=0; mismatches=[]
            root.animated=true; root.allowAnimation=false
            root.artUrl=Qt.resolvedUrl("current/assets/so-tropical.gif"); root.fit="crop"
            tryCompare(actual,"ready",true); tryCompare(reference,"ready",true)
            let a=findChild(actual,"logoAnimatedSource"), b=findChild(reference,"logoAnimatedSource")
            verify(a.frameCount>1); compare(a.frameCount,b.frameCount)
            compare(a.cache,true); compare(b.cache,false)
            for(const form of ["square","capsule"]) {
                root.shape=form
                for(let frame=0;frame<a.frameCount;frame++) {
                    a.currentFrame=frame; b.currentFrame=frame
                    tryCompare(a,"currentFrame",frame); tryCompare(b,"currentFrame",frame)
                    comparePixels("GIF "+form+" frame "+frame)
                }
            }
            compare(compared,a.frameCount*2)
            console.log("LOGO_ALL_GIF_FRAMES cases="+compared+" mismatch="+mismatches.length)
            verify(mismatches.length===0,mismatches.join("\n"))
        }
        function test_cache_scope() {
            resetArt()
            root.cacheBundled=true; root.animated=true
            root.artUrl=Qt.resolvedUrl("current/assets/so-tropical.gif")
            tryCompare(actual,"ready",true)
            let a=findChild(actual,"logoAnimatedSource")
            tryCompare(a,"cache",true)
            root.allowAnimation=true
            tryCompare(a,"playing",true)
            let first=a.currentFrame
            tryVerify(function(){return a.currentFrame!==first},5000)
            root.cacheBundled=false
            tryCompare(a,"cache",false)
            compare(findChild(actual,"logoAnimatedSource"),a)
            compare(a.playing,true)
            root.allowAnimation=false
            root.artUrl=Qt.resolvedUrl("so-tropical.gif")
            root.cacheBundled=true
            tryCompare(actual,"ready",true)
            tryCompare(a,"cache",false)
            root.allowAnimation=true
            tryCompare(a,"playing",true)
            let later=a.currentFrame
            tryVerify(function(){return a.currentFrame!==later},5000)
            root.allowAnimation=false
            console.log("LOGO_GIF_CACHE_SCOPE=opt_in_exact_bundle_only custom_uncached playback_preserved")
        }
        function test_gif_and_transitions() {
            resetArt(); compared=0; noMaskCases=0; mismatches=[]
            root.animated=true; root.allowAnimation=false
            root.artUrl=Qt.resolvedUrl("current/assets/so-tropical.gif")
            root.fit="crop"
            for(const form of ["square","circle","square","capsule","square"]){
                root.shape=form
                comparePixels("paused GIF "+form)
            }
            compare(compared,5)
            console.log("LOGO_GIF_PIXELS cases="+compared+" mismatch="+mismatches.length+" without_mask="+noMaskCases)
            verify(mismatches.length===0,mismatches.join("\n"))
            let gif=findChild(actual,"logoAnimatedSource")
            verify(gif!==null); verify(gif.frameCount>1); compare(gif.playing,false)
            root.allowAnimation=true
            tryCompare(gif,"playing",true)
            let first=gif.currentFrame
            tryVerify(function(){return gif.currentFrame!==first},5000,"GIF did not advance")
            root.shape="heart"
            tryVerify(function(){return findChild(actual,"logoMaskTexture").sourceItem!==null})
            checkRoute()
            compare(findChild(actual,"logoAnimatedSource"),gif)
            compare(gif.playing,true)
            root.shape="square"
            tryCompare(actual,"detachedMask",actual.Screen.devicePixelRatio===1 || actual.Screen.devicePixelRatio===2)
            checkRoute()
            compare(findChild(actual,"logoAnimatedSource"),gif)
            compare(gif.playing,true)
            let later=gif.currentFrame
            tryVerify(function(){return gif.currentFrame!==later},5000,"GIF did not advance after transition")
            root.allowAnimation=false
            tryCompare(gif,"playing",false)
            console.log("LOGO_GIF_SWITCH retained_instance=true playback_preserved=true mask_route_checked=true")
        }
    }
}
