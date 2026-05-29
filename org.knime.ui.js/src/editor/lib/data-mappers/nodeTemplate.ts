import type { AvailablePortTypes } from "@/api/custom-types";
import type {
  NodePortTemplate,
  NodeTemplate,
  PortType,
} from "@/api/gateway-api/generated-api";
import { workflowDomain } from "../workflow-domain";

export type NodeTemplateExtendedPort = PortType & {
  typeId: string;
  type: string;
  optional?: boolean;
};

export type NodeTemplateWithExtendedPorts = Omit<
  NodeTemplate,
  "inPorts" | "outPorts"
> & {
  inPorts: NodeTemplateExtendedPort[];
  outPorts: NodeTemplateExtendedPort[];
};

const mapPort =
  (availablePortTypes: AvailablePortTypes) =>
  (port: NodePortTemplate): NodeTemplateExtendedPort => {
    const fullPortType = workflowDomain.port.typeIdToFullPortType(
      availablePortTypes,
      port.typeId,
    );

    return {
      name: port.name ?? "",
      kind: fullPortType.kind,
      type: fullPortType.type,
      typeId: port.typeId,
      color: fullPortType.color,
      compatibleTypes: fullPortType.compatibleTypes,
      hidden: fullPortType.hidden,
      views: fullPortType.views,
      optional: port.optional,
    } satisfies NodeTemplateExtendedPort;
  };

/**
 * Maps a node object and adds to every of its ports all the properties of the PortObject schema from the API
 * @param availablePortTypes Dictionary of all available port types and their information
 * @returns mapping function that takes a node to which all the port information will be added
 */
const toNodeTemplateWithExtendedPorts =
  (availablePortTypes: AvailablePortTypes) =>
  (node: NodeTemplate): NodeTemplateWithExtendedPorts => {
    const { inPorts = [], outPorts = [] } = node;

    return {
      ...node,
      inPorts: inPorts.map(mapPort(availablePortTypes)),
      outPorts: outPorts.map(mapPort(availablePortTypes)),
    };
  };

export const nodeTemplate = {
  toNodeTemplateWithExtendedPorts,
};
