import Fuse from "fuse.js";

import type { AvailablePortTypes } from "@/api/custom-types";
import type { PortType } from "@/api/gateway-api/generated-api";

type SearchPortType = PortType & { typeId: string };

const fuseOptions = {
  shouldSort: true,
  isCaseSensitive: false,
  minMatchCharLength: 0,
};

/**
 * Remove duplicate ports by name
 */
const removeDuplicates = (array: SearchPortType[]): SearchPortType[] => {
  const uniqueIds: string[] = [];
  const out = array.filter((item) => {
    const isDuplicate = uniqueIds.includes(item.name);

    if (isDuplicate) {
      return false;
    }

    uniqueIds.push(item.name);

    return true;
  });

  return out;
};

const toPortObject = (
  availablePortTypes: AvailablePortTypes,
  typeId: string,
): SearchPortType => {
  const fullPortObject = availablePortTypes[typeId];
  return { ...fullPortObject, typeId };
};

/**
 * Creates a port search function from the given criteria
 */
export const makeTypeSearch = ({
  availablePortTypes,
  typeIds,
  suggestedTypeIds = [],
  showHidden = false,
}: {
  availablePortTypes: AvailablePortTypes;
  typeIds: string[];
  suggestedTypeIds?: string[];
  showHidden?: boolean;
}) => {
  const suggestedPorts = suggestedTypeIds.map((typeId) =>
    toPortObject(availablePortTypes, typeId),
  );

  const otherPorts = typeIds
    .map((typeId) => toPortObject(availablePortTypes, typeId))
    // sort non-suggested ports by name
    .sort((a, b) => a.name.localeCompare(b.name));

  const allPortTypes = removeDuplicates(
    suggestedPorts // place suggested ports at the top of the list
      .concat(otherPorts)
      // decide whether to hidden ports
      .filter((portType) => showHidden || !portType.hidden),
  );

  const searchEngine = new Fuse(allPortTypes, {
    keys: ["name"],
    ...fuseOptions,
  });

  type SearchOpts = Parameters<typeof searchEngine.search>[1];

  // displays all items for an empty search
  return function search(input = "", options?: SearchOpts) {
    const results =
      input === ""
        ? allPortTypes
        : searchEngine.search(input, options).map((result) => result.item);

    return results;
  };
};
