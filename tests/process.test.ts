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
import { renderProcess, RenderOptions } from "../src/renderer";
import { N2Data } from "../src/n2data";
import { N2_DEFAULT_STYLE } from "../src/style";
import { createSvgSelection, makeElement } from "./setup";

function defaultOptions(overrides?: Partial<RenderOptions>): RenderOptions {
    return { style: N2_DEFAULT_STYLE, ...overrides };
}

// ---------------------------------------------------------------------------
// renderProcess
// ---------------------------------------------------------------------------
describe("renderProcess", () => {
    function setupSvgWithElements() {
        const svg = createSvgSelection();
        svg.append("g").attr("id", "processes");

        const a = makeElement("A", "a", "explicit");
        a.x = 0; a.y = 0; a.width = 80; a.height = 44;
        const b = makeElement("B", "b", "explicit");
        b.x = 80; b.y = 44; b.width = 80; b.height = 44;
        const c = makeElement("C", "c", "explicit");
        c.x = 160; c.y = 88; c.width = 80; c.height = 44;

        const elements = [a, b, c];
        const findElement = (id: string) => elements.find(e => e.id === id) || null;

        return { svg, findElement };
    }

    it("draws HV path segments between consecutive elements", () => {
        const { svg, findElement } = setupSvgWithElements();

        renderProcess(
            { steps: ["a", "b", "c"] },
            findElement,
            svg,
            defaultOptions(),
        );

        const paths = svg.select("#processes").selectAll("path");
        expect(paths.size()).toBe(2);
    });

    it("uses HV routing (horizontal then vertical to target edge)", () => {
        const { svg, findElement } = setupSvgWithElements();

        renderProcess(
            { steps: ["a", "b"] },
            findElement,
            svg,
            defaultOptions(),
        );

        const path = svg.select("#processes path");
        const d = path.attr("d");
        // a center: (40, 22), b center: (120, 66), b top edge y: 44
        // HV path stops at target top edge: M 40,22 L 120,22 L 120,44
        expect(d).toBe("M 40,22 L 120,22 L 120,44");
    });

    it("adds arrowhead marker by default", () => {
        const { svg, findElement } = setupSvgWithElements();

        renderProcess(
            { steps: ["a", "b"] },
            findElement,
            svg,
            defaultOptions(),
        );

        const path = svg.select("#processes path");
        expect(path.attr("marker-end")).toBe("url(#process-arrow)");

        const marker = svg.select("defs #process-arrow");
        expect(marker.empty()).toBe(false);
    });

    it("adds arrowhead when arrow is explicitly true", () => {
        const { svg, findElement } = setupSvgWithElements();

        renderProcess(
            { steps: ["a", "b"], arrow: true },
            findElement,
            svg,
            defaultOptions(),
        );

        const path = svg.select("#processes path");
        expect(path.attr("marker-end")).toBe("url(#process-arrow)");
    });

    it("omits arrowhead when arrow is false", () => {
        const { svg, findElement } = setupSvgWithElements();

        renderProcess(
            { steps: ["a", "b"], arrow: false },
            findElement,
            svg,
            defaultOptions(),
        );

        const path = svg.select("#processes path");
        expect(path.attr("marker-end")).toBeNull();
    });

    it("uses style-driven line color and width", () => {
        const { svg, findElement } = setupSvgWithElements();
        const style = {
            ...N2_DEFAULT_STYLE,
            process: { lineColor: "#ff0000", lineWidth: 3 },
        };

        renderProcess(
            { steps: ["a", "b"] },
            findElement,
            svg,
            { style },
        );

        const path = svg.select("#processes path");
        expect(path.attr("stroke")).toBe("#ff0000");
        expect(path.attr("stroke-width")).toBe("3");
    });

    it("skips segments when an element ID is not found", () => {
        const { svg, findElement } = setupSvgWithElements();

        renderProcess(
            { steps: ["a", "missing", "b"] },
            findElement,
            svg,
            defaultOptions(),
        );

        // "a" -> "missing" skipped, "missing" -> "b" skipped
        const paths = svg.select("#processes").selectAll("path");
        expect(paths.size()).toBe(0);
    });

    it("handles single-step process (no segments drawn)", () => {
        const { svg, findElement } = setupSvgWithElements();

        renderProcess(
            { steps: ["a"] },
            findElement,
            svg,
            defaultOptions(),
        );

        const paths = svg.select("#processes").selectAll("path");
        expect(paths.size()).toBe(0);
    });

    it("handles empty steps array", () => {
        const { svg, findElement } = setupSvgWithElements();

        renderProcess(
            { steps: [] },
            findElement,
            svg,
            defaultOptions(),
        );

        const paths = svg.select("#processes").selectAll("path");
        expect(paths.size()).toBe(0);
    });
});

