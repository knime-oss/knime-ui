import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { mount } from "@vue/test-utils";

import {
  KdsButton,
  KdsCheckboxGroup,
  KdsRadioButtonGroup,
  KdsTextInput,
} from "@knime/kds-components";

import { KaiInquiry } from "@/api/gateway-api/generated-api";
import { createKaiInquiry } from "@/test/factories";
import { mockStores } from "@/test/utils/mockStores";
import SelectionInquiryCard from "../SelectionInquiryCard.vue";

const FREEFORM_OPTION = {
  id: "reserved::freeform",
  label: "Type your own answer",
} as const;

type ComponentProps = InstanceType<typeof SelectionInquiryCard>["$props"];

const OPTIONS = [
  { id: "opt-a", label: "Option A" },
  { id: "opt-b", label: "Option B" },
  { id: "opt-c", label: "Option C" },
];

const createInquiry = (
  overrides: Partial<Parameters<typeof createKaiInquiry>[0]> = {},
) =>
  createKaiInquiry({
    inquiryType: KaiInquiry.InquiryTypeEnum.SingleChoice,
    title: "What would you like to do?",
    description: "Pick a direction for the workflow.",
    options: OPTIONS,
    timeoutSeconds: 0,
    metadata: {},
    ...overrides,
  });

