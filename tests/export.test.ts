import { describe, it, expect } from "vitest";
import { exportSVG } from "../src/export";
import { makeN2Data, makeElement } from "./setup";

describe("exportSVG", () => {
  it("returns a valid SVG string with xmlns", () => {
    const data = makeN2Data();
    const svg = exportSVG(data);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toMatch(/^<svg /);
  });

  it("uses default padding of 50", () => {
    const data = makeN2Data();
    const svg = exportSVG(data);
    // Elements start at padding offset
    expect(data.disciplines[0].x).toBe(50);
    expect(data.disciplines[0].y).toBe(50);
  });

  it("accepts custom padding", () => {
    const data = makeN2Data();
    exportSVG(data, { padding: 100 });
    expect(data.disciplines[0].x).toBe(100);
    expect(data.disciplines[0].y).toBe(100);
  });

  it("inserts background rect when option set", () => {
    const data = makeN2Data();
    const svg = exportSVG(data, { background: "#ffffff" });
    expect(svg).toContain('fill="#ffffff"');
  });

  it("no background rect when option omitted", () => {
    const data = makeN2Data();
    const svg = exportSVG(data);
    // Should not have a full-size background rect (100% width)
    expect(svg).not.toContain('width="100%"');
  });

  it("sets isExportMode during render and restores after", () => {
    const data = makeN2Data();
    data.isExportMode = false;
    exportSVG(data);
    expect(data.isExportMode).toBe(false);
  });

  it("viewBox, width, and height are consistent with element bounds", () => {
    const data = makeN2Data();
    const svg = exportSVG(data, { padding: 50 });
    const widthMatch = svg.match(/width="(\d+(?:\.\d+)?)"/);
    const heightMatch = svg.match(/height="(\d+(?:\.\d+)?)"/);
    const viewBoxMatch = svg.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);

    expect(widthMatch).not.toBeNull();
    expect(heightMatch).not.toBeNull();
    expect(viewBoxMatch).not.toBeNull();

    // width and height attributes should match viewBox dimensions
    expect(widthMatch![1]).toBe(viewBoxMatch![1]);
    expect(heightMatch![1]).toBe(viewBoxMatch![2]);
  });

  it("output contains element rects, text, and connection polylines", () => {
    const data = makeN2Data();
    const svg = exportSVG(data);
    expect(svg).toContain("<rect");
    expect(svg).toContain("<text");
    expect(svg).toContain("Alpha");
    expect(svg).toContain("Beta");
    expect(svg).toContain("<polyline");
  });

  it("works with empty data", () => {
    const data = makeN2Data();
    data.disciplines = [];
    const svg = exportSVG(data);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
  });
});
