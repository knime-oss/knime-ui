import type { AvailablePortTypes } from "@/api/custom-types";
import { PortType } from "@/api/gateway-api/generated-api";

export type FullPortType = PortType & {
  type: "table" | "flowVariable" | "other" | "generic";
  typeId: string;
};

/**
 * Given all available port types and the typeId of a port,
 * @returns the full PortType object of that port
 */
const typeIdToFullPortType = (
  availablePortTypes: AvailablePortTypes,
  typeId: string,
): FullPortType => {
  const fullPortTypeObject = availablePortTypes[typeId];

  const kindToTypeMapper = {
    [PortType.KindEnum.Table]: "table" as const,
    [PortType.KindEnum.FlowVariable]: "flowVariable" as const,
    [PortType.KindEnum.Other]: "other" as const,
    [PortType.KindEnum.Generic]: "generic" as const,
  };
  const portType = kindToTypeMapper[fullPortTypeObject.kind];

  if (!portType) {
    consola.error("Could not find port in list of available port types", {
      queriedPort: typeId,
    });

    return {
      kind: PortType.KindEnum.Other,
      name: "INVALID",
      type: "other",
      typeId: "INVALID",
      hidden: true,
    };
  }

  return { ...fullPortTypeObject, type: portType, typeId };
};

/**
 * Checks if two ports are compatible and might be connected
 * @returns whether the ports can be connected
 */
const checkCompatibility = ({
  fromPort,
  toPort,
  availablePortTypes,
}: {
  fromPort: { typeId: string };
  toPort: { typeId: string };
  availablePortTypes: AvailablePortTypes;
}) => {
  const fromPortObjectInfo = typeIdToFullPortType(
    availablePortTypes,
    fromPort.typeId,
  );
  const toPortObjectInfo = typeIdToFullPortType(
    availablePortTypes,
    toPort.typeId,
  );
  const { compatibleTypes } = toPortObjectInfo;
  const { kind: fromPortKind } = fromPortObjectInfo;
  const { kind: toPortKind } = toPortObjectInfo;

  // 'generic' and 'table' port kinds are not compatible, so we check either direction
  if (
    (fromPortKind === "generic" && toPortKind === "table") ||
    (fromPortKind === "table" && toPortKind === "generic")
  ) {
    return false;
  }

  // generic ports accept any type of connection
  if (fromPortKind === "generic" || toPortKind === "generic") {
    return true;
  }

  // if compatible types exist, check if they contain each other
  if (compatibleTypes && compatibleTypes.includes(fromPort.typeId)) {
    return true;
  }

  // lastly, if port types ids don't match then they can't be connected
  return fromPort.typeId === toPort.typeId;
};

export const port = { typeIdToFullPortType, checkCompatibility };
