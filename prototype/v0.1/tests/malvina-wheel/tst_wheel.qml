// SPDX-License-Identifier: MIT
import QtQuick
import QtTest
import "../../package/contents/ui" as UI

Item {
    id: root
    width: 760; height: 520
    UI.MalvinaSearch {
        id: search
        x: 24; y: 20
        width: implicitWidth; height: implicitHeight
        optionsViewportWidthOverride: root.width
        webFirst: false
        webOrder: "duck,google,yahoo"
        aiOrder: "chatgpt,claude,gemini"
        webGoogleEnabled: false
        extraMail: '[{"id":"mail-1","name":"Correo A","url":"https://example.org/mail","enabled":true},{"id":"mail-2","name":"Correo B","url":"https://example.com/mail","enabled":false},{"id":"mail-3","name":"Correo C","url":"https://example.net/mail","enabled":true}]'
    }
    SignalSpy { id: opens; target: search; signalName: "requestOpenUrl" }
    SignalSpy { id: orders; target: search; signalName: "requestOrderChange" }
    SignalSpy { id: mailOrders; target: search; signalName: "requestMailListChange" }
    TestCase {
        name: "MalvinaWheel"
        when: windowShown
        function init() {
            search.closeSearch()
            search.webFirst=false
            search.extraAi="[]"
            search.extraMail='[{"id":"mail-1","name":"Correo A","url":"https://example.org/mail","enabled":true},{"id":"mail-2","name":"Correo B","url":"https://example.com/mail","enabled":false},{"id":"mail-3","name":"Correo C","url":"https://example.net/mail","enabled":true}]'
            search.queryText="texto local"
            search.focusSearch()
            tryCompare(search,"optionsRegionVisible",true)
            wait(100)
            opens.clear(); orders.clear(); mailOrders.clear()
            compare(search.visibleSection,2)
        }
        function cleanup() { search.closeSearch(); wait(120) }
        function track(d,xDelta,modifiers) {
            mouseWheel(root, search.x+search.optionsRegionX+32,
                       search.y+search.optionsRegionY+28, xDelta || 0,d,
                       Qt.NoButton, modifiers || Qt.NoModifier)
        }
        function provider(d,x) {
            mouseWheel(root, search.x+search.optionsRegionX+(x || 32),
                       search.y+search.optionsRegionY+8+44+4+
                          (search.visibleSection===3?22:0)+15,
                       0,d,Qt.NoButton)
        }
        function noDispatch() {
            compare(opens.count,0); compare(orders.count,0); compare(mailOrders.count,0)
            compare(search.queryText,"texto local")
            compare(search.optionsRegionVisible,true)
        }
        function test_categories() {
            track(-120); tryCompare(search,"visibleSection",1)
            track(-120); tryCompare(search,"visibleSection",3)
            track(-120); tryCompare(search,"visibleSection",2)
            track(120); tryCompare(search,"visibleSection",3)
            track(240); tryCompare(search,"visibleSection",2)
            track(0,120); compare(search.visibleSection,2)
            track(-120,0,Qt.ControlModifier); compare(search.visibleSection,2)
            noDispatch()
        }
        function test_provider() {
            provider(-120); tryCompare(search,"aiIndex",1)
            provider(-120); tryCompare(search,"aiIndex",2)
            provider(-120); tryCompare(search,"aiIndex",0)
            provider(120); tryCompare(search,"aiIndex",2)
            track(-120); tryCompare(search,"visibleSection",1)
            // Google deshabilitado: la rueda pasa de Duck a Yahoo.
            provider(-120); tryCompare(search,"webIndex",2)
            provider(-120); tryCompare(search,"webIndex",0)
            track(-120); tryCompare(search,"visibleSection",3)
            provider(-120); tryCompare(search,"mailIndex",2)
            provider(120); tryCompare(search,"mailIndex",0)
            noDispatch()
            keyClick(Qt.Key_Return)
            tryCompare(opens,"count",1)
            compare(opens.signalArguments[0][0],"https://example.org/mail")
            compare(search.queryText,"texto local")
        }
        function test_fractional_and_focus() {
            track(-60); compare(search.visibleSection,2)
            track(-60); tryCompare(search,"visibleSection",1)
            provider(-60); compare(search.webIndex,0)
            provider(-60); tryCompare(search,"webIndex",2)
            noDispatch()
            keyClick(Qt.Key_Tab); tryCompare(search,"navigationSection",1)
            keyClick(Qt.Key_Right); tryCompare(search,"navigationIndex",0)
            provider(-120); tryCompare(search,"webIndex",2)
            compare(search.navigationSection,0)
            noDispatch()
        }
        function test_empty_mail_and_click() {
            search.extraMail="[]"
            track(120); tryCompare(search,"visibleSection",3)
            compare(search.mailIndex,-1)
            keyClick(Qt.Key_Return); compare(opens.count,0)
            track(-120); tryCompare(search,"visibleSection",2)
            // La rueda no roba clic ni modifica el orden.
            mouseClick(root,search.x+search.optionsRegionX+32,
                         search.y+search.optionsRegionY+28,Qt.LeftButton)
            tryCompare(search,"visibleSection",2)
            noDispatch()
        }
    }
}
