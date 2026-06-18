/**
 * This store provides access the global WebPortal API and its functionality. It allows the PageBuilder to build
 * dynamic URLs by managing WebPortal specifics (such as Job ID).
 * This allows the PageBuilder to reuse the same API regardless of execution environment.
 */

import { API } from "@api";
import { removeComponentIdentifier } from "@shared/node-id";

import { webResourceLocation } from "@/services/webResourceLocation";

const replaceColons = (nodeId) => nodeId.replace(/:/g, "-");

const HTTP_OK_MIN = 200;
const HTTP_OK_MAX = 300;

export const state = () => ({
  jobId: null,
  uiExtUrl: null,
  abortController: {},
});

export const mutations = {
  setJobId(state, jobId) {
    state.jobId = jobId;
  },
  setUIExtUrl(state, uiExtUrl) {
    state.uiExtUrl = uiExtUrl;
  },
};

export const actions = {
  setJobId({ commit }, { jobId }) {
    commit("setJobId", jobId);
  },

  setUIExtUrl({ commit }, { uiExtUrl }) {
    commit("setUIExtUrl", uiExtUrl);
  },

  triggerReExecution({ dispatch }, { nodeId }) {
    consola.debug("API: reexecution triggered by PageBuilder.");
    dispatch(
      "wizardExecution/reExecuteCurrentPage",
      { nodeId },
      { root: true },
    );
  },

  /**
   * Initiates a node service call via RPC which subsequently targets an extension service implementation
   * of the node identified by the provided extension config.
   *
   * @param {Object} context - Vuex context.
   * @param {Object} param - action config.
   * @param {Object} param.extensionConfig - the UI extension config.
   * @param {string} param.nodeService - the node service to call.
   * @param {string} param.serviceRequest - the service request (mode for selection, serviceType for data).
   * @param {any} param.requestParams - the request parameters.
   * @returns {Promise<Object>} - the results of the service call.
   * @async
   */
  async callService(
    { dispatch, state },
    { extensionConfig, nodeService = "", serviceRequest, requestParams },
  ) {
    let { workflowId, nodeId, extensionType } = extensionConfig;
    consola.debug(`API: callService for ${nodeService}:${serviceRequest}.`);
    let callResponse = { result: JSON.stringify({}) };
    try {
      if (nodeService.includes("updateDataPointSelection")) {
        const response = await API.wizardpagenode.updateDataPointSelection({
          jobId: state.jobId,
          workflowId,
          nodeId,
          mode: serviceRequest,
          requestBody: requestParams,
        });
        if (response?.length) {
          response.forEach((selectionUpdate) => {
            dispatch(
              "pagebuilder/service/pushEvent",
              {
                event: {
                  eventType: "SelectionEvent",
                  payload: selectionUpdate,
                },
              },
              { root: true },
            );
          });
        }
      } else if (nodeService.includes("callNodeDataService")) {
        const response = await API.wizardpagenode.callNodeDataService({
          jobId: state.jobId,
          workflowId,
          nodeId,
          extensionType,
          serviceType: serviceRequest,
          body: requestParams,
        });
        callResponse.result = response;
      } else {
        let message = `The provided node service "${nodeService}" is not available.`;
        callResponse = { error: JSON.stringify({ code: 400, message }) };
        consola.warn(message);
      }
    } catch (e) {
      callResponse = {
        error: JSON.stringify({ code: 500, message: e?.title ?? String(e) }),
      };
    }
    return Promise.resolve(callResponse);
  },

  /**
   * Gives nested UI-extensions access to the DataApps API.
   * To be removed/refactored with as part of FEATKNAP-167.
   *
   * @param {String} method the rpc method to call
   * @param {Object} params rpc-method parameters
   */
  callKnimeUiApi({ state }, { method, params }) {
    if (method === "NodeService.getNodeView") {
      return API.wizardpagenode.getNodeViewForVirtualProject({
        jobId: state.jobId,
        virtualProjectId: params.projectId,
        workflowId: params.workflowId,
        nodeId: params.nodeId,
      });
    } else if (method === "NodeService.callNodeDataService") {
      return API.wizardpagenode.callNodeDataServiceForVirtualProject({
        jobId: state.jobId,
        virtualProjectId: params.projectId,
        workflowId: params.workflowId,
        nodeId: params.nodeId,
        extensionType: params.extensionType,
        serviceType: params.serviceType,
        body: params.dataServiceRequest,
      });
    } else {
      let message = `No endpoint to match the rpc-call "${method}".`;
      consola.warn(message);
      return { error: JSON.stringify({ code: 400, message }) };
    }
  },
  registerService() {
    // TODO: pagebuilder calls this action, should be implemented or not be called
    consola.trace("Implementation missing for `registerService`");
  },
  deregisterService() {
    // TODO: pagebuilder calls this action, should be implemented or not be called
    consola.trace("Implementation missing for `deregisterService`");
  },
  onChange() {
    // TODO: pagebuilder calls this action, should be implemented or not be called
    consola.trace("Implementation missing for `onChange`");
  },
};

