import { afterEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";

import {
  NodeDescriptionTabs,
  type PortTemplate,
} from "@knime/product-features/nodes";

import { PortType } from "@/api/gateway-api/generated-api.ts";
import ExternalResourcesList from "@/components/common/ExternalResourcesList.vue";
import { workflowDomain } from "@/lib/workflow-domain";
import {
  PORT_TYPE_IDS,
  createAvailablePortTypes,
  createPort,
} from "@/test/factories";
import { mockStores } from "@/test/utils/mockStores";
import NodeDescriptionLayout from "../NodeDescriptionLayout.vue";

const createPortTemplate = (data?: Partial<PortTemplate>): PortTemplate => {
  const availablePortTypes = createAvailablePortTypes({
    "org.some.otherPorType": {
      kind: PortType.KindEnum.Other,
      name: "some other port",
    },
  });

  const port = createPort({
    typeId: data?.type ?? PORT_TYPE_IDS.BufferedDataTable,
  });

  const fullPort = workflowDomain.port.typeIdToFullPortType(
    availablePortTypes,
    port.typeId,
  );

  return {
    id: data?.id ?? "id",
    name: data?.name ?? "name",
    description: data?.description ?? "description",
    type: fullPort.kind,
    typeDisplayName: data?.typeDisplayName ?? "display name",
    color: fullPort.color,
    optional: data?.optional,
  };
};

describe("NodeDescription", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  type ComponentProps = InstanceType<typeof NodeDescriptionLayout>["$props"];
  type MountOpts = {
    props?: Partial<ComponentProps>;
  };

  const defaultProps: ComponentProps = {
    name: "Test",
  };

  const doMount = ({ props = {} }: MountOpts = {}) => {
    const mockedStores = mockStores();

    const wrapper = mount(NodeDescriptionLayout, {
      props: { ...defaultProps, ...props },
      global: { plugins: [mockedStores.testingPinia] },
    });

    return { wrapper };
  };

  it("renders all components", () => {
    const inPorts = [createPortTemplate()];
    const outPorts = [createPortTemplate()];
    const { wrapper } = doMount({
      props: {
        name: "Foo",
        links: [{ url: "", text: "" }],
        inPorts,
        outPorts,
      },
    });

    expect(wrapper.findComponent(ExternalResourcesList).exists()).toBe(true);
    expect(wrapper.findComponent(NodeDescriptionTabs).exists()).toBe(true);
    expect(
      wrapper.findComponent(NodeDescriptionTabs).props("inputPorts"),
    ).toEqual(inPorts);
    expect(
      wrapper.findComponent(NodeDescriptionTabs).props("outputPorts"),
    ).toEqual(outPorts);
  });

  it("renders name", () => {
    const { wrapper } = doMount();
    const title = wrapper.find("h2");
    expect(title.text()).toBe("Test");
  });

  it("renders placeholder text if there is no description", () => {
    const { wrapper } = doMount();
    const description = wrapper.find("span");
    expect(description.text()).toBe("There is no description for this node.");
  });
});
