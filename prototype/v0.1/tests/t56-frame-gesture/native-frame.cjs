// SPDX-License-Identifier: MIT
// Isolated T56 SSD adapter boundary. No native event subscription.
// Facts describe the owner of the ORIGINAL press, not the currently focused window.
"use strict";
const { createGesture } = require("./gesture.cjs");
const pass = Object.freeze({ consume: false });

function createNativeFrameGesture(policy, adapter) {
    if (!adapter || ["snapshot", "claim", "activate", "end"].some(name =>
        typeof adapter[name] !== "function")) {
        return Object.freeze({ available: false, reason: "native-owner-unavailable", dispatch: () => pass });
    }
    const gesture = createGesture(policy, adapter);
    return Object.freeze({
        available: true, // Contract present in this fixture, not proof of a native KWin hook.
        dispatch(event) {
            if (!event || event.trusted !== true ||
                event.pressOwner !== "kwin-decoration" || event.decorationMode !== "server") return pass;
            return gesture.dispatch(event);
        }
    });
}

module.exports = { createNativeFrameGesture };