describe("SelectionInquiryCard", () => {
  const doMount = (inquiry = createInquiry()) => {
    const mockedStores = mockStores();
    const wrapper = mount(SelectionInquiryCard, {
      props: { inquiry, chainType: "build" } satisfies ComponentProps,
      global: { plugins: [mockedStores.testingPinia] },
    });
    return { wrapper, mockedStores };
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("single-choice mode", () => {
    it("renders title and description from the inquiry", () => {
      const { wrapper } = doMount();

      expect(wrapper.find(".header").text()).toBe("What would you like to do?");
      expect(wrapper.find(".description").text()).toBe(
        "Pick a direction for the workflow.",
      );
    });

    it("renders Skip and Confirm buttons", () => {
      const { wrapper } = doMount();

      const buttons = wrapper.findAllComponents(KdsButton);
      expect(buttons).toHaveLength(2);
      expect(buttons[0].props("label")).toBe("Skip");
      expect(buttons[0].props("variant")).toBe("transparent");
      expect(buttons[1].props("label")).toBe("Confirm");
      expect(buttons[1].props("variant")).toBe("filled");
    });

    it("renders a radio group with all options including freeform", () => {
      const { wrapper } = doMount();

      const radioGroup = wrapper.findComponent(KdsRadioButtonGroup);
      expect(radioGroup.exists()).toBe(true);

      const values = radioGroup.props("possibleValues") as Array<{
        id: string;
        text: string;
      }>;
      expect(values).toHaveLength(4);
      expect(values[0]).toMatchObject({ id: "opt-a", text: "Option A" });
      expect(values[3]).toMatchObject({
        id: FREEFORM_OPTION.id,
        text: FREEFORM_OPTION.label,
      });
    });

    it("always pre-selects the first option regardless of defaultOptionId", () => {
      const { wrapper } = doMount(createInquiry({ defaultOptionId: "opt-b" }));

      expect(
        wrapper.findComponent(KdsRadioButtonGroup).props("modelValue"),
      ).toBe("opt-a");
    });

    it("pre-selects the first option when defaultOptionId is missing", () => {
      const { wrapper } = doMount(
        createInquiry({ defaultOptionId: "missing" }),
      );

      expect(
        wrapper.findComponent(KdsRadioButtonGroup).props("modelValue"),
      ).toBe("opt-a");
    });

    it("does not render freeform input field by default", () => {
      const { wrapper } = doMount();

      expect(wrapper.findComponent(KdsTextInput).exists()).toBe(false);
    });

    it("sends empty selectedOptionIds without freeformInput on Skip click", async () => {
      const { wrapper, mockedStores } = doMount();

      await wrapper.findAllComponents(KdsButton)[0].trigger("click");

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledWith({
        chainType: "build",
        selectedOptionIds: [],
      });
    });

    it("only responds once even if Skip and Confirm are both clicked", async () => {
      const { wrapper, mockedStores } = doMount();

      const buttons = wrapper.findAllComponents(KdsButton);
      await buttons[0].trigger("click");
      await buttons[1].trigger("click");

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledOnce();
    });

    it("confirms the selected radio option", async () => {
      const { wrapper, mockedStores } = doMount();

      const radioGroup = wrapper.findComponent(KdsRadioButtonGroup);
      await radioGroup.vm.$emit("update:modelValue", "opt-b");

      await wrapper.findAllComponents(KdsButton)[1].trigger("click");

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledWith({
        chainType: "build",
        selectedOptionIds: ["opt-b"],
      });
    });

    it("submits freeform text with the sentinel stripped from selectedOptionIds", async () => {
      const { wrapper, mockedStores } = doMount();

      await wrapper
        .findComponent(KdsRadioButtonGroup)
        .vm.$emit("update:modelValue", FREEFORM_OPTION.id);
      await wrapper
        .findComponent(KdsTextInput)
        .vm.$emit("update:model-value", "typed text");
      await wrapper.findAllComponents(KdsButton)[1].trigger("click");

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledWith({
        chainType: "build",
        selectedOptionIds: [],
        freeformInput: "typed text",
      });
    });

    it("shows the freeform input when the freeform radio option is selected", async () => {
      const { wrapper } = doMount();

      await wrapper
        .findComponent(KdsRadioButtonGroup)
        .vm.$emit("update:modelValue", FREEFORM_OPTION.id);

      expect(wrapper.findComponent(KdsTextInput).exists()).toBe(true);
    });

    it("does not submit when confirm is clicked with freeform selected but no text", async () => {
      const { wrapper, mockedStores } = doMount();

      await wrapper
        .findComponent(KdsRadioButtonGroup)
        .vm.$emit("update:modelValue", FREEFORM_OPTION.id);
      await wrapper.findAllComponents(KdsButton)[1].trigger("click");

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).not.toHaveBeenCalled();
    });

    it("disables confirm when freeform is selected but empty", async () => {
      const { wrapper } = doMount();

      await wrapper
        .findComponent(KdsRadioButtonGroup)
        .vm.$emit("update:modelValue", FREEFORM_OPTION.id);

      expect(wrapper.findAllComponents(KdsButton)[1].props("disabled")).toBe(
        true,
      );
    });

    it("auto-skips without suffix when timer expires", async () => {
      const { mockedStores } = doMount(createInquiry({ timeoutSeconds: 3 }));

      vi.advanceTimersByTime(3000);
      await nextTick();

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledWith({
        chainType: "build",
        selectedOptionIds: [],
      });
    });

    it("shows countdown on Skip button in the final 15 seconds", async () => {
      const { wrapper } = doMount(createInquiry({ timeoutSeconds: 60 }));

      const skipButton = wrapper.findAllComponents(KdsButton)[0];
      expect(skipButton.props("label")).toBe("Skip");

      vi.advanceTimersByTime(45000);
      await nextTick();

      expect(skipButton.props("label")).toBe("Skip (15)");
    });

    it("stops timer after user interaction", async () => {
      const { wrapper, mockedStores } = doMount(
        createInquiry({ timeoutSeconds: 10 }),
      );

      await wrapper.findAllComponents(KdsButton)[0].trigger("click");

      vi.advanceTimersByTime(10000);
      await nextTick();

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledOnce();
    });

    it("skips on unmount if not yet resolved", () => {
      const { wrapper, mockedStores } = doMount();

      wrapper.unmount();

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledWith({
        chainType: "build",
        selectedOptionIds: [],
      });
    });

    it("does not respond on unmount if already resolved", async () => {
      const { wrapper, mockedStores } = doMount();

      await wrapper.findAllComponents(KdsButton)[0].trigger("click");
      wrapper.unmount();

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledOnce();
    });

    it("enter keypress confirms the selected option", async () => {
      const { wrapper, mockedStores } = doMount();

      await wrapper
        .findComponent(KdsRadioButtonGroup)
        .vm.$emit("update:modelValue", "opt-b");
      await wrapper
        .find(".card-container")
        .trigger("keydown", { key: "Enter" });

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledWith(
        expect.objectContaining({ selectedOptionIds: ["opt-b"] }),
      );
    });

    it("enter keypress does not confirm when freeform is selected", async () => {
      const { wrapper, mockedStores } = doMount();

      await wrapper
        .findComponent(KdsRadioButtonGroup)
        .vm.$emit("update:modelValue", FREEFORM_OPTION.id);
      await wrapper
        .find(".card-container")
        .trigger("keydown", { key: "Enter" });

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).not.toHaveBeenCalled();
    });

    it("escape keypress skips", async () => {
      const { wrapper, mockedStores } = doMount();

      await wrapper
        .find(".card-container")
        .trigger("keydown", { key: "Escape" });

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledWith(
        expect.objectContaining({ selectedOptionIds: [] }),
      );
    });

    it("does not start a timer when timeoutSeconds is undefined", () => {
      const { wrapper, mockedStores } = doMount(
        createInquiry({ timeoutSeconds: undefined }),
      );

      vi.advanceTimersByTime(60000);

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).not.toHaveBeenCalled();

      wrapper.unmount();
    });
  });

  describe("multiple-choice mode", () => {
    const createMultiInquiry = (
      overrides: Partial<Parameters<typeof createKaiInquiry>[0]> = {},
    ) =>
      createInquiry({
        inquiryType: KaiInquiry.InquiryTypeEnum.MultipleChoice,
        description: "Pick one or more directions for the workflow.",
        ...overrides,
      });

    const doMultiMount = (inquiry = createMultiInquiry()) => doMount(inquiry);

    it("renders title and description from the inquiry", () => {
      const { wrapper } = doMultiMount();

      expect(wrapper.find(".header").text()).toBe("What would you like to do?");
      expect(wrapper.find(".description").text()).toBe(
        "Pick one or more directions for the workflow.",
      );
    });

    it("renders a checkbox group with all options including freeform", () => {
      const { wrapper } = doMultiMount();

      const checkboxGroup = wrapper.findComponent(KdsCheckboxGroup);
      expect(checkboxGroup.exists()).toBe(true);

      const values = checkboxGroup.props("possibleValues") as Array<{
        id: string;
        text: string;
      }>;
      expect(values).toHaveLength(4);
      expect(values[0]).toMatchObject({ id: "opt-a", text: "Option A" });
      expect(values[3]).toMatchObject({
        id: FREEFORM_OPTION.id,
        text: FREEFORM_OPTION.label,
      });
    });

    it("starts with no selections", () => {
      const { wrapper } = doMultiMount();

      expect(
        wrapper.findComponent(KdsCheckboxGroup).props("modelValue"),
      ).toEqual([]);
    });

    it("does not render freeform input field by default", () => {
      const { wrapper } = doMultiMount();

      expect(wrapper.findComponent(KdsTextInput).exists()).toBe(false);
    });

    it("sends empty selectedOptionIds without freeformInput on Skip click", async () => {
      const { wrapper, mockedStores } = doMultiMount();

      await wrapper.findAllComponents(KdsButton)[0].trigger("click");

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledWith({
        chainType: "build",
        selectedOptionIds: [],
      });
    });

    it("only responds once even if Skip and Confirm are both clicked", async () => {
      const { wrapper, mockedStores } = doMultiMount();

      const buttons = wrapper.findAllComponents(KdsButton);
      await buttons[0].trigger("click");
      await buttons[1].trigger("click");

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledOnce();
    });

    it("submits multiple selected options", async () => {
      const { wrapper, mockedStores } = doMultiMount();

      const checkboxGroup = wrapper.findComponent(KdsCheckboxGroup);
      await checkboxGroup.vm.$emit("update:modelValue", ["opt-a", "opt-c"]);
      await wrapper.findAllComponents(KdsButton)[1].trigger("click");

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledWith({
        chainType: "build",
        selectedOptionIds: ["opt-a", "opt-c"],
      });
    });

    it("submits regular selections together with freeform, sentinel stripped", async () => {
      const { wrapper, mockedStores } = doMultiMount();

      const checkboxGroup = wrapper.findComponent(KdsCheckboxGroup);
      await checkboxGroup.vm.$emit("update:modelValue", [
        "opt-a",
        FREEFORM_OPTION.id,
      ]);
      await wrapper
        .findComponent(KdsTextInput)
        .vm.$emit("update:model-value", "extra context");
      await wrapper.findAllComponents(KdsButton)[1].trigger("click");

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledWith({
        chainType: "build",
        selectedOptionIds: ["opt-a"],
        freeformInput: "extra context",
      });
    });

    it("preserves the freeform draft when toggled off and on again", async () => {
      const { wrapper } = doMultiMount();

      const checkboxGroup = wrapper.findComponent(KdsCheckboxGroup);
      await checkboxGroup.vm.$emit("update:modelValue", [FREEFORM_OPTION.id]);
      await wrapper
        .findComponent(KdsTextInput)
        .vm.$emit("update:model-value", "keep me");
      await checkboxGroup.vm.$emit("update:modelValue", []);
      await nextTick();
      await checkboxGroup.vm.$emit("update:modelValue", [FREEFORM_OPTION.id]);
      await nextTick();

      const freeformInput = wrapper.find(
        "input[aria-label='Freeform response']",
      );
      expect(freeformInput.exists()).toBe(true);
      expect((freeformInput.element as HTMLInputElement).value).toBe("keep me");
    });

    it("does not submit when confirm is clicked without any selection", async () => {
      const { wrapper, mockedStores } = doMultiMount();

      await wrapper.findAllComponents(KdsButton)[1].trigger("click");

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).not.toHaveBeenCalled();
    });

    it("does not submit when freeform is selected but empty", async () => {
      const { wrapper, mockedStores } = doMultiMount();

      await wrapper
        .findComponent(KdsCheckboxGroup)
        .vm.$emit("update:modelValue", [FREEFORM_OPTION.id]);
      await wrapper.findAllComponents(KdsButton)[1].trigger("click");

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).not.toHaveBeenCalled();
    });

    it("disables confirm when there is no valid selection", () => {
      const { wrapper } = doMultiMount();

      expect(wrapper.findAllComponents(KdsButton)[1].props("disabled")).toBe(
        true,
      );
    });

    it("enter keypress confirms checked options", async () => {
      const { wrapper, mockedStores } = doMultiMount();

      await wrapper
        .findComponent(KdsCheckboxGroup)
        .vm.$emit("update:modelValue", ["opt-a", "opt-c"]);
      await wrapper
        .find(".card-container")
        .trigger("keydown", { key: "Enter" });

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledWith(
        expect.objectContaining({ selectedOptionIds: ["opt-a", "opt-c"] }),
      );
    });

    it("enter keypress does not confirm when freeform is checked", async () => {
      const { wrapper, mockedStores } = doMultiMount();

      await wrapper
        .findComponent(KdsCheckboxGroup)
        .vm.$emit("update:modelValue", [FREEFORM_OPTION.id]);
      await wrapper
        .find(".card-container")
        .trigger("keydown", { key: "Enter" });

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).not.toHaveBeenCalled();
    });

    it("escape keypress skips", async () => {
      const { wrapper, mockedStores } = doMultiMount();

      await wrapper
        .find(".card-container")
        .trigger("keydown", { key: "Escape" });

      expect(
        mockedStores.aiAssistantStore.respondToInquiry,
      ).toHaveBeenCalledWith(
        expect.objectContaining({ selectedOptionIds: [] }),
      );
    });
  });
});
