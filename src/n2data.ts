import { N2Element, Connection } from "./element";
import { Selection } from "d3";
import { N2Style, N2StyleInput, resolveStyle } from "./style";
import { layoutDiagram, computeConnectionEndpoints } from "./layout";
import { RenderOptions, renderElement, renderConnection, renderCouplingPoint, measureTextWidth } from "./renderer";


export class N2Data {
    disciplines: N2Element[];
    isDarkMode?: boolean;
    isExportMode?: boolean;
    isEditMode?: boolean;
    style?: N2StyleInput;

    constructor() {
        this.disciplines = [];
    }

    getResolvedStyle(): N2Style {
        return resolveStyle(this.style);
    }

    createDiagram(xStart: number, yStart: number, selection: Selection<any, any, any, any>) {
        const resolved = this.getResolvedStyle();

        const options: RenderOptions = {
            style: resolved,
            isDarkMode: this.isDarkMode,
            isExportMode: this.isExportMode,
            isEditMode: this.isEditMode,
            fontFamily: resolved.text.fontFamily,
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
