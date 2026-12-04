// SPDX-License-Identifier: MIT
.pragma library

// Only the two standard Applications widths are permitted (screen permitting).
function fileWidth(baseWidth, expandedWidth, screenWidth, expanded) {
    return Math.max(0, Math.min(screenWidth, expanded ? expandedWidth : baseWidth))
}
// Expansion is latched while the result set is active, even if later queries
// temporarily have no results or shorter names.
function retainExpansion(expanded, measuredWidth, baseWidth) {
    return expanded || measuredWidth > baseWidth
}
function fileHeight(baseHeight, heightLimit) {
    return Math.min(Math.max(170, heightLimit), Math.max(0, baseHeight))
}
