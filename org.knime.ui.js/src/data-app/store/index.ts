import { createStore as __createStore } from "vuex";

import * as apiStoreConfig from "./api";
import * as wizardExecutionStoreConfig from "./wizardExecution";

export const createStore = () => {
  const store = __createStore({
    modules: {
      api: {
        namespaced: true,
        ...apiStoreConfig,
      },
      wizardExecution: {
        namespaced: true,
        ...wizardExecutionStoreConfig,
      },
    },
  });

  return store;
};
