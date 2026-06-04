import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API } from "@api";
import { createTestingPinia } from "@pinia/testing";

import { CURRENT_STATE_VERSION } from "@knime/product-features/versions";

import { PortType } from "@/api/gateway-api/generated-api";
import { useWorkflowStore } from "@/store/workflow/workflow";
import {
  NODE_FACTORIES,
  createAvailablePortTypes,
  createComponentNodeDescription,
  createNativeNodeDescription,
} from "@/test/factories";
import { deepMocked } from "@/test/utils";
import { useNodeDescriptionStore } from "../nodeDescription";

const getNodeDescriptionResponse = createNativeNodeDescription();
const getComponentDescriptionResponse = createComponentNodeDescription();

const mockedAPI = deepMocked(API);

describe("nodeDescription", () => {
  const createStore = () => {
    const availablePortTypes = createAvailablePortTypes({
      "org.knime.core.node.BufferedDataTable": {
        name: "table",
        kind: PortType.KindEnum.Table,
        color: "green",
      },
      "org.some.otherPorType": {
        name: "other",
        kind: PortType.KindEnum.Other,
        color: "blue",
      },
      "org.knime.ext.h2o.ports.H2OFramePortObject": {
        name: "H2O port",
        kind: PortType.KindEnum.Other,
        color: "red",
      },
    });

    const pinia = createTestingPinia({
      stubActions: false,
      createSpy: vi.fn,
      initialState: {
        workflow: {
          activeWorkflow: {
            projectId: "mockProjectId1",
            info: { containerId: "mockWorkflow1" },
          },
        },
        application: {
          availablePortTypes,
        },
      },
    });

    return {
      availablePortTypes,
      nodeDescriptionStore: useNodeDescriptionStore(pinia),
      workflowStore: useWorkflowStore(),
    };
  };

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("nativeNode description", () => {
    beforeEach(() => {
      mockedAPI.node.getNodeDescription.mockReturnValue(
        getNodeDescriptionResponse,
      );
    });

    it("should fetch a description for a native node", async () => {
      const { nodeDescriptionStore } = createStore();
      const params = {
        factoryId: NODE_FACTORIES.ExcelTableReaderNodeFactory,
        nodeFactory: {
          className: "test",
          settings: "test1",
        },
      };

      const result = await nodeDescriptionStore.getNativeNodeDescription(
        params,
      );

      expect(mockedAPI.node.getNodeDescription).toHaveBeenCalled();
      expect(result).toEqual(getNodeDescriptionResponse);
    });

    it("should cache node descriptions", async () => {
      const { nodeDescriptionStore } = createStore();
      const params = {
        factoryId: NODE_FACTORIES.ExcelTableReaderNodeFactory,
        nodeFactory: {
          className: "test",
          settings: "test1",
        },
      };

      const initialResult = await nodeDescriptionStore.getNativeNodeDescription(
        params,
      );
      await nodeDescriptionStore.getNativeNodeDescription(params);
      const cachedResult = await nodeDescriptionStore.getNativeNodeDescription(
        params,
      );

      expect(mockedAPI.node.getNodeDescription).toHaveBeenCalledOnce();
      expect(nodeDescriptionStore.cache.has(params.factoryId)).toBe(true);
      expect(cachedResult).toEqual(initialResult);
    });
  });

  describe("component description", () => {
    beforeEach(() => {
      mockedAPI.component.getComponentDescription.mockReturnValue(
        getComponentDescriptionResponse,
      );
    });

    it("should fetch a description for a component node", async () => {
      const { nodeDescriptionStore } = createStore();
      const params = { nodeId: "root1:1" };

      const result = await nodeDescriptionStore.getComponentDescription(params);

      expect(mockedAPI.component.getComponentDescription).toHaveBeenCalledWith({
        projectId: "mockProjectId1",
        workflowId: "mockWorkflow1",
        versionId: CURRENT_STATE_VERSION,
        nodeId: "root1:1",
      });
      expect(result).toEqual(getComponentDescriptionResponse);
    });

    it("should fetch a description for a component node if versionId is given", async () => {
      const { nodeDescriptionStore, workflowStore } = createStore();
      const versionId = "version-id";
      workflowStore.activeWorkflow!.info.version = versionId;
      const params = { nodeId: "root1:1" };

      await nodeDescriptionStore.getComponentDescription(params);

      expect(mockedAPI.component.getComponentDescription).toHaveBeenCalledWith({
        projectId: "mockProjectId1",
        workflowId: "mockWorkflow1",
        versionId,
        nodeId: "root1:1",
      });
    });
  });
});
