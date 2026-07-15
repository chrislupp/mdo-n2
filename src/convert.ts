import { N2Data } from "./n2data";
import { N2Element } from "./element";
import { N2Template } from "./template";
import type { N2StyleInput } from "./style";
import type { N2Input, N2DisciplineInput, N2ConnectionInput } from "./schema";
import { resolveConnections } from "./connections";

export function convert(input: N2Input): { data: N2Data; warnings: string[] } {
  // Phase 0: Build template index
  const templateIndex = new Map<string, N2Template>();
  const templates: N2Template[] = [];
  if (input.templates) {
    for (const t of input.templates) {
      const tmpl = new N2Template(t.id, t.name, t.type);
      if (t.inputs) tmpl.inputs = [...t.inputs];
      if (t.outputs) tmpl.outputs = [...t.outputs];
      templateIndex.set(t.id, tmpl);
      templates.push(tmpl);
    }
  }

  const elementIndex = new Map<string, N2Element>();
  const allConnections: N2ConnectionInput[] = [];

  // Phase 1: Build element tree
  const rootElements = input.disciplines.map((d) => buildElement(d, elementIndex, allConnections, templateIndex));

  // Phase 2: Inject solvers
  for (const disc of input.disciplines) {
    injectSolvers(disc, elementIndex);
  }

  // Phase 3: Resolve connections
  if (input.connections) {
    allConnections.push(...input.connections);
  }
  const warnings = resolveConnections(allConnections, elementIndex);

  // Assemble N2Data
  const data = new N2Data();
  data.disciplines = rootElements;
  data.templates = templates;
  if (input.style) {
    data.style = input.style as N2StyleInput;
  }

  return { data, warnings };
}

function buildElement(
  disc: N2DisciplineInput,
  elementIndex: Map<string, N2Element>,
  allConnections: N2ConnectionInput[],
  templateIndex: Map<string, N2Template>
): N2Element {
  // Resolve type from template if templateId is present
  let type: string = disc.type ?? "explicit";
  const template = disc.templateId ? templateIndex.get(disc.templateId) : undefined;
  if (template) {
    type = template.type;
  }

  const el = new N2Element(disc.name, disc.id, type);

  if (disc.collapsed === true) {
    el.collapsed = true;
  }

  if (template) {
    el.templateId = disc.templateId;
    // Inputs/outputs come from template
    for (const input of template.inputs) {
      el.addInput(input);
    }
    for (const output of template.outputs) {
      el.addOutput(output);
    }
  }

  // Explicit inputs/outputs on the discipline (addInput/addOutput skip duplicates)
  if (disc.inputs) {
    for (const input of disc.inputs) {
      el.addInput(input);
    }
  }

  if (disc.outputs) {
    for (const output of disc.outputs) {
      el.addOutput(output);
    }
  }

  if (disc.disciplines) {
    for (const child of disc.disciplines) {
      el.children.push(buildElement(child, elementIndex, allConnections, templateIndex));
    }
  }

  if (disc.connections) {
    allConnections.push(...disc.connections);
  }

  elementIndex.set(disc.id, el);
  return el;
}

function injectSolvers(
  disc: N2DisciplineInput,
  elementIndex: Map<string, N2Element>
): void {
  if (disc.solvers) {
    const parentElement = elementIndex.get(disc.id);
    if (!parentElement) return;

    if (disc.solvers.nonlinear) {
      const solverId = `${disc.id}_nl_solver`;
      const solver = new N2Element(disc.solvers.nonlinear.name, solverId, "solver");
      parentElement.children.unshift(solver);
      elementIndex.set(solverId, solver);
    }

    if (disc.solvers.linear) {
      const solverId = `${disc.id}_l_solver`;
      const solver = new N2Element(disc.solvers.linear.name, solverId, "solver");
      const insertIdx = disc.solvers.nonlinear ? 1 : 0;
      parentElement.children.splice(insertIdx, 0, solver);
      elementIndex.set(solverId, solver);
    }
  }

  if (disc.disciplines) {
    for (const child of disc.disciplines) {
      injectSolvers(child, elementIndex);
    }
  }
}
