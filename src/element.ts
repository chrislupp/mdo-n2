import { Selection } from "d3";
import { N2Style, N2_DEFAULT_STYLE } from "./style";

export class Connection {
    sourceElementId: string;
    targetElementId: string;
    outputName: string;
    inputName: string;

    constructor(sourceElementId: string, targetElementId: string, outputName: string, inputName: string) {
        this.sourceElementId = sourceElementId;
        this.targetElementId = targetElementId;
        this.outputName = outputName;
        this.inputName = inputName;
    }

    // Legacy support for old connections (will be removed)
    get id1(): string { return this.sourceElementId; }
    get id2(): string { return this.targetElementId; }
}

// Validation functions for connections
export class ConnectionValidator {
    static validateConnection(
        sourceElement: N2Element,
        targetElement: N2Element,
        outputName: string,
        inputName: string
    ): { valid: boolean; error?: string } {
        // Check if source element has the specified output
        if (!sourceElement.outputs.includes(outputName)) {
            return { valid: false, error: `Output '${outputName}' not found on element '${sourceElement.name}'` };
        }

        // Check if target element has the specified input
        if (!targetElement.inputs.includes(inputName)) {
            return { valid: false, error: `Input '${inputName}' not found on element '${targetElement.name}'` };
        }

        // Check if connection already exists
        const existingConnection = sourceElement.conn.find(conn =>
            conn.targetElementId === targetElement.id &&
            conn.outputName === outputName &&
            conn.inputName === inputName
        );

        if (existingConnection) {
            return { valid: false, error: `Connection already exists from '${outputName}' to '${inputName}'` };
        }

        // Check for self-connections (element to itself)
        if (sourceElement.id === targetElement.id) {
            return { valid: false, error: "Cannot connect an element to itself" };
        }

        return { valid: true };
    }

    static validateElementInputsOutputs(element: N2Element): { valid: boolean; errors: string[] } {
        const errors: string[] = [];

        // Check for duplicate inputs
        const duplicateInputs = element.inputs.filter((input, index) =>
            element.inputs.indexOf(input) !== index
        );
        if (duplicateInputs.length > 0) {
            errors.push(`Duplicate inputs found: ${duplicateInputs.join(', ')}`);
        }

        // Check for duplicate outputs
        const duplicateOutputs = element.outputs.filter((output, index) =>
            element.outputs.indexOf(output) !== index
        );
        if (duplicateOutputs.length > 0) {
            errors.push(`Duplicate outputs found: ${duplicateOutputs.join(', ')}`);
        }

        // Check for empty names
        if (element.inputs.some(input => !input.trim())) {
            errors.push("Input names cannot be empty");
        }
        if (element.outputs.some(output => !output.trim())) {
            errors.push("Output names cannot be empty");
        }

        return { valid: errors.length === 0, errors };
    }
}


export class N2Element {
    name: string;
    id: string;

    // type of element
    type: string;

    // inputs and outputs for the element (only applicable for disciplines)
    inputs: string[];
    outputs: string[];

    // children and connections within this element
    children: N2Element[];
    conn: Connection[];

    // geometric information (for drawing)
    x: number;
    y: number;
    width: number;
    height: number;
    radius: number;

    fontFamily?: string; // Add fontFamily property
    isDarkMode?: boolean; // Add theme awareness
    isExportMode?: boolean; // Add export mode flag
    widthMeasured?: boolean; // Track if width has been precisely measured
    elementClassId?: string; // Link to library element for auto-updates
    resolvedStyle?: N2Style; // Resolved style for rendering

    constructor(name: string, id: string, type: string) {
        this.name = name;
        this.id = id;
        this.type = type;

        this.children = [];
        this.inputs = [];
        this.outputs = [];
        this.conn = [];

        this.x = 0
        this.y = 0

        this.width = this.calculateTextWidth(name);
        this.height = N2_DEFAULT_STYLE.text.fontSize + N2_DEFAULT_STYLE.dimensions.paddingVertical;
        this.radius = N2_DEFAULT_STYLE.dimensions.cornerRadius;
        this.widthMeasured = false;
    }