export const getters = {
  downloadResourceLink:
    (state) =>
    ({ resourceId, nodeId }) => {
      if (!state.jobId) {
        return null;
      }
      const stubbedNodeId = removeComponentIdentifier(nodeId);
      const resourceName = `${resourceId}-${stubbedNodeId}`;
      return webResourceLocation.nodeOutputResource(resourceName);
    },
  reportDownloadLink:
    (state) =>
    ({ format }) => {
      if (!state.jobId) {
        return null;
      }
      return webResourceLocation.legacyReport(format);
    },
  uploadResourceLink:
    (state) =>
    ({ resourceId, nodeId }) => {
      if (!state.jobId) {
        return null;
      }
      const stubbedNodeId = replaceColons(removeComponentIdentifier(nodeId));
      return webResourceLocation.uploadResource(
        `${stubbedNodeId}-${resourceId}`,
      );
    },
  uploadResource:
    (state) =>
    ({ resource, nodeId, progressCallback, abortController }) => {
      if (!state.jobId) {
        return null;
      }
      if (!abortController) {
        const controller = new AbortController();
        state.abortController[nodeId] = controller;
        abortController = controller;
      }
      const stubbedNodeId = replaceColons(removeComponentIdentifier(nodeId));
      const url = webResourceLocation.uploadResource(
        `${stubbedNodeId}-${resource.name}`,
      );
      return new Promise((resolve) => {
        const xhr = new XMLHttpRequest();
        xhr.upload.addEventListener("progress", (e) => {
          if (e.lengthComputable) {
            progressCallback(Math.round((e.loaded * 100) / e.total));
          }
        });
        xhr.addEventListener("load", () => {
          if (xhr.status >= HTTP_OK_MIN && xhr.status < HTTP_OK_MAX) {
            resolve({
              response: {
                status: xhr.status,
                location: xhr.getResponseHeader("Location"),
              },
            });
          } else {
            resolve({
              errorResponse: { message: xhr.statusText || "Upload failed" },
            });
          }
        });
        xhr.addEventListener("error", () =>
          resolve({ errorResponse: { message: "Upload failed" } }),
        );
        xhr.addEventListener("abort", () =>
          resolve({ errorResponse: { cancelled: true } }),
        );
        abortController.signal.addEventListener("abort", () => xhr.abort());
        xhr.open("POST", url);
        xhr.send(resource);
      });
    },
  cancelUploadResource:
    (state) =>
    ({ nodeId }) => {
      state.abortController[nodeId]?.abort("Request cancelled.");
      delete state.abortController[nodeId];
    },
  uiExtResourceLocation:
    (state) =>
    ({ resourceInfo } = {}) => {
      if (state.uiExtUrl) {
        return state.uiExtUrl;
      }
      return webResourceLocation.uiExtensionResource(resourceInfo.path);
    },
};
