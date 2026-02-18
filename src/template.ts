export class N2Template {
  id: string;
  name: string;
  type: string;
  inputs: string[];
  outputs: string[];

  constructor(id: string, name: string, type: string) {
    this.id = id;
    this.name = name;
    this.type = type;
    this.inputs = [];
    this.outputs = [];
  }
}
