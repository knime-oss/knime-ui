import { describe, expect, it } from "vitest";

import { createAvailablePortTypes, createNodeTemplate } from "@/test/factories";
import { nodeTemplate } from "../nodeTemplate";

describe("nodeTemplate data mapper", () => {
  it("extends the port information in a NodeTemplate", () => {
    const availablePortTypes = createAvailablePortTypes();
    const nodeTemplateData = createNodeTemplate();

    const result =
      nodeTemplate.toNodeTemplateWithExtendedPorts(availablePortTypes)(
        nodeTemplateData,
      );

    expect(result).toStrictEqual(
      expect.objectContaining({
        component: false,
        icon: "data:image/png;base64,xxx",
        id: "org.knime.base.node.preproc.filter.column.DataColumnSpecFilterNodeFactory",
        inPorts: [
          expect.objectContaining({
            color: "#000000",
            kind: "table",
            name: "Table",
            optional: false,
            type: "table",
            typeId: "org.knime.core.node.BufferedDataTable",
            views: {
              descriptorMapping: {
                configured: [0, 2],
                executed: [1, 2],
              },
              descriptors: [
                {
                  isSpecView: true,
                  label: "Table",
                },
                {
                  label: "Table",
                },
                {
                  label: "Statistics",
                },
              ],
            },
          }),
        ],
        name: "Column Filter",
        nodeFactory: {
          className:
            "org.knime.base.node.preproc.filter.column.DataColumnSpecFilterNodeFactory",
        },
        outPorts: [
          expect.objectContaining({
            color: "#000000",
            kind: "table",
            name: "Table",
            optional: false,
            type: "table",
            typeId: "org.knime.core.node.BufferedDataTable",
            views: {
              descriptorMapping: {
                configured: [0, 2],
                executed: [1, 2],
              },
              descriptors: [
                {
                  isSpecView: true,
                  label: "Table",
                },
                {
                  label: "Table",
                },
                {
                  label: "Statistics",
                },
              ],
            },
          }),
          expect.objectContaining({
            color: "#FF4B4B",
            kind: "other",
            name: "Table",
            optional: false,
            type: "other",
            typeId: "org.some.otherPorType",
            views: {
              descriptorMapping: {
                configured: [0, 2],
                executed: [1, 2],
              },
              descriptors: [
                {
                  isSpecView: true,
                  label: "Table",
                },
                {
                  label: "Table",
                },
                {
                  label: "Statistics",
                },
              ],
            },
          }),
        ],
        type: "Manipulator",
      }),
    );
  });
});
