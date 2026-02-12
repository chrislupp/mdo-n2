import { Selection } from "d3";
import { N2Element } from "./element";
import { N2Style, N2_DEFAULT_STYLE } from "./style";
import { ConnectionEndpoints } from "./layout";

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
    let textWidth = 0;

    // Prefer Canvas 2D measureText — works reliably in both browser and Node.js (with canvas package)
    try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (ctx) {
            ctx.font = font;
            textWidth = ctx.measureText(text).width;
        }
    } catch {
        // ignore — fall through to SVG getBBox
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

    // Resolve stroke color from element type
    const typeKey = element.type as keyof typeof s.elements;
    const strokeColor = s.elements[typeKey]?.strokeColor || s.elements.discipline.strokeColor;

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
        .style("fill", isContainer ? s.fill.groupFill : fillColor)
        .style("stroke", strokeColor)
        .style("stroke-width", s.dimensions.strokeWidth);

    if (element.type === "partition") {
        rect.style("stroke-dasharray", s.dimensions.partitionDashPattern);
    }

    if (!isContainer) {
        const textEl = elementGroup.append("text")
            .attr("class", "element-text")
            .attr("x", element.x + element.width / 2)
            .attr("y", element.y + element.height / 2)
            .style("text-anchor", "middle")
            .attr("dominant-baseline", "middle")
            .style("font-family", options.fontFamily || s.text.fontFamily)
            .style("font-size", `${s.text.fontSize}px`)
            .style("font-weight", s.text.fontWeight)
            .style("fill", options.isDarkMode ? s.text.darkColor : s.text.lightColor)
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
