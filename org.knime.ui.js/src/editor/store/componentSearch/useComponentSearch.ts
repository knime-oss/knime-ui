import { readonly, ref } from "vue";
import { useDebounceFn } from "@vueuse/core";
import { API } from "@api";

import { promise } from "@knime/utils";

import type { NodeRelation } from "@/api/custom-types";
import type { ComponentNodeTemplateWithExtendedPorts } from "@/lib/data-mappers";
import { nodeTemplate } from "@/lib/data-mappers";

const PAGE_SIZE = 100;
const SEARCH_DEBOUNCE_MS = 300;

export const useComponentSearch = () => {
  const isLoading = ref(false);
  const hasLoaded = ref(false);
  const query = ref("");
  const portTypeId = ref<string | null>(null);
  const nodeRelation = ref<NodeRelation | null>(null);
  const currentOffset = ref(0);

  const results = ref<ComponentNodeTemplateWithExtendedPorts[]>([]);
  let abortController: AbortController;

  const getPortFilters = () => ({
    inPort:
      nodeRelation.value === "SUCCESSORS" ? portTypeId.value ?? null : null,
    outPort:
      nodeRelation.value === "PREDECESSORS" ? portTypeId.value ?? null : null,
  });

  const fetchResults = async (
    params: { append?: boolean; onDone?: () => void } = {},
  ): Promise<void> => {
    const { append = false } = params;

    isLoading.value = true;

    const { abortController: newAbortController, runAbortablePromise } =
      promise.createAbortablePromise();

    if (abortController) {
      abortController.abort();
    }

    abortController = newAbortController;

    try {
      const requestOffset = append ? currentOffset.value * PAGE_SIZE : 0;

      consola.info("componentSearch:: Fetching results", {
        query: query.value,
        offset: requestOffset,
        limit: PAGE_SIZE,
      });

      const response = await runAbortablePromise(async () => {
        const { inPort, outPort } = getPortFilters();

        const request: Parameters<typeof API.space.suggestComponents>[0] = {
          query: query.value,
          offset: requestOffset,
          limit: PAGE_SIZE,
          ...(inPort !== null && { inPort }),
          ...(outPort !== null && { outPort }),
        };

        const apiResponse = await API.space.suggestComponents(request);

        return apiResponse.map(
          nodeTemplate.toComponentTemplateWithExtendedPorts,
        );
      });

      results.value = append ? results.value.concat(response) : response;

      hasLoaded.value = true;
      currentOffset.value = append ? currentOffset.value + 1 : 1;

      params.onDone?.();
    } catch (error) {
      if (error instanceof promise.AbortError) {
        return;
      }

      throw error;
    } finally {
      isLoading.value = false;
    }
  };

  const debouncedFetchResults = useDebounceFn(fetchResults, SEARCH_DEBOUNCE_MS);

  /**
   * Performs a search using the given query term. This method is debounced.
   *
   * Because of the debouncing behavior, awaiting the returned promise does not
   * reliably indicate when the underlying request has actually been executed.
   * The promise may resolve before the debounced call is triggered.
   *
   * If you need to run logic *only* after the debounced request has been executed and
   * completed, provide the optional `onDone` callback. This callback is invoked
   * once the debounced request has finished.
   */
  const searchByQueryDebounced = async (
    value: string,
    opts: {
      onDone?: () => void;
      portTypeId?: string | null;
      nodeRelation?: NodeRelation | null;
    } = {},
  ) => {
    query.value = value;
    portTypeId.value = opts.portTypeId ?? null;
    nodeRelation.value = opts.nodeRelation ?? null;
    currentOffset.value = 0;
    results.value = [];
    hasLoaded.value = false;
    isLoading.value = true;

    await debouncedFetchResults({ onDone: opts.onDone });
  };

  const setSearchContext = (
    opts: {
      portTypeId?: string | null;
      nodeRelation?: NodeRelation | null;
    } = {},
  ) => {
    portTypeId.value = opts.portTypeId ?? null;
    nodeRelation.value = opts.nodeRelation ?? null;
  };

  const clearSearch = () => {
    query.value = "";
    portTypeId.value = null;
    nodeRelation.value = null;
    currentOffset.value = 0;
    results.value = [];
    hasLoaded.value = false;
    isLoading.value = false;
  };

  return {
    query: readonly(query),
    isLoading: readonly(isLoading),
    hasLoaded: readonly(hasLoaded),
    results,
    searchComponents: (opts: { append?: boolean } = {}) => fetchResults(opts),
    searchByQueryDebounced,
    setSearchContext,
    clearSearch,
  };
};
