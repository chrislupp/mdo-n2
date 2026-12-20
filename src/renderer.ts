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

import { Selection } from "d3";
import { N2Element, isCollapsedContainer } from "./element";
import { N2Style, N2_DEFAULT_STYLE } from "./style";
import { ConnectionEndpoints } from "./layout";

export interface Process {
    steps: string[];
    arrow?: boolean;
}

export interface RenderOptions {
    style: N2Style;
    isDarkMode?: boolean;
    isExportMode?: boolean;
    fontFamily?: string;
    annotate?: boolean;
}

/**
 * Precise SVG text width measurement via temporary `<text>` + `getBBox`,
 * with character-based fallback.
 * Extracted from N2Element.measureTextWidth.
 */
// One shared measuring context and a text-width memo — every redraw measures
// the same labels, and per-call canvas allocation is measurable jank
let measureCtx: CanvasRenderingContext2D | null | undefined;
const widthCache = new Map<string, number>();
const WIDTH_CACHE_MAX = 2000;

export function measureTextWidth(
    selection: Selection<any, any, any, any>,
    text: string,
    style: N2Style,
    fontFamily?: string,
): number {
    const minWidth = style.dimensions.minWidth;
    const maxWidth = style.dimensions.maxWidth;
    const padding = style.dimensions.paddingHorizontal;

    const font = `${style.text.fontWeight} ${style.text.fontSize}px ${fontFamily || style.text.fontFamily}`;

    const cacheKey = `${font} ${text}`;
    const cached = widthCache.get(cacheKey);
    if (cached !== undefined) {
        return Math.max(minWidth, Math.min(maxWidth, Math.ceil(cached + padding)));
    }

    let textWidth = 0;

    // Prefer Canvas 2D measureText — works reliably in both browser and Node.js (with canvas package)
    try {
        if (measureCtx === undefined) {
            measureCtx = document.createElement("canvas").getContext("2d");
        }
        if (measureCtx) {
            measureCtx.font = font;
            textWidth = measureCtx.measureText(text).width;
        }
    } catch {
        // ignore — fall through to SVG getBBox
        measureCtx = null;
    }

    // Fallback to SVG getBBox (works in real browsers without canvas)
    if (textWidth === 0) {
        const tempText = selection.append("text")
            .style("font-family", fontFamily || style.text.fontFamily)
            .style("font-size", `${style.text.fontSize}px`)
            .style("font-weight", style.text.fontWeight)
            .style("visibility", "hidden")
            .text(text);

        const textNode = tempText.node();
        if (textNode) {
            try {
                textWidth = (textNode as SVGTextElement).getBBox().width;
            } catch {
                const avgCharWidth = style.text.fontSize * 0.7;
                textWidth = text.length * avgCharWidth;
            }
        }
        tempText.remove();
    }

    if (textWidth > 0) {
        if (widthCache.size >= WIDTH_CACHE_MAX) widthCache.clear();
        widthCache.set(cacheKey, textWidth);
    }

    const totalWidth = Math.ceil(textWidth + padding);
    return Math.max(minWidth, Math.min(maxWidth, totalWidth));
}

/**
 * Render a single element as `<g class="element-group">` with `<rect>` and optional `<text>`.
 * Extracted from N2Element.draw().
 */
export function renderElement(
    element: N2Element,
    selection: Selection<any, any, any, any>,
    options: RenderOptions,
): void {
    const s = options.style;

    if (element.width <= 0 || element.height <= 0) return;

    const isContainer = element.type === "group" || element.type === "partition";
    const isCollapsed = isCollapsedContainer(element);

    // Resolve stroke color from element type
    const typeKey = element.type as keyof typeof s.elements;
    const strokeColor = s.elements[typeKey]?.strokeColor || s.elements.explicit.strokeColor;

    let fillColor: string;
    if (options.isExportMode) {
        fillColor = s.fill.exportMode;
    } else {
        fillColor = options.isDarkMode ? s.fill.darkMode : s.fill.lightMode;
    }

    const elementGroup = selection.append("g")
        .attr("class", "element-group");

    if (options.annotate) {
        elementGroup.attr("data-element-id", element.id);
    }

    const rect = elementGroup.append("rect")
        .attr("id", element.id)
        .attr("x", element.x)
        .attr("y", element.y)
        .attr("width", element.width)
        .attr("height", element.height)
        .attr("rx", element.radius)
        .attr("ry", element.radius)
        .style("fill", isContainer && !isCollapsed ? s.fill.groupFill : fillColor)
        .style("stroke", strokeColor)
        .style("stroke-width", s.dimensions.strokeWidth);

    if (element.type === "partition") {
        rect.style("stroke-dasharray", s.dimensions.partitionDashPattern);
    }

    if (!isContainer || isCollapsed) {
        // Arial cap-height ratio = 0.716 (from OS/2 font metrics table).
        // Shift baseline down by half the cap height so text is visually centered.
        const capHeightOffset = s.text.fontSize * 0.716 / 2;

        const textEl = elementGroup.append("text")
            .attr("class", "element-text")
            .attr("x", element.x + element.width / 2)
            .attr("y", element.y + element.height / 2 + capHeightOffset)
            .attr("text-anchor", "middle")
            .style("font-family", options.fontFamily || s.text.fontFamily)
            .style("font-size", `${s.text.fontSize}px`)
            .style("font-weight", s.text.fontWeight)
            .style("fill", strokeColor)
            .text(element.name);

        if (options.annotate) {
            textEl.attr("data-element-id", element.id);
        }
    }
}

