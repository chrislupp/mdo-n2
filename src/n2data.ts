import { N2Element, Connection } from "./element";
import { Selection } from "d3";
import { N2Style, N2StyleInput, resolveStyle } from "./style";


export class N2Data {
    disciplines: N2Element[];
    fontFamily?: string; // Add fontFamily property
    isDarkMode?: boolean; // Add theme awareness
    isExportMode?: boolean; // Add export mode flag
    isEditMode?: boolean; // Add edit mode flag for connection delete buttons
    errorColor?: string; // Add error color for delete buttons
    style?: N2StyleInput; // User-provided style overrides

    constructor() {
        this.disciplines = [];
    }

    /**
     * Resolve the full style, applying backward-compatible property overrides.
     * If `this.fontFamily` is set but `style.text.fontFamily` was not explicitly
     * provided, the legacy property wins. Same for `errorColor` → `deleteButton.color`.
     */
    getResolvedStyle(): N2Style {
        const resolved = resolveStyle(this.style);

        // Backward compat: fontFamily legacy property
        if (this.fontFamily && !(this.style?.text?.fontFamily)) {
            resolved.text.fontFamily = this.fontFamily;
        }

        // Backward compat: errorColor legacy property
        if (this.errorColor && !(this.style?.deleteButton?.color)) {
            resolved.deleteButton.color = this.errorColor;
        }

        return resolved;
    }

    createDiagram(x_start: number, y_start: number, selection: Selection<any, any, any, any>) {
        const connections: Connection[] = [];
        const resolved = this.getResolvedStyle();

        // Create connection groups first (so they appear behind elements in the DOM)
        selection.append("g").attr("id", "connections");
        selection.append("g").attr("id", "coupling");

        let currentX = x_start;
        let currentY = y_start;

        // Process each discipline and its children recursively
        for (const discipline of this.disciplines) {
            this.processElement(discipline, currentX, currentY, selection, connections, resolved);
            currentX += discipline.width;
            currentY += discipline.height;
        }

        // Draw all connections after elements are drawn
        this.drawConnections(connections, selection, resolved);
    }

    private processElement(element: N2Element, x: number, y: number, selection: Selection<any, any, any, any>, connections: Connection[], resolved: N2Style) {
        // Set element position
        element.x = x;
        element.y = y;

        // Set element properties
        element.fontFamily = this.fontFamily;
        element.isDarkMode = this.isDarkMode;
        element.isExportMode = this.isExportMode;
        element.resolvedStyle = resolved;

        // Calculate dimensions for groups/partitions based on children
        if (element.type === "group" || element.type === "partition") {
            let totalWidth = 0;
            let totalHeight = 0;

            for (const child of element.children) {
                totalWidth += child.width;
                totalHeight += child.height;
            }

            element.width = totalWidth;
            element.height = totalHeight;
        }

        // Process children first
        let childX = x;
        let childY = y;

        for (const child of element.children) {
            this.processElement(child, childX, childY, selection, connections, resolved);
            childX += child.width;
            childY += child.height;
        }

        // Draw elements after processing children (so groups/partitions frame their children properly)
        element.draw(selection);

        // Collect connections from this element
        for (const conn of element.conn) {
            connections.push(conn);
        }
    }

    private drawConnections(connections: Connection[], selection: Selection<any, any, any, any>, resolved: N2Style) {
        for (const conn of connections) {
            const d1 = selection.select("#" + conn.sourceElementId);
            const d2 = selection.select("#" + conn.targetElementId);

            const x1 = parseFloat(d1.attr("x")) || 0;
            const y1 = parseFloat(d1.attr("y")) || 0;
            const w1 = parseFloat(d1.attr("width")) || 0;
            const h1 = parseFloat(d1.attr("height")) || 0;

            const x2 = parseFloat(d2.attr("x")) || 0;
            const y2 = parseFloat(d2.attr("y")) || 0;
            const w2 = parseFloat(d2.attr("width")) || 0;
            const h2 = parseFloat(d2.attr("height")) || 0;

            if (x1 < x2) {
                this.draw_connection(x1 + w1, y1 + h1 / 2, x2 + w2 / 2, y2, selection, conn.sourceElementId, conn.targetElementId, conn.outputName, conn.inputName, resolved);
            } else {
                this.draw_connection(x1, y1 + h1 / 2, x2 + w2 / 2, y2 + h2, selection, conn.sourceElementId, conn.targetElementId, conn.outputName, conn.inputName, resolved);
            }
        }
    }

