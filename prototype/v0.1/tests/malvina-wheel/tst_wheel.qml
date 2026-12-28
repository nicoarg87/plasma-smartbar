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
            search.webGoogleEnabled=true
            search.webDuckEnabled=true
            search.webYahooEnabled=true
            search.hiddenWeb=""
            search.hiddenAi=""
            search.extraAi="[]"
            search.extraMail='[{"id":"mail-1","name":"Correo A","url":"https://example.org/mail","enabled":true},{"id":"mail-2","name":"Correo B","url":"https://example.com/mail","enabled":false},{"id":"mail-3","name":"Correo C","url":"https://example.net/mail","enabled":true}]'
            search.queryText="texto local"
            search.focusSearch()
            tryCompare(search,"optionsRegionVisible",true)
            wait(100)
            opens.clear(); orders.clear(); mailOrders.clear()
            compare(search.visibleSection,2)
            compare(search.aiIndex,0)
        }
        function cleanup() { search.closeSearch(); wait(120) }
        function xAt(x) { return search.x+search.optionsRegionX+x }
        function yAt(y) { return search.y+search.optionsRegionY+y }
        function wheel(d,y,xDelta,modifiers) {
            mouseWheel(root,xAt(32),yAt(y || 28),xDelta || 0,d,
                       Qt.NoButton, modifiers || Qt.NoModifier)
        }
        function candidate(section,index) {
            tryCompare(search,"navigationSection",section)
            tryCompare(search,"navigationIndex",index)
            compare(search.visibleSection,section)
        }
        function noDispatch() {
            compare(opens.count,0); compare(orders.count,0); compare(mailOrders.count,0)
            compare(search.queryText,"texto local")
            compare(search.optionsRegionVisible,true)
        }
        function test_continuous_tabs() {
            // Puntero quieto sobre IA: no salta a Web hasta terminar IA.
            wheel(-120); candidate(2,1)
            wheel(-120); candidate(2,2)
            wheel(-120); candidate(1,0)
            wheel(-120); candidate(1,1)
            wheel(-120); candidate(1,2)
            wheel(-120); candidate(3,0)
            wheel(-120); candidate(3,2)
            wheel(-120); candidate(2,0)
            wheel(120); candidate(3,2)
            wheel(240); candidate(1,2)
            wheel(0,28,120); candidate(1,2)
            wheel(-120,28,0,Qt.ControlModifier); candidate(1,2)
            noDispatch()
            compare(search.currentSection,2)
            compare(search.aiIndex,0)
            // Confirmar en una pestaña distinta de la actualmente resaltada.
            mouseClick(root,xAt(32),yAt(28),Qt.MiddleButton)
            tryCompare(search,"navigationSection",0)
            compare(search.currentSection,1)
            compare(search.webIndex,2)
            noDispatch()
            keyClick(Qt.Key_Return)
            tryCompare(opens,"count",1)
            verify(opens.signalArguments[0][0].includes("yahoo"))
        }
        function test_continuous_providers() {
            // Puntero sin mover sobre primera fila: mismo recorrido.
            search.webGoogleEnabled=false
            wheel(-120,71); candidate(2,1)
            wheel(-120,71); candidate(2,2)
            wheel(-120,71); candidate(1,0)
            wheel(-120,71); candidate(1,2)
            wheel(-120,71); candidate(3,0)
            wheel(-120,71); candidate(3,2)
            noDispatch()
            // Clic central en la misma zona (aviso/ficha según layout).
            mouseClick(root,xAt(32),yAt(71),Qt.MiddleButton)
            tryCompare(search,"navigationSection",0)
            compare(search.currentSection,3)
            compare(search.mailIndex,2)
            noDispatch()
            keyClick(Qt.Key_Return)
            tryCompare(opens,"count",1)
            compare(opens.signalArguments[0][0],"https://example.net/mail")
            compare(search.queryText,"texto local")
        }
        function test_fractional_and_focus() {
            wheel(-60); compare(search.navigationSection,0)
            wheel(-60,71); candidate(2,1)
            wheel(-120,71); candidate(2,2)
            keyClick(Qt.Key_Right); candidate(2,0)
            wheel(120); candidate(3,2)
            noDispatch()
            // Clic central también en el padding superior.
            mouseClick(root,xAt(32),yAt(3),Qt.MiddleButton)
            tryCompare(search,"navigationSection",0)
            compare(search.currentSection,3)
            compare(search.mailIndex,2)
            noDispatch()
            keyClick(Qt.Key_Tab); candidate(3,2)
            keyClick(Qt.Key_Space); tryCompare(search,"navigationSection",0)
            noDispatch()
        }
        function test_empty_and_left_click() {
            search.extraMail="[]"
            search.hiddenWeb="duck,google,yahoo"
            wheel(120); candidate(2,2)
            wheel(-120); candidate(2,0)
            noDispatch()
            // Clic izquierdo conserva selección directa de pestañas incluso vacías.
            mouseClick(root,xAt(search.optionsRegionWidth/3+32),yAt(28),Qt.LeftButton)
            tryCompare(search,"currentSection",1)
            compare(search.visibleSection,1)
            compare(search.webIndex,-1)
            keyClick(Qt.Key_Return); compare(opens.count,0)
            wheel(-120); candidate(2,0)
            mouseClick(root,xAt(32),yAt(28),Qt.MiddleButton)
            tryCompare(search,"navigationSection",0)
            compare(search.currentSection,2)
            noDispatch()
        }
        function test_local_scope_and_reopen() {
            mouseMove(root,xAt(32),yAt(3))
            wheel(-120,3); candidate(2,1)
            // Rueda fuera del menú no navega ni confirma.
            mouseWheel(root,root.width-8,root.height-8,0,-120,Qt.NoButton,Qt.NoModifier)
            candidate(2,1)
            wheel(-60,71); candidate(2,1)
            search.closeSearch()
            wait(150)
            search.focusSearch()
            tryCompare(search,"optionsRegionVisible",true)
            wait(100)
            wheel(-60,28); compare(search.navigationSection,0)
            wheel(-60,28); candidate(2,1)
            mouseClick(root,xAt(32),yAt(3),Qt.MiddleButton)
            tryCompare(search,"navigationSection",0)
            compare(search.aiIndex,1)
            noDispatch()
        }
        function test_middle_two_clicks() {
            function middle(x,y) { mouseClick(root,xAt(x),yAt(y),Qt.MiddleButton) }
            // A longer physical press, moving over the same menu, confirms
            // exactly once on release; never opens from the first click.
            wheel(-120); candidate(2,1)
            mousePress(root,xAt(32),yAt(28),Qt.MiddleButton)
            wait(900)
            mouseMove(root,xAt(85),yAt(28))
            candidate(2,1); noDispatch()
            mouseRelease(root,xAt(85),yAt(28),Qt.MiddleButton)
            tryCompare(search,"navigationSection",0); compare(search.aiIndex,1)
            noDispatch()
            middle(32,71); tryCompare(opens,"count",1)
            compare(opens.signalArguments[0][0],"https://claude.ai/new")
            // Consumed: a third click does not open again.
            middle(32,28); compare(opens.count,1)
            opens.clear()
            // Selecting a new candidate overrides the confirmation token.
            wheel(-240); candidate(1,0)
            middle(32,28); noDispatch()
            middle(32,28); tryCompare(opens,"count",1)
            verify(opens.signalArguments[0][0].includes("duckduckgo"))
            opens.clear()
            wheel(-360); candidate(3,0)
            middle(32,3); noDispatch()
            middle(32,3); tryCompare(opens,"count",1)
            compare(opens.signalArguments[0][0],"https://example.org/mail")
            compare(search.queryText,"texto local")
        }
        function test_middle_cancel_and_reset() {
            wheel(-120); candidate(2,1)
            mousePress(root,xAt(32),yAt(28),Qt.MiddleButton)
            mouseMove(root,root.width-5,root.height-5)
            mouseRelease(root,root.width-5,root.height-5,Qt.MiddleButton)
            candidate(2,1); noDispatch()
            mouseClick(root,xAt(32),yAt(28),Qt.MiddleButton)
            tryCompare(search,"navigationSection",0); noDispatch()
            search.closeSearch(); wait(150); search.focusSearch()
            tryCompare(search,"optionsRegionVisible",true); wait(100)
            mouseClick(root,xAt(32),yAt(28),Qt.MiddleButton)
            noDispatch() // previous confirmation cannot carry over
            mouseClick(root,xAt(32),yAt(28),Qt.MiddleButton)
            tryCompare(opens,"count",1)
            compare(opens.signalArguments[0][0],"https://chatgpt.com/")
        }
        function test_reordered() {
            search.webFirst=true
            search.selectCategory(1)
            wheel(-360); candidate(2,0)
            wheel(120); candidate(1,2)
            noDispatch()
            // Cambio de selección por Enter conserva confirmación y despacho único.
            keyClick(Qt.Key_Return)
            tryCompare(opens,"count",1)
            compare(search.currentSection,1)
            compare(search.webIndex,2)
        }
    }
}
