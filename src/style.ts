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

/** Makes every property in T (and nested objects) optional. */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

/** Per-element-type stroke colors. */
export interface N2ElementStyles {
  explicit: { strokeColor: string };
  implicit: { strokeColor: string };
  group: { strokeColor: string };
  driver: { strokeColor: string };
  solver: { strokeColor: string };
  datablock: { strokeColor: string };
  partition: { strokeColor: string };
}

/** Mode-dependent background fills. */
export interface N2FillStyles {
  lightMode: string;
  darkMode: string;
  exportMode: string;
  groupFill: string;
}

/** Label typography. */
export interface N2TextStyles {
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  lightColor: string;
  darkColor: string;
}

/** Shape geometry. */
export interface N2DimensionStyles {
  minWidth: number;
  maxWidth: number;
  paddingHorizontal: number;
  paddingVertical: number;
  cornerRadius: number;
  strokeWidth: number;
  partitionDashPattern: string;
  /**
   * Space between an expanded group or partition and its children. Without it
   * the container's boundary is drawn exactly over the borders of the children
   * on its corners, so a dashed group line reads as part of a child's border.
   */
  containerPadding: number;
}

/** Polyline connection styling. */
export interface N2ConnectionStyles {
  lineColor: string;
  lineWidth: number;
}

/** View-mode coupling circles. */
export interface N2CouplingPointStyles {
  fill: string;
  stroke: string;
  strokeWidth: number;
  radius: number;
}

/** Process-line styling. */
export interface N2ProcessStyles {
  lineColor: string;
  lineWidth: number;
  /** Arrowhead scale factor, 0–1 (0 = hidden, 1 = full size). */
  arrowScale: number;
}

/** Full style definition for an N2 diagram. */
export interface N2Style {
  elements: N2ElementStyles;
  fill: N2FillStyles;
  text: N2TextStyles;
  dimensions: N2DimensionStyles;
  connection: N2ConnectionStyles;
  couplingPoint: N2CouplingPointStyles;
  process: N2ProcessStyles;
}

/** User-facing style input — all properties optional. */
export type N2StyleInput = DeepPartial<N2Style>;

/** Default style values matching all current hardcoded behavior. */
export const N2_DEFAULT_STYLE: N2Style = {
  elements: {
    explicit: { strokeColor: "#00274C" },
    implicit: { strokeColor: "#2F65A7" },
    group: { strokeColor: "#00274C" },
    driver: { strokeColor: "#702082" },
    solver: { strokeColor: "#575294" },
    datablock: { strokeColor: "#9A3324" },
    partition: { strokeColor: "#00B2A9" },
  },
  fill: {
    lightMode: "#ffffff",
    darkMode: "#2d3748",
    exportMode: "#ffffff",
    groupFill: "none",
  },
  text: {
    fontFamily: "Arial",
    fontSize: 14,
    fontWeight: "500",
    lightColor: "#2d3748",
    darkColor: "#ffffff",
  },
  dimensions: {
    minWidth: 80,
    maxWidth: 250,
    paddingHorizontal: 8,
    paddingVertical: 30,
    cornerRadius: 10,
    strokeWidth: 2,
    partitionDashPattern: "10, 10",
    containerPadding: 6,
  },
  connection: {
    lineColor: "#d1d3d4",
    lineWidth: 10,
  },
  couplingPoint: {
    fill: "#FFFFFF",
    stroke: "#655A52",
    strokeWidth: 1.5,
    radius: 7,
  },
  process: {
    lineColor: "#131516",
    lineWidth: 2,
    arrowScale: 0.5,
  },
};

/** Deep-merge a partial style input onto cloned defaults. */
function deepMerge<T extends Record<string, any>>(target: T, source: DeepPartial<T>): T {
  for (const key of Object.keys(source) as (keyof T)[]) {
    // Treat the default style as a schema: unknown and inherited keys (notably
    // __proto__ and constructor) must never be copied into the result.
    if (!Object.prototype.hasOwnProperty.call(target, key)) continue;

    const sourceVal = source[key];
    if (sourceVal === undefined) continue;
    const targetVal = target[key];

    const sourceIsObject =
      typeof sourceVal === "object" && sourceVal !== null && !Array.isArray(sourceVal);
    const targetIsObject =
      typeof targetVal === "object" && targetVal !== null && !Array.isArray(targetVal);

    if (sourceIsObject && targetIsObject) {
      deepMerge(targetVal as Record<string, any>, sourceVal as Record<string, any>);
    } else if (!sourceIsObject && !targetIsObject && typeof sourceVal === typeof targetVal) {
      (target as any)[key] = sourceVal;
    }
  }
  return target;
}

/** Resolve a partial user style onto defaults, returning a complete N2Style. */
export function resolveStyle(input?: N2StyleInput): N2Style {
  const base: N2Style = JSON.parse(JSON.stringify(N2_DEFAULT_STYLE));
  if (!input) return base;
  return deepMerge(base, input);
}
