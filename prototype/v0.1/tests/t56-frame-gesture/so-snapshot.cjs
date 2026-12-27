// SPDX-License-Identifier: MIT
// T56 isolated cooperation contract. Consumes the already ordered SO snapshot.
// No IPC, input interception, model subscription, activation or runtime wiring.
// A real compositor owner must independently provide eligibility and row identity.
"use strict";

const MAX_WINDOWS = 512;
const MAX_UUID_LENGTH = 80;
const validUuid = uuid => typeof uuid === "string" && uuid.length > 0 &&
    uuid.length <= MAX_UUID_LENGTH;
const validRow = row => Number.isInteger(row) && row >= 0 && row < MAX_WINDOWS;

function sanitizeSnapshot(raw, eligible) {
    try {
        if (!raw || typeof eligible !== "function" || !Array.isArray(raw.groups) ||
            !Array.isArray(raw.windows) || raw.groups.length > MAX_WINDOWS ||
            raw.windows.length > MAX_WINDOWS) return null;

        const groups = [];
        let totalIds = 0;
        for (const group of raw.groups) {
            if (!group || !Array.isArray(group.ids)) return null;
            totalIds += group.ids.length;
            if (totalIds > MAX_WINDOWS || !group.ids.every(validUuid)) return null;
            // Already ordered by the SO model, including its right-side reversal.
            // Do not transmit names, icons or other metadata to the owner.
            groups.push({ids: group.ids.slice()});
        }
        const rows = new Set();
        const counts = new Map();
        for (const window of raw.windows) {
            if (!window || !validUuid(window.uuid) || !validRow(window.row) ||
                rows.has(window.row)) return null;
            rows.add(window.row);
            counts.set(window.uuid, (counts.get(window.uuid) || 0) + 1);
        }
        // Ambiguous UUIDs are never eligible, even if one duplicate is filtered
        // by compositor scope. The source and row must both be unambiguous.
        const windows = raw.windows.filter(w =>
            counts.get(w.uuid) === 1 && eligible(w.uuid) === true)
            .map(w => Object.freeze({uuid: w.uuid, row: w.row}));
        const ids = new Set(windows.map(w => w.uuid));
        const filtered = groups.map(g => Object.freeze({
            ids: Object.freeze(g.ids.filter(id => ids.has(id)))
        })).filter(g => g.ids.length > 0);
        return Object.freeze({groups: Object.freeze(filtered), windows: Object.freeze(windows)});
    } catch {
        return null; // Missing or failed provider must not authorize a gesture.
    }
}

function selectAndRevalidate(policy, snapshot, originUuid, steps, liveUuidAt, eligible) {
    try {
        if (!snapshot || !policy || typeof policy.nextWindow !== "function" ||
            typeof liveUuidAt !== "function" || typeof eligible !== "function" ||
            !validUuid(originUuid) || !Number.isSafeInteger(steps) || steps === 0) return null;
        const origins = snapshot.windows.filter(w => w.uuid === originUuid);
        if (origins.length !== 1 || !snapshot.groups.some(g => g.ids.includes(originUuid)) ||
            liveUuidAt(origins[0].row) !== originUuid || eligible(originUuid) !== true) return null;
        const target = policy.nextWindow(snapshot.groups, snapshot.windows, originUuid, steps);
        if (!target || !validUuid(target.uuid) || !validRow(target.row) ||
            !snapshot.windows.some(w => w.uuid === target.uuid && w.row === target.row) ||
            liveUuidAt(target.row) !== target.uuid || eligible(target.uuid) !== true) return null;
        // This is a candidate only. The native owner must check again immediately
        // before activation and must own the original press through its release.
        return Object.freeze({uuid: target.uuid, row: target.row});
    } catch {
        return null;
    }
}

module.exports = { sanitizeSnapshot, selectAndRevalidate, MAX_WINDOWS };
