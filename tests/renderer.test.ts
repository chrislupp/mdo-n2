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

import { describe, it, expect } from "vitest";
import { renderElement, renderConnection, renderCouplingPoint, measureTextWidth, RenderOptions } from "../src/renderer";
import { ConnectionEndpoints } from "../src/layout";
import { N2_DEFAULT_STYLE } from "../src/style";
import { createSvgSelection, makeElement } from "./setup";

function defaultOptions(overrides?: Partial<RenderOptions>): RenderOptions {
    return { style: N2_DEFAULT_STYLE, ...overrides };
}

function normalizedStyleValue(property: string, value: string): string {
    const element = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    element.style.setProperty(property, value);
    return element.style.getPropertyValue(property);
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
        const el = makeElement("Disc", "disc", "explicit");
        el.width = 100; el.height = 44; el.x = 5; el.y = 5;
        renderElement(el, svg, defaultOptions());

        const g = svg.select("g.element-group");
        expect(g.empty()).toBe(false);
        expect(g.select("rect").empty()).toBe(false);
        expect(g.select("text").text()).toBe("Disc");
    });

    it("stroke color varies by type", () => {
        for (const type of ["explicit", "implicit", "driver", "solver", "partition"] as const) {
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
            expect(stroke).toBe(normalizedStyleValue("stroke", N2_DEFAULT_STYLE.elements[type].strokeColor));
        }
    });

    it("fill color: light mode (default)", () => {
        const svg = createSvgSelection();
        const el = makeElement("L", "l", "explicit");
        el.width = 100; el.height = 44;
        renderElement(el, svg, defaultOptions());
        expect(svg.select("rect").style("fill")).toBe(normalizedStyleValue("fill", N2_DEFAULT_STYLE.fill.lightMode));
    });

    it("fill color: dark mode", () => {
        const svg = createSvgSelection();
        const el = makeElement("D", "d", "explicit");
        el.width = 100; el.height = 44;
        renderElement(el, svg, defaultOptions({ isDarkMode: true }));
        expect(svg.select("rect").style("fill")).toBe(normalizedStyleValue("fill", N2_DEFAULT_STYLE.fill.darkMode));
    });

    it("fill color: export mode", () => {
        const svg = createSvgSelection();
        const el = makeElement("E", "e", "explicit");
        el.width = 100; el.height = 44;
        renderElement(el, svg, defaultOptions({ isExportMode: true }));
        expect(svg.select("rect").style("fill")).toBe(normalizedStyleValue("fill", N2_DEFAULT_STYLE.fill.exportMode));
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
        const el = makeElement("Z", "z", "explicit");
        el.width = 0; el.height = 0;
        renderElement(el, svg, defaultOptions());
        expect(svg.select("g.element-group").empty()).toBe(true);
    });

    it("annotate: true adds data-element-id on <g> and <text>", () => {
        const svg = createSvgSelection();
        const el = makeElement("Ann", "ann-1", "explicit");
        el.width = 100; el.height = 44;
        renderElement(el, svg, defaultOptions({ annotate: true }));

        const g = svg.select("g.element-group");
        expect(g.attr("data-element-id")).toBe("ann-1");
        expect(g.select("text").attr("data-element-id")).toBe("ann-1");
    });

    it("annotate: false (default) does not add data-element-id", () => {
        const svg = createSvgSelection();
        const el = makeElement("No", "no-1", "explicit");
        el.width = 100; el.height = 44;
        renderElement(el, svg, defaultOptions());

        const g = svg.select("g.element-group");
        expect(g.attr("data-element-id")).toBeNull();
        expect(g.select("text").attr("data-element-id")).toBeNull();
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
    it("renders coupling circle", () => {
        const svg = createSvgSelection();
        svg.append("g").attr("id", "connections");
        svg.append("g").attr("id", "coupling");

        renderCouplingPoint(sampleEndpoints(), svg, defaultOptions());

        const circle = svg.select("#coupling circle");
        expect(circle.empty()).toBe(false);
    });

    it("annotate: true adds data-source/target/output/input", () => {
        const svg = createSvgSelection();
        svg.append("g").attr("id", "coupling");

        const ep = sampleEndpoints();
        renderCouplingPoint(ep, svg, defaultOptions({ annotate: true }));

        const circle = svg.select("#coupling circle");
        expect(circle.attr("data-source")).toBe("src");
        expect(circle.attr("data-target")).toBe("tgt");
        expect(circle.attr("data-output")).toBe("out");
        expect(circle.attr("data-input")).toBe("in");
    });

    it("annotate: false does not add data attributes", () => {
        const svg = createSvgSelection();
        svg.append("g").attr("id", "coupling");

        renderCouplingPoint(sampleEndpoints(), svg, defaultOptions());

        const circle = svg.select("#coupling circle");
        expect(circle.attr("data-source")).toBeNull();
        expect(circle.attr("data-target")).toBeNull();
        expect(circle.attr("data-output")).toBeNull();
        expect(circle.attr("data-input")).toBeNull();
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
