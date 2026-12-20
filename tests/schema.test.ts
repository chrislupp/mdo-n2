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
import { validateInput } from "../src/schema";

describe("validateInput", () => {
  it("rejects non-object input", () => {
    expect(validateInput("hello").valid).toBe(false);
    expect(validateInput(null).valid).toBe(false);
    expect(validateInput([]).valid).toBe(false);
  });

  it("rejects missing disciplines", () => {
    const result = validateInput({});
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("disciplines");
  });

  it("rejects empty disciplines array", () => {
    const result = validateInput({ disciplines: [] });
    expect(result.valid).toBe(false);
  });

  it("validates a minimal valid input", () => {
    const result = validateInput({
      disciplines: [
        { id: "a", name: "A", type: "explicit" },
      ],
    });
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("rejects invalid type", () => {
    const result = validateInput({
      disciplines: [
        { id: "a", name: "A", type: "invalid" },
      ],
    });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("type");
  });

  it("rejects duplicate ids", () => {
    const result = validateInput({
      disciplines: [
        { id: "a", name: "A", type: "explicit" },
        { id: "a", name: "B", type: "explicit" },
      ],
    });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("duplicate");
  });

  it("validates nested disciplines", () => {
    const result = validateInput({
      disciplines: [
        {
          id: "group",
          name: "Group",
          type: "group",
          disciplines: [
            { id: "child", name: "Child", type: "explicit" },
          ],
        },
      ],
    });
    expect(result.valid).toBe(true);
  });

  it("rejects duplicate ids in nested disciplines", () => {
    const result = validateInput({
      disciplines: [
        {
          id: "group",
          name: "Group",
          type: "group",
          disciplines: [
            { id: "group", name: "Oops", type: "explicit" },
          ],
        },
      ],
    });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("duplicate");
  });

  it("validates connections", () => {
    const result = validateInput({
      disciplines: [
        { id: "a", name: "A", type: "explicit" },
      ],
      connections: [
        { source: "a.x", sink: "b.y" },
        { source: "a.x", sink: ["b.y", "c.z"] },
      ],
    });
    expect(result.valid).toBe(true);
  });

  it("rejects invalid connection format", () => {
    const result = validateInput({
      disciplines: [
        { id: "a", name: "A", type: "explicit" },
      ],
      connections: [
        { source: "", sink: "b.y" },
      ],
    });
    expect(result.valid).toBe(false);
  });

  it("rejects empty sink array", () => {
    const result = validateInput({
      disciplines: [
        { id: "a", name: "A", type: "explicit" },
      ],
      connections: [
        { source: "a.x", sink: [] },
      ],
    });
    expect(result.valid).toBe(false);
  });
});