/**
 * Draw a polyline into the `#connections` group.
 * Extracted from N2Data.draw_connection (polyline portion).
 */
export function renderConnection(
    endpoints: ConnectionEndpoints,
    selection: Selection<any, any, any, any>,
    options: RenderOptions,
): void {
    const s = options.style;
    const connGroup = selection.select<SVGGElement>("#connections");

    const points: [number, number][] = [
        [endpoints.x1, endpoints.y1],
        [endpoints.xMid, endpoints.yMid],
        [endpoints.x2, endpoints.y2],
    ];

    const pointsStr = points.map(([x, y]) => `${x},${y}`).join(" ");

    connGroup.append("polyline")
        .attr("points", pointsStr)
        .attr("fill", "none")
        .attr("stroke", s.connection.lineColor)
        .attr("stroke-width", s.connection.lineWidth);
}

/**
 * Draw a coupling circle into the `#coupling` group.
 */
export function renderCouplingPoint(
    endpoints: ConnectionEndpoints,
    selection: Selection<any, any, any, any>,
    options: RenderOptions,
): void {
    const s = options.style;
    const coupleGroup = selection.select<SVGGElement>("#coupling");

    const circle = coupleGroup.append("circle")
        .attr("cx", endpoints.xMid)
        .attr("cy", endpoints.yMid)
        .attr("r", s.couplingPoint.radius)
        .attr("stroke", s.couplingPoint.stroke)
        .attr("stroke-width", s.couplingPoint.strokeWidth)
        .attr("fill", s.couplingPoint.fill);

    if (options.annotate) {
        circle
            .attr("data-source", endpoints.sourceElementId)
            .attr("data-target", endpoints.targetElementId)
            .attr("data-output", endpoints.outputName)
            .attr("data-input", endpoints.inputName);
    }
}

/**
 * Render a process line connecting elements in execution order.
 * Each consecutive pair is connected with an HV path (horizontal then vertical).
 * An optional arrowhead marker is added at the end of each segment.
 */
export function renderProcess(
    process: Process,
    findElement: (id: string) => N2Element | null,
    selection: Selection<any, any, any, any>,
    options: RenderOptions,
): void {
    const s = options.style;
    const showArrow = process.arrow !== false;
    const processGroup = selection.select<SVGGElement>("#processes");

    // Define arrowhead marker if needed
    if (showArrow) {
        let defs = selection.select<SVGDefsElement>("defs");
        if (defs.empty()) {
            defs = selection.append("defs") as any;
        }
        if (defs.select("#process-arrow").empty()) {
            const baseSize = 8;
            const scale = Math.max(0, Math.min(1, s.process.arrowScale));
            const size = baseSize * scale;
            defs.append("marker")
                .attr("id", "process-arrow")
                .attr("viewBox", "0 0 10 10")
                .attr("refX", 10)
                .attr("refY", 5)
                .attr("markerWidth", size)
                .attr("markerHeight", size)
                .attr("orient", "auto-start-reverse")
                .append("path")
                .attr("d", "M 0 0 L 10 5 L 0 10 L 3 5 Z")
                .attr("fill", s.process.lineColor);
        }
    }

    for (let i = 0; i < process.steps.length - 1; i++) {
        const srcEl = findElement(process.steps[i]);
        const tgtEl = findElement(process.steps[i + 1]);
        if (!srcEl || !tgtEl) continue;

        const srcCx = srcEl.x + srcEl.width / 2;
        const srcCy = srcEl.y + srcEl.height / 2;
        const tgtCx = tgtEl.x + tgtEl.width / 2;
        const tgtCy = tgtEl.y + tgtEl.height / 2;

        // Stop the vertical segment at the target element edge so the
        // arrowhead is visible (not hidden under the element's rect).
        const tgtEdgeY = tgtCy > srcCy ? tgtEl.y : tgtEl.y + tgtEl.height;

        const d = `M ${srcCx},${srcCy} L ${tgtCx},${srcCy} L ${tgtCx},${tgtEdgeY}`;

        const path = processGroup.append("path")
            .attr("d", d)
            .attr("fill", "none")
            .attr("stroke", s.process.lineColor)
            .attr("stroke-width", s.process.lineWidth);

        if (showArrow) {
            path.attr("marker-end", "url(#process-arrow)");
        }
    }
}
