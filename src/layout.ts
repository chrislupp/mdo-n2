/*
    mdo-n2: Augmented N2 diagrams for multidisciplinary design optimization

    Copyright 2022-2026 Christopher A. Lupp

    Licensed under the Apache License, Version 2.0 (the "License");
    you may not use this file except in compliance with the License.
    You may obtain a copy of the License at

        http://www.apache.org/licenses/LICENSE-2.0

    Unless required by applicable law or agreed to in writing, software
    distributed under the License is distributed on an "AS IS" BASIS,
    WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
    See the License for the specific language governing permissions and
    limitations under the License.

    Distribution A: This work has been cleared for public release, distribution
    unlimited, case number: AFRL-2026-2488.

    The views expressed are those of the authors and do not reflect the
    official guidance or position of the United States Government, the
    Department of Defense or of the United States Air Force.

    Statement from DoD: The Appearance of external hyperlinks does not
    constitute endorsement by the United States Department of Defense (DoD) of
    the linked websites, of the information, products, or services contained
    therein. The DoD does not exercise any editorial, security, or other
    control over the information you may find at these locations.
*/

import { N2Element, Connection, isCollapsedContainer } from "./element";
import { N2Style, N2_DEFAULT_STYLE } from "./style";

/** Callback signature for precise width measurement (bridges to renderer without importing d3). */
export type WidthMeasurer = (element: N2Element, style: N2Style) => number;

/** Start/end coordinates for a connection polyline and its coupling point. */
export interface ConnectionEndpoints {
    sourceElementId: string;
    targetElementId: string;
    outputName: string;
    inputName: string;
    /** Polyline start x */
    x1: number;
    /** Polyline start y */
    y1: number;
    /** Polyline bend / coupling-point x */
    xMid: number;
    /** Polyline bend / coupling-point y */
    yMid: number;
    /** Polyline end x */
    x2: number;
    /** Polyline end y */
    y2: number;
}

/**
 * Character-based width estimate (no DOM required).
 * Extracted from N2Element.calculateTextWidth.
 */
export function estimateTextWidth(text: string, style?: N2Style): number {
    const s = style || N2_DEFAULT_STYLE;
    const minWidth = s.dimensions.minWidth;
    const maxWidth = s.dimensions.maxWidth;
    const padding = s.dimensions.paddingHorizontal;

    const fontSize = s.text.fontSize;
    const avgCharWidth = fontSize * 0.7;
    const textWidth = text.length * avgCharWidth;
    const totalWidth = Math.ceil(textWidth + padding);

    return Math.max(minWidth, Math.min(maxWidth, totalWidth));
}

/**
 * Recursively position elements along the diagonal and compute container dimensions.
 *
 * Sets `x`, `y`, `width`, `height`, and `radius` on each element.
 * Returns the set of element IDs whose width was precisely measured.
 */
export function layoutDiagram(
    disciplines: N2Element[],
    xStart: number,
    yStart: number,
    style: N2Style,
    measureWidth?: WidthMeasurer,
): Set<string> {
    const measured = new Set<string>();
    let currentX = xStart;
    let currentY = yStart;

    for (const discipline of disciplines) {
        layoutElement(discipline, currentX, currentY, style, measureWidth, measured);
        currentX += discipline.width;
        currentY += discipline.height;
    }

    return measured;
}

function layoutElement(
    element: N2Element,
    x: number,
    y: number,
    style: N2Style,
    measureWidth: WidthMeasurer | undefined,
    measured: Set<string>,
): void {
    element.x = x;
    element.y = y;

    const isContainer = element.type === "group" || element.type === "partition";
    // A collapsed container is laid out as a leaf: sized from its name, children untouched
    const isLeaf = !isContainer || isCollapsedContainer(element);

    // Recompute height from style for leaves
    if (isLeaf) {
        element.height = style.text.fontSize + style.dimensions.paddingVertical;
    }

    // Collapsed containers carry a stale children-sum width; reset to a name-based estimate
    if (isLeaf && isContainer) {
        element.width = estimateTextWidth(element.name, style);
    }

    // Precisely measure width for leaves (once)
    if (isLeaf && measureWidth && !measured.has(element.id)) {
        element.width = measureWidth(element, style);
        measured.add(element.id);
    }

    // Children sit inside an expanded container's padding, so its boundary has
    // its own space rather than lying on the children's borders.
    const padding = isContainer && element.children.length > 0 ? Math.max(0, style.dimensions.containerPadding) : 0;

    // Lay out children first (post-order: children before parents for containers)
    if (!isCollapsedContainer(element)) {
        let childX = x + padding;
        let childY = y + padding;

        for (const child of element.children) {
            layoutElement(child, childX, childY, style, measureWidth, measured);
            childX += child.width;
            childY += child.height;
        }
    }

    // Compute group/partition dimensions from children (single location)
    if (isContainer && !isCollapsedContainer(element)) {
        element.width = 0;
        element.height = 0;

        for (const child of element.children) {
            element.width += child.width;
            element.height += child.height;
        }
        element.width += padding * 2;
        element.height += padding * 2;

        // Empty containers would collapse to 0×0 and be invisible/unclickable
        if (element.children.length === 0) {
            element.width = style.dimensions.minWidth;
            element.height = style.text.fontSize + style.dimensions.paddingVertical;
        }
    } else if (element.type === "driver" || element.type === "solver") {
        element.radius = element.height / 2;
    }
}

