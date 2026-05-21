import { storeToRefs } from "pinia";

import { useApplicationStore } from "@/store/application/application";

export const useKaiMode = () => {
  const { kaiMode } = storeToRefs(useApplicationStore());

  return { kaiMode };
};
