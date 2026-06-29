import type {
  NodeDescriptionOptions,
  PortTemplate,
} from "@knime/product-features/nodes";

import type { AvailablePortTypes } from "@/api/custom-types";
import type {
  NativeNodeDescription,
  NodeDialogOptionGroup,
  NodePortDescription,
} from "@/api/gateway-api/generated-api";
import { workflowDomain } from "@/lib/workflow-domain";

import type { ExtendedPortType } from "./common";

export type PortGroupDescription = {
  groupName: string;
  groupDescription: string;
  types: Array<ExtendedPortType & { typeName: string }>;
};

const portDescriptionToUi = (
  availablePortTypes: AvailablePortTypes,
  port: NodePortDescription,
): PortTemplate => {
  const fullPortType = workflowDomain.port.typeIdToFullPortType(
    availablePortTypes,
    port.typeId,
  );

  return {
    id: port.typeId,
    name: port.name ?? fullPortType.name,
    type: fullPortType.type,
    typeDisplayName: port.typeName ?? fullPortType.name,
    color: fullPortType.color,
    description: port.description ?? "",
    optional: port.optional,
  };
};

const descriptionOptionsSectionToUi = (
  section: NodeDialogOptionGroup,
): NodeDescriptionOptions => {
  return {
    sectionName: section.sectionName ?? "Options",
    sectionDescription: section.sectionDescription,
    fields: section.fields ?? [],
  };
};

export type NativeNodeDescriptionWithExtendedPorts = NativeNodeDescription & {
  inPorts: ExtendedPortType[];
  outPorts: ExtendedPortType[];
  dynInPorts: PortGroupDescription[];
  dynOutPorts: PortGroupDescription[];
};

export const nodeDescription = {
  portDescriptionToUi,
  descriptionOptionsSectionToUi,
};
