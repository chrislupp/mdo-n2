import { describe, it, expect } from "vitest";
import { renderElement, renderConnection, renderCouplingPoint, measureTextWidth, RenderOptions } from "../src/renderer";
import { ConnectionEndpoints } from "../src/layout";
import { N2_DEFAULT_STYLE } from "../src/style";
import { createSvgSelection, makeElement } from "./setup";

function defaultOptions(overrides?: Partial<RenderOptions>): RenderOptions {
    return { style: N2_DEFAULT_STYLE, ...overrides };
}

function sampleEndpoints(overrides?: Partial<ConnectionEndpoints>): ConnectionEndpoints {
    return {
        sourceElementId: "src",
        targetElementId: "tgt",
        outputName: "out",
        inputName: "in",
        x1: 10, y1: 20, xMid: 30, yMid: 20, x2: 30, y2: 40,
        ...overrides,
    };
}

// ---------------------------------------------------------------------------
// renderElement
// ---------------------------------------------------------------------------
describe("renderElement", () => {
    it("appends <g> with <rect> and <text> for disciplines", () => {
        const svg = createSvgSelection();
        const el = makeElement("Disc", "disc", "discipline");
        el.width = 100; el.height = 44; el.x = 5; el.y = 5;
        renderElement(el, svg, defaultOptions());

        const g = svg.select("g.element-group");
        expect(g.empty()).toBe(false);
        expect(g.select("rect").empty()).toBe(false);
        expect(g.select("text").text()).toBe("Disc");
    });

    it("stroke color varies by type", () => {
        for (const type of ["discipline", "optimizer", "solver", "partition"] as const) {
            const svg = createSvgSelection();
            const el = makeElement("T", `t-${type}`, type);
            if (type === "partition") {
                // Give it children dimensions so it renders
                el.width = 100; el.height = 44;
            }
            if (el.width === 0) { el.width = 100; }
            if (el.height === 0) { el.height = 44; }
            renderElement(el, svg, defaultOptions());
            const stroke = svg.select("rect").style("stroke");
            expect(stroke).toBe(N2_DEFAULT_STYLE.elements[type].strokeColor);
        }
    });

    it("fill color: light mode (default)", () => {
        const svg = createSvgSelection();
        const el = makeElement("L", "l", "discipline");
        el.width = 100; el.height = 44;
        renderElement(el, svg, defaultOptions());
        expect(svg.select("rect").style("fill")).toBe(N2_DEFAULT_STYLE.fill.lightMode);
    });

    it("fill color: dark mode", () => {
        const svg = createSvgSelection();
        const el = makeElement("D", "d", "discipline");
        el.width = 100; el.height = 44;
        renderElement(el, svg, defaultOptions({ isDarkMode: true }));
        expect(svg.select("rect").style("fill")).toBe(N2_DEFAULT_STYLE.fill.darkMode);
    });

    it("fill color: export mode", () => {
        const svg = createSvgSelection();
        const el = makeElement("E", "e", "discipline");
        el.width = 100; el.height = 44;
        renderElement(el, svg, defaultOptions({ isExportMode: true }));
        expect(svg.select("rect").style("fill")).toBe(N2_DEFAULT_STYLE.fill.exportMode);
    });

    it("partition gets dash pattern", () => {
        const svg = createSvgSelection();
        const el = makeElement("P", "p", "partition");
        el.width = 100; el.height = 44;
        renderElement(el, svg, defaultOptions());
        expect(svg.select("rect").style("stroke-dasharray")).toBe(N2_DEFAULT_STYLE.dimensions.partitionDashPattern);
    });

    it("group/partition: no text rendered", () => {
        const svg = createSvgSelection();
        const el = makeElement("G", "grp", "group");
        el.width = 100; el.height = 44;
        renderElement(el, svg, defaultOptions());
        expect(svg.select("text").empty()).toBe(true);
    });

    it("nothing rendered when width or height is 0", () => {
        const svg = createSvgSelection();
        const el = makeElement("Z", "z", "discipline");
        el.width = 0; el.height = 0;
        renderElement(el, svg, defaultOptions());
        expect(svg.select("g.element-group").empty()).toBe(true);
    });
});