    draw_connection(x_start: number,
        y_start: number,
        x_end: number,
        y_end: number,
        selection: Selection<any, any, any, any>,
        sourceId?: string,
        targetId?: string,
        outputName?: string,
        inputName?: string,
        resolved?: N2Style) {

        const s = resolved || this.getResolvedStyle();

        let conn_group = selection.select<SVGGElement>(`#connections`);
        let couple_group = selection.select<SVGGElement>(`#coupling`);

        const points: [number, number][] = [
            [x_start, y_start],
            [x_end, y_start],
            [x_end, y_end],
        ];

        // convert points array to a string for the "points" attribute
        const pointsStr = points.map(([x, y]) => `${x},${y}`).join(" ");

        conn_group.append("polyline")
            .attr("points", pointsStr)
            .attr("fill", "none")
            .attr("stroke", s.connection.lineColor)
            .attr("stroke-width", s.connection.lineWidth);

        // Render different coupling points based on edit mode
        if (this.isEditMode) {
            // Edit mode: Red circle with X icon for deletion
            const deleteGroup = couple_group.append('g')
                .attr('class', 'connection-delete-button')
                .attr('transform', `translate(${x_end}, ${y_start})`)
                .attr('data-source', sourceId || '')
                .attr('data-target', targetId || '')
                .attr('data-output', outputName || '')
                .attr('data-input', inputName || '')
                .style('pointer-events', 'all');

            deleteGroup.append('circle')
                .attr('r', s.deleteButton.radius)
                .attr('fill', this.isDarkMode ? s.deleteButton.darkBackground : s.deleteButton.lightBackground)
                .attr('stroke', s.deleteButton.color)
                .attr('stroke-width', s.deleteButton.strokeWidth);

            deleteGroup.append('path')
                .attr('d', 'M-4,-4 L4,4 M-4,4 L4,-4')
                .attr('stroke', s.deleteButton.color)
                .attr('stroke-width', s.deleteButton.iconStrokeWidth)
                .attr('stroke-linecap', 'round');
        } else {
            // View mode: Gray circle matching connection line
            couple_group.append('circle')
                .attr('cx', x_end)
                .attr('cy', y_start)
                .attr('r', s.couplingPoint.radius)
                .attr('stroke', s.couplingPoint.stroke)
                .attr('stroke-width', s.couplingPoint.strokeWidth)
                .attr('fill', s.couplingPoint.fill)
                .style('pointer-events', 'all')
                .call(circle => {
                    if (sourceId && targetId) {
                        circle
                            .attr('data-source', sourceId)
                            .attr('data-target', targetId)
                            .attr('data-output', outputName || 'output')
                            .attr('data-input', inputName || 'input');
                    }
                });
        }
    }

    find_element(id: string): N2Element | null {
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

    draw_connections(selection: d3.Selection<SVGGElement, unknown, null, undefined>) {
        // Draw connections between disciplines
        this.disciplines.forEach((disc) => {
            if (disc.conn) {
                disc.conn.forEach((connection: Connection) => {
                    const target = this.find_element(connection.targetElementId);
                    if (target) {
                        const sourceRect = selection.select(`rect#${connection.sourceElementId}`);
                        const targetRect = selection.select(`rect#${connection.targetElementId}`);
                        if (sourceRect.node() && targetRect.node()) {
                            const sourceX = parseFloat(sourceRect.attr("x")) + parseFloat(sourceRect.attr("width")) / 2;
                            const sourceY = parseFloat(sourceRect.attr("y")) + parseFloat(sourceRect.attr("height")) / 2;
                            const targetX = parseFloat(targetRect.attr("x")) + parseFloat(targetRect.attr("width")) / 2;
                            const targetY = parseFloat(targetRect.attr("y")) + parseFloat(targetRect.attr("height")) / 2;

                            // Draw line
                            selection.append("line")
                                .attr("x1", sourceX)
                                .attr("y1", sourceY)
                                .attr("x2", targetX)
                                .attr("y2", targetY)
                                .style("stroke", "#FFCB05")
                                .style("stroke-width", 2)
                                .style("pointer-events", "none");

                            // Draw circle at midpoint
                            const midX = (sourceX + targetX) / 2;
                            const midY = (sourceY + targetY) / 2;
                            selection.append("circle")
                                .attr("cx", midX)
                                .attr("cy", midY)
                                .attr("r", 5)
                                .attr("fill", "#FFCB05")
                                .attr("stroke", "none")
                                .attr("data-source", connection.sourceElementId)
                                .attr("data-target", connection.targetElementId)
                                .attr("data-output", connection.outputName)
                                .attr("data-input", connection.inputName);
                        }
                    }
                });
            }
        });
    }
}