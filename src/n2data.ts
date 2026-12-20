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
import { N2Template } from "./template";
import { Selection } from "d3";
import { N2Style, N2StyleInput, resolveStyle } from "./style";
import { layoutDiagram, computeConnectionEndpoints, buildVisibilityMap, remapConnections, remapProcessSteps } from "./layout";
import { RenderOptions, renderElement, renderConnection, renderCouplingPoint, measureTextWidth, Process, renderProcess } from "./renderer";


export class N2Data {
    disciplines: N2Element[];
    templates: N2Template[];
    processes: Process[];
    isDarkMode?: boolean;
    isExportMode?: boolean;
    style?: N2StyleInput;
    annotate?: boolean;

    private _lastXStart = 0;
    private _lastYStart = 0;

    constructor() {
        this.disciplines = [];
        this.templates = [];
        this.processes = [];
    }

    addProcess(steps: string[], arrow?: boolean): void {
        this.processes.push({ steps, arrow });
    }

    getResolvedStyle(): N2Style {
        return resolveStyle(this.style);
    }

    createDiagram(xStart: number, yStart: number, selection: Selection<any, any, any, any>) {
        this._lastXStart = xStart;
        this._lastYStart = yStart;

        const resolved = this.getResolvedStyle();

        const options: RenderOptions = {
            style: resolved,
            isDarkMode: this.isDarkMode,
            isExportMode: this.isExportMode,
            fontFamily: resolved.text.fontFamily,
            annotate: this.annotate,
        };

        // Auto-populate inputs/outputs on solver/driver elements from connections
        this._resolveConnectionPorts();

        // Create groups in render order (connections behind processes, coupling on top)
        selection.append("g").attr("id", "connections");
        selection.append("g").attr("id", "processes");
        selection.append("g").attr("id", "coupling");

        // Create bound measureWidth callback wrapping renderer.measureTextWidth
        const measureWidth = (element: N2Element, style: N2Style) =>
            measureTextWidth(selection, element.name, style, options.fontFamily);

        // Layout all elements
        layoutDiagram(this.disciplines, xStart, yStart, resolved, measureWidth);

        const vis = buildVisibilityMap(this.disciplines);

        // Walk all elements (post-order) and render each visible one.
        // Connections are collected from the FULL tree — sources may be hidden
        // inside a collapsed container and get remapped to its cell below.
        const allConnections: Connection[] = [];
        const collectConnections = (elements: N2Element[]) => {
            for (const element of elements) {
                collectConnections(element.children);
                allConnections.push(...element.conn);
            }
        };
        const renderPostOrder = (elements: N2Element[]) => {
            for (const element of elements) {
                if (isCollapsedContainer(element)) {
                    collectConnections(element.children);
                } else {
                    renderPostOrder(element.children);
                }
                renderElement(element, selection, options);
                allConnections.push(...element.conn);
            }
        };
        renderPostOrder(this.disciplines);

        // Render process lines, remapping steps hidden by collapsed containers
        for (const process of this.processes) {
            const steps = remapProcessSteps(process.steps, vis);
            renderProcess({ steps, arrow: process.arrow }, (id) => this.findElement(id), selection, options);
        }

        // Compute connection endpoints and render
        const endpoints = computeConnectionEndpoints(remapConnections(allConnections, vis), (id) => this.findElement(id));
        for (const ep of endpoints) {
            renderConnection(ep, selection, options);
            renderCouplingPoint(ep, selection, options);
        }
    }

    findElementAt(x: number, y: number): N2Element | null {
        let hit: N2Element | null = null;
        const search = (elements: N2Element[]) => {
            for (const el of elements) {
                if (
                    x >= el.x && x <= el.x + el.width &&
                    y >= el.y && y <= el.y + el.height
                ) {
                    hit = el;
                    // Hidden children keep stale coordinates — never hit-test them
                    if (!isCollapsedContainer(el)) search(el.children);
                }
            }
        };
        search(this.disciplines);
        return hit;
    }

    redraw(selection: Selection<any, any, any, any>): void {
        selection.selectAll("*").remove();
        this.createDiagram(this._lastXStart, this._lastYStart, selection);
    }

    private static _autoPopulateTypes = new Set(["solver", "driver"]);

    private _resolveConnectionPorts(): void {
        const walk = (elements: N2Element[]) => {
            for (const el of elements) {
                walk(el.children);
                for (const conn of el.conn) {
                    // Auto-add output on solver/driver source
                    if (N2Data._autoPopulateTypes.has(el.type) && conn.outputName) {
                        el.addOutput(conn.outputName);
                    }
                    // Auto-add input on solver/driver target
                    const target = this.findElement(conn.targetElementId);
                    if (target && N2Data._autoPopulateTypes.has(target.type) && conn.inputName) {
                        target.addInput(conn.inputName);
                    }
                }
            }
        };
        walk(this.disciplines);
    }

    findElement(id: string): N2Element | null {
        const searchInElements = (elements: N2Element[]): N2Element | null => {
            for (const element of elements) {
                if (element.id === id) return element;
                if (element.children) {
                    const found = searchInElements(element.children);
                    if (found) return found;
                }
            }
            return null;
        };
        return searchInElements(this.disciplines);
    }
}
