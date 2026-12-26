// SPDX-License-Identifier: MIT
// T56 isolated experiment. No input subscription or production integration.
// All semantic facts MUST come from a trusted, owner-scoped compositor adapter.
// The fake adapter used in tests does not prove that such an adapter exists.
"use strict";

function createGesture(policy, adapter) {
    let active = null;
    const pass = Object.freeze({ consume: false });
    const consume = Object.freeze({ consume: true });
    function finish(reason) {
        const previous = active;
        active = null;
        // end() has to complete/cancel the owner-scoped press/release lifecycle,
        // including cleanup if a release arrives after cancellation. A fake
        // call proves only the policy, not safe compositor delivery.
        if (previous?.claimed) adapter.end(previous.id, reason);
    }
    function dispatch(event) {
        if (!event || event.trusted !== true) return pass;
        if (event.type === "press") {
            if (active) { finish("new-press"); return pass; }
            if (event.semanticRegion !== "draggable-frame" ||
                event.leftOnly !== true || event.fullscreen !== false ||
                !event.id || !event.originUuid) return pass;
            // Normal press/drag semantics remain with the compositor until a wheel claim.
            active = { id: event.id, uuid: event.originUuid, remainder: 0, claimed: false };
            return pass;
        }
        if (!active || event.id !== active.id) return pass;
        if (event.type === "release" || event.type === "cancel" || event.type === "drag-committed") {
            const claimed = active.claimed;
            finish(event.type);
            // A claimed sequence's matching release belongs to the scoped owner.
            return claimed && event.type === "release" ? consume : pass;
        }
        if (event.type !== "wheel") return pass;
        if (event.leftOnly !== true || event.fullscreen !== false || event.dragCommitted !== false) {
            finish("guard");
            // This wheel is not a legitimate gesture; preserve its normal action.
            return pass;
        }
        if (event.source !== "wheel" || event.orientation !== "vertical" ||
            !Number.isFinite(event.delta) || event.delta === 0) return pass;
        const snapshot = adapter.snapshot();
        const next = steps => policy.nextWindow(snapshot.groups, snapshot.windows, active.uuid, steps);
        if (!active.claimed) {
            // Don't interrupt the normal gesture if there's no other eligible window.
            const alternative = next(Math.sign(event.delta));
            const origins = snapshot.windows.filter(w => w.uuid === active.uuid);
            const originExists = origins.length === 1 && Number.isInteger(origins[0].row) &&
                origins[0].row >= 0 && snapshot.groups.some(g => g.ids.includes(active.uuid));
            if (!originExists || !alternative || alternative.uuid === active.uuid) {
                finish("no-alternative");
                return pass;
            }
            // A true claim MUST atomically cancel pending (uncommitted) drag and own
            // this press's wheel and matching release across activation changes.
            // No adapter with that guarantee is shipped by this experiment.
            if (adapter.claim(active.id, active.uuid) !== true) {
                finish("claim-denied");
                return pass;
            }
            active.claimed = true;
        }
        const step = policy.wheelStep(active.remainder, event.delta);
        active.remainder = step.remainder;
        if (step.steps) {
            const target = next(step.steps);
            // Adapter must revalidate the current row by UUID immediately before activation.
            if (!target || adapter.activate(target.uuid, target.row) !== true) {
                finish("activation-rejected");
                return consume;
            }
            active.uuid = target.uuid;
        }
        return consume;
    }
    return { dispatch };
}

module.exports = { createGesture };
