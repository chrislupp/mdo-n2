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

import { N2_DEFAULT_STYLE } from "./style";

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
}

export class ConnectionValidator {
    static validateConnection(
        sourceElement: N2Element,
        targetElement: N2Element,
        outputName: string,
        inputName: string
    ): { valid: boolean; error?: string } {
        if (!sourceElement.outputs.includes(outputName)) {
            return { valid: false, error: `Output '${outputName}' not found on element '${sourceElement.name}'` };
        }

        if (!targetElement.inputs.includes(inputName)) {
            return { valid: false, error: `Input '${inputName}' not found on element '${targetElement.name}'` };
        }

        const existingConnection = sourceElement.conn.find(conn =>
            conn.targetElementId === targetElement.id &&
            conn.outputName === outputName &&
            conn.inputName === inputName
        );

        if (existingConnection) {
            return { valid: false, error: `Connection already exists from '${outputName}' to '${inputName}'` };
        }

        if (sourceElement.id === targetElement.id) {
            return { valid: false, error: "Cannot connect an element to itself" };
        }

        return { valid: true };
    }

    static validateElementInputsOutputs(element: N2Element): { valid: boolean; errors: string[] } {
        const errors: string[] = [];

        const duplicateInputs = element.inputs.filter((input, index) =>
            element.inputs.indexOf(input) !== index
        );
        if (duplicateInputs.length > 0) {
            errors.push(`Duplicate inputs found: ${duplicateInputs.join(', ')}`);
        }

        const duplicateOutputs = element.outputs.filter((output, index) =>
            element.outputs.indexOf(output) !== index
        );
        if (duplicateOutputs.length > 0) {
            errors.push(`Duplicate outputs found: ${duplicateOutputs.join(', ')}`);
        }

        if (element.inputs.some(input => !input.trim())) {
            errors.push("Input names cannot be empty");
        }
        if (element.outputs.some(output => !output.trim())) {
            errors.push("Output names cannot be empty");
        }

        return { valid: errors.length === 0, errors };
    }
}


/** True for a group/partition that is currently collapsed to a single cell. */
export function isCollapsedContainer(element: N2Element): boolean {
    return (element.type === "group" || element.type === "partition") && element.collapsed === true;
}

export class N2Element {
    name: string;
    id: string;
    type: string;
    templateId?: string;
    collapsed?: boolean;

    inputs: string[];
    outputs: string[];

    children: N2Element[];
    conn: Connection[];

    x: number;
    y: number;
    width: number;
    height: number;
    radius: number;

    constructor(name: string, id: string, type: string) {
        this.name = name;
        this.id = id;
        this.type = type;

        this.children = [];
        this.inputs = [];
        this.outputs = [];
        this.conn = [];

        this.x = 0;
        this.y = 0;

        // Inline width estimate using default style constants
        const s = N2_DEFAULT_STYLE;
        const avgCharWidth = s.text.fontSize * 0.7;
        const textWidth = name.length * avgCharWidth;
        const totalWidth = Math.ceil(textWidth + s.dimensions.paddingHorizontal);
        this.width = Math.max(s.dimensions.minWidth, Math.min(s.dimensions.maxWidth, totalWidth));

        this.height = s.text.fontSize + s.dimensions.paddingVertical;
        this.radius = s.dimensions.cornerRadius;
    }

    addConnection(targetElementId: string, outputName: string, inputName: string): boolean {
        const connection = new Connection(this.id, targetElementId, outputName, inputName);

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

    addInput(inputName: string): boolean {
        if (!this.inputs.includes(inputName) && inputName.trim()) {
            this.inputs.push(inputName.trim());
            return true;
        }
        return false;
    }

    addOutput(outputName: string): boolean {
        if (!this.outputs.includes(outputName) && outputName.trim()) {
            this.outputs.push(outputName.trim());
            return true;
        }
        return false;
    }

    removeInput(inputName: string): boolean {
        const index = this.inputs.indexOf(inputName);
        if (index !== -1) {
            this.inputs.splice(index, 1);
            this.conn = this.conn.filter(conn => conn.inputName !== inputName);
            return true;
        }
        return false;
    }

    removeOutput(outputName: string): boolean {
        const index = this.outputs.indexOf(outputName);
        if (index !== -1) {
            this.outputs.splice(index, 1);
            this.conn = this.conn.filter(conn => conn.outputName !== outputName);
            return true;
        }
        return false;
    }
}
