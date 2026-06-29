import { describe, expect, it } from "vitest";

import {
  createAvailablePortTypes,
  createNodeDescriptionOptions,
  createNodePortDescription,
} from "@/test/factories";
import { nodeDescription } from "../nodeDescription";

describe("nodeDescription data mappers", () => {
  describe("portDescriptionToUi", () => {
    it("maps NodePortDescription to PortTemplate", () => {
      const availablePortTypes = createAvailablePortTypes();
      const data = createNodePortDescription();

      const result = nodeDescription.portDescriptionToUi(
        availablePortTypes,
        data,
      );

      expect(result).toStrictEqual({
        color: "#FF4B4B",
        description: "This is a port.",
        id: "org.knime.core.node.port.flowvariable.FlowVariablePortObject",
        name: "Port name",
        optional: false,
        type: "flowVariable",
        typeDisplayName: "Port type name",
      });
    });

    it("falls back to the port type name when the port has no name", () => {
      const availablePortTypes = createAvailablePortTypes();
      const data = createNodePortDescription();
      delete data.name;

      const result = nodeDescription.portDescriptionToUi(
        availablePortTypes,
        data,
      );

      expect(result.name).toBe("Flow Variable");
    });
  });

  describe("descriptionOptionsSectionToUi", () => {
    it("maps NodeDialogOptionGroup to NodeDescriptionOptions", () => {
      const data = createNodeDescriptionOptions();

      const result = nodeDescription.descriptionOptionsSectionToUi(data);

      expect(result).toStrictEqual({
        fields: [
          {
            description: "Field description",
            name: "Field name",
          },
          {
            description: "Optional field description",
            name: "Optional field name",
            optional: true,
          },
        ],
        sectionDescription: "Section description",
        sectionName: "Section name",
      });
    });
  });
});
