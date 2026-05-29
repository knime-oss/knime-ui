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
        description: "This is a node.",
        id: "org.knime.core.node.port.flowvariable.FlowVariablePortObject",
        name: "Flow Variable",
        optional: false,
        type: "flowVariable",
        typeDisplayName: "Node type name",
      });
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
