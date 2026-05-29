import { h as createElement } from "vue";

import { PortIcon, type PortIconProps } from "@knime/product-features/nodes";

import * as $shapes from "@/style/shapes";

/**
 * Higher order component that wraps a `PortIcon` output in an svg element.
 */
export const portIconRenderer = (
  portConfig: PortIconProps,
  portSize?: `${string}px`,
) => ({
  render() {
    const width = portSize ?? `${$shapes.portSize}px`;
    const icon = createElement(PortIcon, {
      ...portConfig,
      style: { width },
    });

    return icon;
  },
});