    // Calculate width based on text length
    private calculateTextWidth(text: string): number {
        const s = this.resolvedStyle || N2_DEFAULT_STYLE;
        const minWidth = s.dimensions.minWidth;
        const maxWidth = s.dimensions.maxWidth;
        const padding = s.dimensions.paddingHorizontal;

        // Use a rough estimate: average character width * text length + padding
        // This is more reliable than trying to measure DOM elements in constructor
        const fontSize = s.text.fontSize;
        const avgCharWidth = fontSize * 0.7; // Consistent with precise measurement
        const textWidth = text.length * avgCharWidth;
        const totalWidth = Math.ceil(textWidth + padding);

        // Constrain to min/max bounds
        return Math.max(minWidth, Math.min(maxWidth, totalWidth));
    }

    // Method to recalculate width if name changes
    updateWidth(): void {
        this.width = this.calculateTextWidth(this.name);
        this.widthMeasured = false; // Reset flag to allow precise measurement on next draw
    }

    // More precise text width measurement using SVG context
    private measureTextWidth(selection: Selection<any, any, any, any>, text: string): number {
        const s = this.resolvedStyle || N2_DEFAULT_STYLE;
        const minWidth = s.dimensions.minWidth;
        const maxWidth = s.dimensions.maxWidth;
        const padding = s.dimensions.paddingHorizontal;

        // Create a temporary text element to measure actual width
        const tempText = selection.append("text")
            .style("font-family", this.fontFamily || s.text.fontFamily)
            .style("font-size", `${s.text.fontSize}px`)
            .style("font-weight", s.text.fontWeight)
            .style("visibility", "hidden")
            .text(text);

        const textNode = tempText.node();
        let textWidth = 0;

        if (textNode) {
            try {
                textWidth = (textNode as SVGTextElement).getBBox().width;
            } catch (e) {
                // Fallback to character-based calculation if getBBox fails
                const fontSize = s.text.fontSize;
                const avgCharWidth = fontSize * 0.7;
                textWidth = text.length * avgCharWidth;
            }
        }

        // Remove temporary text element
        tempText.remove();

        const totalWidth = Math.ceil(textWidth + padding);
        return Math.max(minWidth, Math.min(maxWidth, totalWidth));
    }

