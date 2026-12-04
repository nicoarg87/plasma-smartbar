// SPDX-License-Identifier: MIT
.pragma library

// Keep the Applications footprint; only text can request extra horizontal space.
// Row count and selection are deliberately not inputs.
function fileWidth(baseWidth, maxWidth, screenWidth, measuredWidth) {
    const limit = Math.max(0, Math.min(screenWidth, Math.max(baseWidth, maxWidth)))
    return Math.min(limit, Math.max(baseWidth, measuredWidth))
}
function fileHeight(baseHeight, heightLimit) {
    return Math.min(Math.max(170, heightLimit), Math.max(0, baseHeight))
}
