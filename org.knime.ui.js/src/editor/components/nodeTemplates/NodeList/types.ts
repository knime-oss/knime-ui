import type {
  ComponentNodeTemplatePreview,
  NodeTemplateWithExtendedPorts,
} from "@/lib/data-mappers";

export type ListItem =
  | NodeTemplateWithExtendedPorts
  | ComponentNodeTemplatePreview;

export const navigationKeys = [
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
] as const;

export type NavigationKey = (typeof navigationKeys)[number];
export type NavReachedEvent = { key: NavigationKey; startIndex: number };