    draw(selection: Selection<any, any, any, any>) {
        const s = this.resolvedStyle || N2_DEFAULT_STYLE;

        // Recompute height from style so changes after construction take effect
        if (this.type !== "group" && this.type !== "partition") {
            this.height = s.text.fontSize + s.dimensions.paddingVertical;
        }

        // Resolve stroke color from element type
        const typeKey = this.type as keyof typeof s.elements;
        let strokeColor = (s.elements[typeKey]?.strokeColor) || s.elements.discipline.strokeColor;
        let fillColor: string;
        let stroke = s.dimensions.strokeWidth;

        // For export mode, always use export fill
        if (this.isExportMode) {
            fillColor = s.fill.exportMode;
        } else {
            // Use glassmorphism fills for display mode
            fillColor = this.isDarkMode ? s.fill.darkMode : s.fill.lightMode;
        }

        // Only measure width precisely once to prevent changes during connection additions
        if (this.type !== "group" && this.type !== "partition" && !this.widthMeasured) {
            this.width = this.measureTextWidth(selection, this.name);
            this.widthMeasured = true;
        }

        // determine the width and height for groups and partitions
        if (this.type == "group" || this.type == "partition") {
            this.width = 0;
            this.height = 0;

            for (let discipline of this.children) {
                this.width += discipline.width;
                this.height += discipline.height;
            }
        } else if (this.type == "optimizer" || this.type == "solver") {
            this.radius = this.height / 2;
        }

        if (this.width > 0 && this.height > 0) {
            // Create a group for the element
            const elementGroup = selection.append("g")
                .attr("class", "element-group")
                .attr("data-element-id", this.id);

            const isContainer = this.type === "group" || this.type === "partition";

            const rect = elementGroup.append("rect")
                .attr("id", this.id)
                .attr("x", this.x)
                .attr("y", this.y)
                .attr("width", this.width)
                .attr("height", this.height)
                .attr("rx", this.radius)
                .attr("ry", this.radius)
                .style("fill", isContainer ? s.fill.groupFill : fillColor)
                .style("stroke", strokeColor)
                .style("stroke-width", stroke)
                .style("pointer-events", "all");

            // Add glassmorphism effects for display mode (not export)
            if (!this.isExportMode && !isContainer) {
                rect.style("backdrop-filter", `blur(${s.glassmorphism.backdropBlur})`)
                    .style("-webkit-backdrop-filter", `blur(${s.glassmorphism.backdropBlur})`)
                    .style("border", s.glassmorphism.border);
            }

            if (this.type == "partition") {
                rect.style("stroke-dasharray", s.dimensions.partitionDashPattern);
            }

            if (!isContainer) {
                elementGroup.append("text")
                    .attr("class", "element-text")
                    .attr("data-element-id", this.id)
                    .attr("x", this.x + this.width / 2)
                    .attr("y", this.y + this.height / 2)
                    .style("text-anchor", "middle")
                    .attr("dominant-baseline", "middle")
                    .style("pointer-events", "none")
                    .style("font-family", this.fontFamily || s.text.fontFamily)
                    .style("font-size", `${s.text.fontSize}px`)
                    .style("font-weight", s.text.fontWeight)
                    .style("fill", this.isDarkMode ? s.text.darkColor : s.text.lightColor)
                    .text(this.name);
            }
        }
    }

    // Legacy method for backwards compatibility (will be removed)
    add_connection(id1: string, id2: string) {
        // For now, create a basic connection with placeholder input/output names
        // This will be replaced by the new addConnection method
        this.conn.push(new Connection(id1, id2, "output", "input"));
    }

    // New method for adding connections with specific inputs/outputs
    addConnection(targetElementId: string, outputName: string, inputName: string): boolean {
        const connection = new Connection(this.id, targetElementId, outputName, inputName);

        // Check if connection already exists
        const exists = this.conn.some(conn =>
            conn.targetElementId === targetElementId &&
            conn.outputName === outputName &&
            conn.inputName === inputName
        );

        if (!exists) {
            this.conn.push(connection);
            return true;
        }
        return false;
    }

    // Method to remove a connection
    removeConnection(targetElementId: string, outputName: string, inputName: string): boolean {
        const index = this.conn.findIndex(conn =>
            conn.targetElementId === targetElementId &&
            conn.outputName === outputName &&
            conn.inputName === inputName
        );

        if (index !== -1) {
            this.conn.splice(index, 1);
            return true;
        }
        return false;
    }

    // Method to add an input
    addInput(inputName: string): boolean {
        if (!this.inputs.includes(inputName) && inputName.trim()) {
            this.inputs.push(inputName.trim());
            return true;
        }
        return false;
    }

    // Method to add an output
    addOutput(outputName: string): boolean {
        if (!this.outputs.includes(outputName) && outputName.trim()) {
            this.outputs.push(outputName.trim());
            return true;
        }
        return false;
    }

    // Method to remove an input
    removeInput(inputName: string): boolean {
        const index = this.inputs.indexOf(inputName);
        if (index !== -1) {
            this.inputs.splice(index, 1);
            // Remove any connections that used this input
            this.conn = this.conn.filter(conn => conn.inputName !== inputName);
            return true;
        }
        return false;
    }

    // Method to remove an output
    removeOutput(outputName: string): boolean {
        const index = this.outputs.indexOf(outputName);
        if (index !== -1) {
            this.outputs.splice(index, 1);
            // Remove any connections that used this output
            this.conn = this.conn.filter(conn => conn.outputName !== outputName);
            return true;
        }
        return false;
    }
}