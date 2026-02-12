import { N2Element, Connection } from "./element";
import { Selection } from "d3";
import { N2Style, N2StyleInput, resolveStyle } from "./style";
import { layoutDiagram, computeConnectionEndpoints } from "./layout";
import { RenderOptions, renderElement, renderConnection, renderCouplingPoint, measureTextWidth } from "./renderer";


export class N2Data {
    disciplines: N2Element[];
    isDarkMode?: boolean;
    isExportMode?: boolean;
    style?: N2StyleInput;
    annotate?: boolean;

    private _lastXStart = 0;
    private _lastYStart = 0;

    constructor() {
        this.disciplines = [];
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

        // Create connection groups first (so they appear behind elements in the DOM)
        selection.append("g").attr("id", "connections");
        selection.append("g").attr("id", "coupling");

        // Create bound measureWidth callback wrapping renderer.measureTextWidth
        const measureWidth = (element: N2Element, style: N2Style) =>
            measureTextWidth(selection, element.name, style, options.fontFamily);

        // Layout all elements
        layoutDiagram(this.disciplines, xStart, yStart, resolved, measureWidth);

        // Walk all elements (post-order) and render each
        const allConnections: Connection[] = [];
        const renderPostOrder = (elements: N2Element[]) => {
            for (const element of elements) {
                renderPostOrder(element.children);
                renderElement(element, selection, options);
                for (const conn of element.conn) {
                    allConnections.push(conn);
                }
            }
        };
        renderPostOrder(this.disciplines);

        // Compute connection endpoints and render
        const endpoints = computeConnectionEndpoints(allConnections, (id) => this.findElement(id));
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
                    search(el.children);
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