// ---------------------------------------------------------------------------
// renderConnection
// ---------------------------------------------------------------------------
describe("renderConnection", () => {
    it("draws polyline with correct points", () => {
        const svg = createSvgSelection();
        svg.append("g").attr("id", "connections");
        svg.append("g").attr("id", "coupling");

        const ep = sampleEndpoints();
        renderConnection(ep, svg, defaultOptions());

        const polyline = svg.select("polyline");
        expect(polyline.empty()).toBe(false);
        expect(polyline.attr("points")).toBe("10,20 30,20 30,40");
    });

    it("uses style-driven line color and width", () => {
        const svg = createSvgSelection();
        svg.append("g").attr("id", "connections");
        svg.append("g").attr("id", "coupling");

        const style = { ...N2_DEFAULT_STYLE, connection: { lineColor: "#123456", lineWidth: 3 } };
        renderConnection(sampleEndpoints(), svg, { style });

        const polyline = svg.select("polyline");
        expect(polyline.attr("stroke")).toBe("#123456");
        expect(polyline.attr("stroke-width")).toBe("3");
    });
});

// ---------------------------------------------------------------------------
// renderCouplingPoint
// ---------------------------------------------------------------------------
describe("renderCouplingPoint", () => {
    it("view mode: renders coupling circle with data attributes", () => {
        const svg = createSvgSelection();
        svg.append("g").attr("id", "connections");
        svg.append("g").attr("id", "coupling");

        renderCouplingPoint(sampleEndpoints(), svg, defaultOptions());

        const circle = svg.select("#coupling circle");
        expect(circle.empty()).toBe(false);
        expect(circle.attr("data-source")).toBe("src");
        expect(circle.attr("data-target")).toBe("tgt");
    });

    it("edit mode: renders delete button group with circle + path + data attributes", () => {
        const svg = createSvgSelection();
        svg.append("g").attr("id", "connections");
        svg.append("g").attr("id", "coupling");

        const ep = sampleEndpoints({ sourceElementId: "s1", targetElementId: "t1", outputName: "out1", inputName: "in1" });
        renderCouplingPoint(ep, svg, defaultOptions({ isEditMode: true }));

        const btn = svg.select(".connection-delete-button");
        expect(btn.empty()).toBe(false);
        expect(btn.attr("data-source")).toBe("s1");
        expect(btn.attr("data-target")).toBe("t1");
        expect(btn.attr("data-output")).toBe("out1");
        expect(btn.attr("data-input")).toBe("in1");
        expect(btn.select("circle").empty()).toBe(false);
        expect(btn.select("path").empty()).toBe(false);
    });

    it("delete button uses dark background when isDarkMode", () => {
        const svg = createSvgSelection();
        svg.append("g").attr("id", "connections");
        svg.append("g").attr("id", "coupling");

        renderCouplingPoint(sampleEndpoints(), svg, defaultOptions({ isEditMode: true, isDarkMode: true }));
        expect(svg.select(".connection-delete-button circle").attr("fill")).toBe(
            N2_DEFAULT_STYLE.deleteButton.darkBackground,
        );
    });

    it("delete button uses light background when not isDarkMode", () => {
        const svg = createSvgSelection();
        svg.append("g").attr("id", "connections");
        svg.append("g").attr("id", "coupling");

        renderCouplingPoint(sampleEndpoints(), svg, defaultOptions({ isEditMode: true, isDarkMode: false }));
        expect(svg.select(".connection-delete-button circle").attr("fill")).toBe(
            N2_DEFAULT_STYLE.deleteButton.lightBackground,
        );
    });
});

// ---------------------------------------------------------------------------
// measureTextWidth
// ---------------------------------------------------------------------------
describe("measureTextWidth", () => {
    it("returns a value clamped to min/max width", () => {
        const svg = createSvgSelection();
        const w = measureTextWidth(svg, "Hi", N2_DEFAULT_STYLE);
        expect(w).toBeGreaterThanOrEqual(N2_DEFAULT_STYLE.dimensions.minWidth);
        expect(w).toBeLessThanOrEqual(N2_DEFAULT_STYLE.dimensions.maxWidth);
    });

    it("respects custom fontFamily", () => {
        const svg = createSvgSelection();
        // Just verify it doesn't throw with a custom font
        const w = measureTextWidth(svg, "Test", N2_DEFAULT_STYLE, "Courier");
        expect(w).toBeGreaterThan(0);
    });
});
