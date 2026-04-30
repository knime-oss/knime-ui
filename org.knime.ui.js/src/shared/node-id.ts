/**
 * Strips the component identifier prefix (`:0:` segments and leading `0:`)
 * from a KNIME node ID, producing the "stubbed" form used in resource URLs.
 *
 * Example: `"0:1:0:2:3"` → `"1:2:3"`
 */
export const removeComponentIdentifier = (nodeId: string) =>
  nodeId.replace(/:0:/g, ":").replace(/^0:/, "");