// ---------------------------------------------------------------------------
// N2Data.addProcess
// ---------------------------------------------------------------------------
describe("N2Data.addProcess", () => {
    it("adds a process with default arrow", () => {
        const data = new N2Data();
        data.addProcess(["a", "b", "c"]);
        expect(data.processes).toHaveLength(1);
        expect(data.processes[0].steps).toEqual(["a", "b", "c"]);
        expect(data.processes[0].arrow).toBeUndefined();
    });

    it("adds a process with arrow explicitly set", () => {
        const data = new N2Data();
        data.addProcess(["a", "b"], false);
        expect(data.processes[0].arrow).toBe(false);
    });

    it("supports multiple processes", () => {
        const data = new N2Data();
        data.addProcess(["a", "b"]);
        data.addProcess(["c", "d"]);
        expect(data.processes).toHaveLength(2);
    });
});

// ---------------------------------------------------------------------------
// N2Data.createDiagram with processes
// ---------------------------------------------------------------------------
describe("N2Data.createDiagram with processes", () => {
    it("creates #processes group", () => {
        const svg = createSvgSelection();
        const data = new N2Data();
        const a = makeElement("A", "a", "explicit");
        const b = makeElement("B", "b", "explicit");
        data.disciplines.push(a, b);
        data.createDiagram(0, 0, svg);

        expect(svg.select("#processes").empty()).toBe(false);
    });

    it("renders process paths when processes are defined", () => {
        const svg = createSvgSelection();
        const data = new N2Data();
        const a = makeElement("A", "a", "explicit");
        const b = makeElement("B", "b", "explicit");
        data.disciplines.push(a, b);
        data.addProcess(["a", "b"]);
        data.createDiagram(0, 0, svg);

        const paths = svg.select("#processes").selectAll("path");
        expect(paths.size()).toBe(1);
    });

    it("#coupling group appears after #processes in DOM (renders on top)", () => {
        const svg = createSvgSelection();
        const data = new N2Data();
        const a = makeElement("A", "a", "explicit");
        const b = makeElement("B", "b", "explicit");
        data.disciplines.push(a, b);
        data.addProcess(["a", "b"]);
        data.createDiagram(0, 0, svg);

        const groups = svg.selectAll("g").nodes();
        const processIdx = groups.findIndex((g: any) => g.getAttribute("id") === "processes");
        const couplingIdx = groups.findIndex((g: any) => g.getAttribute("id") === "coupling");
        expect(couplingIdx).toBeGreaterThan(processIdx);
    });

    it("processes persist through redraw", () => {
        const svg = createSvgSelection();
        const data = new N2Data();
        const a = makeElement("A", "a", "explicit");
        const b = makeElement("B", "b", "explicit");
        data.disciplines.push(a, b);
        data.addProcess(["a", "b"]);
        data.createDiagram(0, 0, svg);

        data.redraw(svg);

        const paths = svg.select("#processes").selectAll("path");
        expect(paths.size()).toBe(1);
    });
});
