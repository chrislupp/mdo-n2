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

export { Connection, ConnectionValidator, N2Element, isCollapsedContainer } from "./element";
export { N2Data } from "./n2data";
export { N2Template } from "./template";
export { exportSVG } from "./export";
export type { ExportSVGOptions } from "./export";
export { N2_DEFAULT_STYLE, resolveStyle } from "./style";
export type { N2Style, N2StyleInput, N2ProcessStyles } from "./style";
export { estimateTextWidth, layoutDiagram, computeConnectionEndpoints, buildVisibilityMap, remapConnections, remapProcessSteps } from "./layout";
export type { ConnectionEndpoints, WidthMeasurer } from "./layout";
export { renderElement, renderConnection, renderCouplingPoint, renderProcess, measureTextWidth } from "./renderer";
export type { RenderOptions, Process } from "./renderer";
export { convert } from "./convert";
export { validateInput } from "./schema";
export type { N2Input, N2DisciplineInput, N2ConnectionInput, N2TemplateInput } from "./schema";
export { resolveConnections, parseDottedPath } from "./connections";
