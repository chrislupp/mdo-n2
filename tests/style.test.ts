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

import { describe, it, expect } from "vitest";
import { N2_DEFAULT_STYLE, resolveStyle } from "../src/style";

describe("N2_DEFAULT_STYLE", () => {
  it("has all top-level sections", () => {
    const keys = Object.keys(N2_DEFAULT_STYLE);
    expect(keys).toEqual(
      expect.arrayContaining([
        "elements",
        "fill",
        "text",
        "dimensions",
        "connection",
        "couplingPoint",
      ]),
    );
  });

  it("has sensible font defaults", () => {
    expect(N2_DEFAULT_STYLE.text.fontSize).toBeGreaterThan(0);
    expect(N2_DEFAULT_STYLE.text.fontFamily).toBeTruthy();
  });

  it("has stroke colors for every element type", () => {
    for (const type of ["explicit", "implicit", "group", "driver", "solver", "datablock", "partition"] as const) {
      expect(N2_DEFAULT_STYLE.elements[type].strokeColor).toMatch(/^#/);
    }
  });
});

describe("resolveStyle", () => {
  it("returns a clone of defaults when called with no input", () => {
    const style = resolveStyle();
    expect(style).toEqual(N2_DEFAULT_STYLE);
    expect(style).not.toBe(N2_DEFAULT_STYLE);
  });

  it("returns a clone of defaults when called with empty object", () => {
    const style = resolveStyle({});
    expect(style).toEqual(N2_DEFAULT_STYLE);
  });

  it("overrides a single top-level property", () => {
    const style = resolveStyle({ text: { fontSize: 20 } });
    expect(style.text.fontSize).toBe(20);
    // other text props unchanged
    expect(style.text.fontFamily).toBe(N2_DEFAULT_STYLE.text.fontFamily);
  });

  it("overrides a deep nested property", () => {
    const style = resolveStyle({ elements: { driver: { strokeColor: "#FF0000" } } });
    expect(style.elements.driver.strokeColor).toBe("#FF0000");
    // other element types unchanged
    expect(style.elements.explicit.strokeColor).toBe(N2_DEFAULT_STYLE.elements.explicit.strokeColor);
  });

  it("applies multiple section overrides simultaneously", () => {
    const style = resolveStyle({
      text: { fontSize: 18 },
      connection: { lineWidth: 5 },
    });
    expect(style.text.fontSize).toBe(18);
    expect(style.connection.lineWidth).toBe(5);
    expect(style.dimensions).toEqual(N2_DEFAULT_STYLE.dimensions);
  });

  it("does not mutate the input object", () => {
    const input = { text: { fontSize: 22 } };
    const inputCopy = JSON.parse(JSON.stringify(input));
    resolveStyle(input);
    expect(input).toEqual(inputCopy);
  });

  it("does not mutate N2_DEFAULT_STYLE", () => {
    const before = JSON.parse(JSON.stringify(N2_DEFAULT_STYLE));
    resolveStyle({ text: { fontSize: 99 } });
    expect(N2_DEFAULT_STYLE).toEqual(before);
  });

  it("ignores prototype-pollution and unknown keys", () => {
    const malicious = JSON.parse(`{
      "__proto__": { "polluted": true },
      "text": {
        "__proto__": { "nestedPolluted": true },
        "fontSize": 18,
        "unknown": "ignored"
      }
    }`);

    try {
      const resolved = resolveStyle(malicious);

      expect(resolved.text.fontSize).toBe(18);
      expect((resolved.text as any).unknown).toBeUndefined();
      expect(({} as any).polluted).toBeUndefined();
      expect(({} as any).nestedPolluted).toBeUndefined();
    } finally {
      delete (Object.prototype as any).polluted;
      delete (Object.prototype as any).nestedPolluted;
    }
  });

  it("ignores values whose runtime type does not match the style schema", () => {
    const malformed = {
      text: "not-an-object",
      dimensions: { minWidth: "wide" },
    } as unknown as Parameters<typeof resolveStyle>[0];

    const resolved = resolveStyle(malformed);

    expect(resolved.text).toEqual(N2_DEFAULT_STYLE.text);
    expect(resolved.dimensions.minWidth).toBe(N2_DEFAULT_STYLE.dimensions.minWidth);
  });
});