/**
 * Map every element id to the id of its visible representative:
 * itself if visible, otherwise the OUTERMOST collapsed ancestor (outer wins).
 * `map.get(id) === id` means the element is visible.
 */
export function buildVisibilityMap(roots: N2Element[]): Map<string, string> {
    const map = new Map<string, string>();

    const walk = (elements: N2Element[], ancestorRep: string | null) => {
        for (const el of elements) {
            map.set(el.id, ancestorRep ?? el.id);
            const nextRep = ancestorRep ?? (isCollapsedContainer(el) ? el.id : null);
            walk(el.children, nextRep);
        }
    };
    walk(roots, null);

    return map;
}

/**
 * Redirect connections that cross a collapsed boundary to the collapsed
 * container's cell. Connections fully inside one collapsed container are
 * dropped; redirected connections are deduplicated per (source, target) pair.
 * Untouched connections pass through unchanged.
 */
export function remapConnections(connections: Connection[], vis: Map<string, string>): Connection[] {
    const result: Connection[] = [];
    const seenRemapped = new Set<string>();

    for (const conn of connections) {
        const srcRep = vis.get(conn.sourceElementId) ?? conn.sourceElementId;
        const tgtRep = vis.get(conn.targetElementId) ?? conn.targetElementId;

        if (srcRep === conn.sourceElementId && tgtRep === conn.targetElementId) {
            result.push(conn);
            continue;
        }
        if (srcRep === tgtRep) continue;

        const key = `${srcRep}\u0000${tgtRep}`;
        if (seenRemapped.has(key)) continue;
        seenRemapped.add(key);
        result.push(new Connection(srcRep, tgtRep, conn.outputName, conn.inputName));
    }

    return result;
}

/**
 * Map process steps to their visible representatives, collapsing consecutive
 * duplicates (a loop through members of a collapsed group becomes one visit).
 */
export function remapProcessSteps(steps: string[], vis: Map<string, string>): string[] {
    const result: string[] = [];
    for (const step of steps) {
        const rep = vis.get(step) ?? step;
        if (result[result.length - 1] !== rep) result.push(rep);
    }
    return result;
}

/**
 * Compute polyline endpoints for every connection using element geometry directly.
 * Replaces the DOM-query approach (selection.select("#id").attr("x")).
 */
export function computeConnectionEndpoints(
    connections: Connection[],
    findElement: (id: string) => N2Element | null,
): ConnectionEndpoints[] {
    const endpoints: ConnectionEndpoints[] = [];

    for (const conn of connections) {
        const src = findElement(conn.sourceElementId);
        const tgt = findElement(conn.targetElementId);
        if (!src || !tgt) continue;

        let x1: number, y1: number, xMid: number, yMid: number, x2: number, y2: number;

        if (src.x < tgt.x) {
            // Source is left of target — exit right edge, enter top edge
            x1 = src.x + src.width;
            y1 = src.y + src.height / 2;
            xMid = tgt.x + tgt.width / 2;
            yMid = y1;
            x2 = xMid;
            y2 = tgt.y;
        } else {
            // Source is right of (or equal to) target — exit left edge, enter bottom edge
            x1 = src.x;
            y1 = src.y + src.height / 2;
            xMid = tgt.x + tgt.width / 2;
            yMid = y1;
            x2 = xMid;
            y2 = tgt.y + tgt.height;
        }

        endpoints.push({
            sourceElementId: conn.sourceElementId,
            targetElementId: conn.targetElementId,
            outputName: conn.outputName,
            inputName: conn.inputName,
            x1, y1, xMid, yMid, x2, y2,
        });
    }

    return endpoints;
}
