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
