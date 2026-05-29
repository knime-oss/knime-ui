import { afterEach, describe, expect, it, vi } from "vitest";
import { API } from "@api";
import { createTestingPinia } from "@pinia/testing";

import { PortType } from "@/api/gateway-api/generated-api";
import { nodeTemplate } from "@/lib/data-mappers";
import { useQuickAddNodesStore } from "@/store/quickAddNodes";
import { createAvailablePortTypes } from "@/test/factories";
import { deepMocked } from "@/test/utils";
import { useApplicationStore } from "../application/application";
import { useWorkflowStore } from "../workflow/workflow";

export const getNodeRecommendationsResponse = [
  {
    component: false,
    icon: "data:image/png;base64,xxx",
    name: "GroupBy Bar Chart (JFreeChart)",
    id: "org.knime.ext.jfc.node.groupbarchart.JfcGroupBarChartNodeFactory",
    type: "Visualizer",
    inPorts: [{ typeId: "org.knime.core.node.BufferedDataTable" }],
    outPorts: [],
  },
  {
    component: false,
    icon: "data:image/png;base64,xxx",
    name: "Decision Tree Learner",
    id: "org.knime.base.node.mine.decisiontree2.learner2.DecisionTreeLearnerNodeFactory3",
    type: "Learner",
    inPorts: [],
    outPorts: [{ typeId: "org.some.otherPorType" }],
  },
];

const mockedAPI = deepMocked(API);

describe("Quick add node store", () => {
  const createStore = () => {
    const availablePortTypes = createAvailablePortTypes({
      "org.knime.core.node.BufferedDataTable": {
        kind: PortType.KindEnum.Table,
        name: "",
      },
      "org.some.otherPorType": {
        kind: PortType.KindEnum.Other,
        color: "blue",
        name: "",
      },
      "org.knime.ext.h2o.ports.H2OFramePortObject": {
        kind: PortType.KindEnum.Other,
        color: "red",
        name: "",
      },
    });
    // search is part of the node repo API
    mockedAPI.noderepository.getNodeRecommendations.mockReturnValue(
      getNodeRecommendationsResponse,
    );

    const testingPinia = createTestingPinia({
      stubActions: false,
      createSpy: vi.fn,
    });

    useApplicationStore(testingPinia).setAvailablePortTypes(availablePortTypes);
    useWorkflowStore(testingPinia).activeWorkflow = {
      projectId: "proj1",
      // @ts-expect-error
      info: { containerId: "wfId" },
    };

    const quickAddNodes = useQuickAddNodesStore(testingPinia);

    return {
      availablePortTypes,
      quickAddNodes,
    };
  };

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("actions", () => {
    it("getNodeRecommendations", async () => {
      const { quickAddNodes } = createStore();
      expect(quickAddNodes.recommendedNodes).toStrictEqual([]);
      const mapperSpy = vi.spyOn(
        nodeTemplate,
        "toNodeTemplateWithExtendedPorts",
      );

      await quickAddNodes.getNodeRecommendations({
        nodeId: "someId",
        portIdx: 0,
      });

      expect(
        mockedAPI.noderepository.getNodeRecommendations,
      ).toHaveBeenCalledWith({
        fullTemplateInfo: true,
        nodeId: "someId",
        nodeRelation: undefined,
        nodesLimit: 12,
        portIdx: 0,
        projectId: "proj1",
        workflowId: "wfId",
      });

      expect(mapperSpy).toHaveBeenCalled();
    });
  });
});
