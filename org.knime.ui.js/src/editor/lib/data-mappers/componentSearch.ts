import {
  type ComponentSearchItem,
  type NodeTemplate,
  type Owner,
  PortType,
} from "@/api/gateway-api/generated-api";

type ComponentDescriptionPort = PortType & {
  typeId: string;
  type: string;
  typeName: string;
  name: string;
  description: string;
  optional?: boolean;
};

export type ComponentNodeTemplatePreview = Omit<
  NodeTemplate,
  "inPorts" | "outPorts"
> & {
  containingSpace?: string;
  owner?: Owner;
  description: string;
  inPorts: Array<ComponentDescriptionPort>;
  outPorts: Array<ComponentDescriptionPort>;
};

const PortTypeMapper: Record<string, PortType.KindEnum> = {
  table: PortType.KindEnum.Table,
  flowvariable: PortType.KindEnum.FlowVariable,
  generic: PortType.KindEnum.Generic,
  other: PortType.KindEnum.Other,
};

const mapPortType = (input: string | null | undefined): PortType.KindEnum => {
  const key = (input ?? "").trim().toLowerCase();
  return PortTypeMapper[key] ?? PortType.KindEnum.Other;
};

/**
 * Maps an API result of a ComponentSearchItem to the renderable state required to
 * display this as a Node to be shown in the UI
 */
const toComponentNodeTemplatePreview = (
  input: ComponentSearchItem,
): ComponentNodeTemplatePreview => {
  const inPorts = (input.inPorts ?? []).map((port) => {
    return {
      name: port.name ?? "",
      typeId: port.portTypeId,
      optional: port.optional,
      color: port.color,
      type: mapPortType(port.portTypeName),
      description: port.description ?? "",
      kind: mapPortType(port.portTypeName),
      typeName: port.portTypeName,
    } satisfies ComponentNodeTemplatePreview["inPorts"][number];
  });

  const outPorts = (input.outPorts ?? []).map((port) => {
    return {
      name: port.name ?? "",
      typeId: port.portTypeId,
      optional: port.optional,
      color: port.color,
      type: mapPortType(port.portTypeName),
      description: port.description ?? "",
      kind: mapPortType(port.portTypeName),
      typeName: port.portTypeName,
    } satisfies ComponentNodeTemplatePreview["outPorts"][number];
  });

  return {
    id: input.id,
    description: input.description ?? "",
    name: input.name,
    type: input.type,
    component: true,
    icon: input.icon,
    containingSpace: input.containingSpace,
    owner: input.owner,
    inPorts,
    outPorts,
  };
};

const isComponentNodeTemplatePreview = (
  template: NodeTemplate,
): template is ComponentNodeTemplatePreview => Boolean(template.component);

export const componentSearch = {
  toComponentNodeTemplatePreview,
  isComponentNodeTemplatePreview,
};
