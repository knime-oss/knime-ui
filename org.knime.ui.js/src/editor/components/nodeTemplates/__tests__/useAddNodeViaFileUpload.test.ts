import { afterEach, describe, expect, it, vi } from "vitest";
import { API } from "@api";

import { useAddNodeViaFileUpload } from "@/components/nodeTemplates/useAddNodeViaFileUpload";
import { createProject } from "@/test/factories";
import { deepMocked } from "@/test/utils";
import { mockStores } from "@/test/utils/mockStores";
import { mountComposable } from "@/test/utils/mountComposable";

const { trackFn } = vi.hoisted(() => ({
  trackFn: vi.fn(),
}));

vi.mock("@/services/analytics", () => ({
  useAnalytics: () => ({ track: trackFn }),
}));

const mockedAPI = deepMocked(API);

describe("useAddNodeViaFileUpload", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  const doMount = () => {
    const mockedStores = mockStores({ stubActions: true });

    mockedStores.applicationStore.fileExtensionToNodeTemplateId = {
      ".csv": "org.knime.base.node.io.csvreader.CSVReaderNodeFactory",
    };
    mockedStores.applicationStore.activeProjectId = "project-1";
    mockedStores.applicationStore.openProjects = [
      createProject({
        projectId: "project-1",
        origin: {
          providerId: "provider-1",
          spaceId: "space-1",
          itemId: "project-item-1",
        },
      }),
    ];

    mockedStores.spaceProvidersStore.getAncestorInfo = vi
      .fn()
      .mockResolvedValue({ ancestorItemIds: ["parent-item-1"] });

    mockedStores.spaceUploadsStore.uploadFiles = vi.fn();
    mockedStores.nodeInteractionsStore.addNativeNode = vi.fn();
    mockedStores.workflowStore.activeWorkflow = {
      nodes: [],
    } as never;

    mockedAPI.space.listWorkflowGroup.mockResolvedValue({
      items: [{ id: "uploaded-item-1", name: "input.csv" }],
    } as any);

    const { getComposableResult } = mountComposable({
      composable: useAddNodeViaFileUpload,
      composableProps: {} as never,
      mockedStores,
    });

    const runUploadCompleteCallback = async () => {
      const uploadCall = vi.mocked(mockedStores.spaceUploadsStore.uploadFiles)
        .mock.calls[0]?.[0];
      expect(uploadCall).toBeDefined();
      expect(uploadCall.completeCallback).toBeDefined();

      await uploadCall.completeCallback?.({
        parentId: "parent-item-1",
        uploadId: "upload-1",
        name: "input.csv",
      });
    };

    return {
      mockedStores,
      runUploadCompleteCallback,
      composable: getComposableResult(),
    };
  };

  it("tracks canvas file-drop node creation on successful addNativeNode", async () => {
    const { mockedStores, composable, runUploadCompleteCallback } = doMount();

    vi.mocked(
      mockedStores.nodeInteractionsStore.addNativeNode,
    ).mockResolvedValue({
      newNodeId: "root:123",
    });

    composable.importFilesViaDrop([new File(["x"], "input.csv")], {
      x: 100,
      y: 200,
    });

    await runUploadCompleteCallback();

    expect(trackFn).toHaveBeenCalledWith({
      id: "node_created::canvas_dragdrop_datafile",
      payload: {
        nodeType: "node",
        nodeFactoryId: "org.knime.base.node.io.csvreader.CSVReaderNodeFactory",
      },
    });
  });

  it("tracks toolbar file-dialog node creation on successful addNativeNode", async () => {
    const { mockedStores, composable, runUploadCompleteCallback } = doMount();

    vi.mocked(mockedStores.spaceUploadsStore.chooseFiles).mockResolvedValue([
      new File(["x"], "input.csv"),
    ]);
    vi.mocked(
      mockedStores.nodeInteractionsStore.addNativeNode,
    ).mockResolvedValue({
      newNodeId: "root:123",
    });

    await composable.importFilesViaDialog();
    await runUploadCompleteCallback();

    expect(trackFn).toHaveBeenCalledWith({
      id: "node_created::floatingcanvastools_button_addnodebyfile",
      payload: {
        nodeType: "node",
        nodeFactoryId: "org.knime.base.node.io.csvreader.CSVReaderNodeFactory",
      },
    });
  });

  it("does not track when addNativeNode returns empty newNodeId", async () => {
    const { mockedStores, composable, runUploadCompleteCallback } = doMount();

    vi.mocked(
      mockedStores.nodeInteractionsStore.addNativeNode,
    ).mockResolvedValue({
      newNodeId: null,
    });

    composable.importFilesViaDrop([new File(["x"], "input.csv")], {
      x: 100,
      y: 200,
    });

    await runUploadCompleteCallback();

    expect(trackFn).not.toHaveBeenCalled();
  });
});
