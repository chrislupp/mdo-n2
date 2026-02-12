import { N2Element, Connection } from "./element";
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

    // Recompute height from style for non-containers
    if (!isContainer) {
        element.height = style.text.fontSize + style.dimensions.paddingVertical;
    }

    // Precisely measure width for non-containers (once)
    if (!isContainer && measureWidth && !measured.has(element.id)) {
        element.width = measureWidth(element, style);
        measured.add(element.id);
    }

    // Lay out children first (post-order: children before parents for containers)
    let childX = x;
    let childY = y;

    for (const child of element.children) {
        layoutElement(child, childX, childY, style, measureWidth, measured);
        childX += child.width;
        childY += child.height;
    }

    // Compute group/partition dimensions from children (single location)
    if (isContainer) {
        element.width = 0;
        element.height = 0;

        for (const child of element.children) {
            element.width += child.width;
            element.height += child.height;
        }
    } else if (element.type === "optimizer" || element.type === "solver") {
        element.radius = element.height / 2;
    }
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
