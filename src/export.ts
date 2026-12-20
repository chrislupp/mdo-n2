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

import { create } from "d3";
import { N2Data } from "./n2data";
import { isCollapsedContainer } from "./element";

export interface ExportSVGOptions {
  padding?: number;
  background?: string;
}

export function exportSVG(data: N2Data, options?: ExportSVGOptions): string {
  const padding = options?.padding ?? 50;
  const background = options?.background;

  // Save and set export mode
  const prevExportMode = data.isExportMode;
  data.isExportMode = true;

  try {
    const svg = create("svg");

    data.createDiagram(padding, padding, svg);

    // Compute bounding box from positioned disciplines
    let maxX = 0;
    let maxY = 0;

    const walk = (elements: N2Data["disciplines"]) => {
      for (const el of elements) {
        maxX = Math.max(maxX, el.x + el.width);
        maxY = Math.max(maxY, el.y + el.height);
        // Hidden children keep stale coordinates — exclude them from the bbox
        if (el.children.length > 0 && !isCollapsedContainer(el)) {
          walk(el.children);
        }
      }
    };
    walk(data.disciplines);

    const width = maxX + padding;
    const height = maxY + padding;

    svg
      .attr("xmlns", "http://www.w3.org/2000/svg")
      .attr("width", width)
      .attr("height", height)
      .attr("viewBox", `0 0 ${width} ${height}`);

    if (background) {
      svg
        .insert("rect", ":first-child")
        .attr("width", "100%")
        .attr("height", "100%")
        .attr("fill", background);
    }

    const node = svg.node();
    if (!node) {
      throw new Error("Failed to create SVG element");
    }

    return new XMLSerializer().serializeToString(node);
  } finally {
    // Restore previous export mode
    data.isExportMode = prevExportMode;
  }
}
