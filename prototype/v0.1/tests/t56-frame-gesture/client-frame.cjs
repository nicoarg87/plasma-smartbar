// SPDX-License-Identifier: MIT
// Isolated T56 CSD boundary. No verified cooperative client provider yet.
// Intentionally independent: do not import the native frame module or claim events.
"use strict";
const pass = Object.freeze({ consume: false });
function createClientFrameGesture() {
    return Object.freeze({
        available: false,
        reason: "cooperative-client-owner-unavailable",
        dispatch: () => pass
    });
}
module.exports = { createClientFrameGesture };
