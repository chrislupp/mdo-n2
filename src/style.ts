/** Makes every property in T (and nested objects) optional. */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

/** Per-element-type stroke colors. */
export interface N2ElementStyles {
  discipline: { strokeColor: string };
  explicit: { strokeColor: string };
  implicit: { strokeColor: string };
  group: { strokeColor: string };
  optimizer: { strokeColor: string };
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
    discipline: { strokeColor: "#00274C" },
    explicit: { strokeColor: "#00274C" },
    implicit: { strokeColor: "#ff9933" },
    group: { strokeColor: "#00274C" },
    optimizer: { strokeColor: "#702082" },
    solver: { strokeColor: "#2F65A7" },
    datablock: { strokeColor: "#9A3324" },
    partition: { strokeColor: "#00B2A9" },
  },
  fill: {
    lightMode: "rgba(255, 255, 255, 0.25)",
    darkMode: "rgba(45, 55, 72, 0.25)",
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
  },
  connection: {
    lineColor: "#d1d3d4",
    lineWidth: 10,
  },
  couplingPoint: {
    fill: "#CFC096",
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
    const sourceVal = source[key];
    if (sourceVal === undefined) continue;

    if (
      typeof sourceVal === "object" &&
      sourceVal !== null &&
      !Array.isArray(sourceVal) &&
      typeof target[key] === "object" &&
      target[key] !== null
    ) {
      deepMerge(target[key] as Record<string, any>, sourceVal as Record<string, any>);
    } else {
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
