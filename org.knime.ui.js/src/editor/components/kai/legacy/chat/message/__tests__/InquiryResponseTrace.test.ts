import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";

import CircleCheckIcon from "@knime/styles/img/icons/circle-check.svg";
import LenseCheckIcon from "@knime/styles/img/icons/lense-check.svg";

import { KaiInquiry, KaiInquiryOption } from "@/api/gateway-api/generated-api";
import type { InquiryTrace } from "@/store/ai/types";
import InquiryResponseTrace from "../InquiryResponseTrace.vue";

describe("InquiryResponseTrace", () => {
  type ComponentProps = InstanceType<typeof InquiryResponseTrace>["$props"];

  const permissionTrace: InquiryTrace = {
    inquiry: {
      inquiryId: "inq-1",
      inquiryType: KaiInquiry.InquiryTypeEnum.Permission,
      title: "Allow data sampling?",
      description: "K-AI wants to sample data.",
      options: [
        {
          id: "deny",
          label: "Deny",
          style: KaiInquiryOption.StyleEnum.Secondary,
        },
        {
          id: "allow",
          label: "Allow",
          style: KaiInquiryOption.StyleEnum.Primary,
        },
      ],
      timeoutSeconds: 60,
      defaultOptionId: "deny",
    },
    selectedOptionIds: ["allow"],
  };

  const choiceTrace: InquiryTrace = {
    inquiry: {
      inquiryId: "inq-2",
      inquiryType: KaiInquiry.InquiryTypeEnum.SingleChoice,
      title: "What next?",
      description: "Pick a direction.",
      options: [
        { id: "opt-a", label: "Option A" },
        { id: "opt-b", label: "Option B" },
      ],
      timeoutSeconds: 60,
      defaultOptionId: "opt-a",
    },
    selectedOptionIds: ["opt-a"],
  };

  const doMount = ({ props }: { props?: Partial<ComponentProps> } = {}) => {
    const wrapper = mount(InquiryResponseTrace, {
      props: { trace: permissionTrace, ...props },
    });
    return { wrapper };
  };

  describe("icon", () => {
    it("shows LenseCheckIcon for choice inquiries", () => {
      const { wrapper } = doMount({ props: { trace: choiceTrace } });

      expect(wrapper.findComponent(LenseCheckIcon).exists()).toBe(true);
      expect(wrapper.findComponent(CircleCheckIcon).exists()).toBe(false);
    });

    it("shows CircleCheckIcon for permission inquiries", () => {
      const { wrapper } = doMount();

      expect(wrapper.findComponent(CircleCheckIcon).exists()).toBe(true);
      expect(wrapper.findComponent(LenseCheckIcon).exists()).toBe(false);
    });
  });

  describe("content", () => {
    it("renders the inquiry title", () => {
      const { wrapper } = doMount();

      expect(wrapper.find(".title").text()).toBe("Allow data sampling?");
    });

    it("renders the selected option's label", () => {
      const { wrapper } = doMount();

      expect(wrapper.find(".selection-label").text()).toBe("Allow");
    });

    it("falls back to the selected option id when the option is not found", () => {
      const { wrapper } = doMount({
        props: {
          trace: {
            ...permissionTrace,
            selectedOptionIds: ["unknown-id"],
          },
        },
      });

      expect(wrapper.find(".selection-label").text()).toBe("unknown-id");
    });

    it("appends the suffix in parentheses", () => {
      const { wrapper } = doMount({
        props: {
          trace: { ...permissionTrace, suffix: "Saved" },
        },
      });

      expect(wrapper.find(".selection-label").text()).toBe("Allow (Saved)");
    });

    it("does not append parentheses when suffix is absent", () => {
      const { wrapper } = doMount();

      expect(wrapper.find(".selection-label").text()).toBe("Allow");
    });
  });

  describe("skipped", () => {
    it("renders 'Skipped' when neither options nor freeform are provided", () => {
      const { wrapper } = doMount({
        props: {
          trace: {
            ...choiceTrace,
            selectedOptionIds: [],
          },
        },
      });

      expect(wrapper.find(".selection-label").text()).toBe("Skipped");
    });

    it("renders suffix when suffix is provided", () => {
      const { wrapper } = doMount({
        props: {
          trace: {
            ...choiceTrace,
            selectedOptionIds: [],
            suffix: "Timed out",
          },
        },
      });

      expect(wrapper.find(".selection-label").text()).toBe(
        "Skipped (Timed out)",
      );
    });
  });

  describe("freeform response", () => {
    it("renders the freeform response text when provided", () => {
      const { wrapper } = doMount({
        props: {
          trace: {
            ...choiceTrace,
            selectedOptionIds: [],
            freeformInput: "I want something else entirely",
          },
        },
      });

      expect(wrapper.find(".selection-label").text()).toBe(
        "I want something else entirely",
      );
    });

    it("is not considered skipped when freeform input is present", () => {
      const { wrapper } = doMount({
        props: {
          trace: {
            ...choiceTrace,
            selectedOptionIds: [],
            freeformInput: "My idea",
          },
        },
      });

      expect(wrapper.find(".selection-label").text()).not.toContain("Skipped");
    });

    it("renders multiple selected options on separate lines", () => {
      const { wrapper } = doMount({
        props: {
          trace: {
            ...choiceTrace,
            inquiry: {
              ...choiceTrace.inquiry,
              inquiryType: KaiInquiry.InquiryTypeEnum.MultipleChoice,
              options: [
                { id: "opt-a", label: "Option A" },
                { id: "opt-b", label: "Option B" },
                { id: "opt-c", label: "Option C" },
              ],
            },
            selectedOptionIds: ["opt-a", "opt-c"],
          },
        },
      });

      const optionLines = wrapper.find(".selection-label").findAll("span");
      expect(optionLines).toHaveLength(2);
      expect(optionLines[0].text()).toBe("Option A");
      expect(optionLines[1].text()).toBe("Option C");
    });

    it("renders selected options together with freeform input", () => {
      const { wrapper } = doMount({
        props: {
          trace: {
            ...choiceTrace,
            selectedOptionIds: ["opt-a"],
            freeformInput: "extra",
          },
        },
      });

      const optionLines = wrapper.find(".selection-label").findAll("span");
      expect(optionLines).toHaveLength(2);
      expect(optionLines[0].text()).toBe("Option A");
      expect(optionLines[1].text()).toBe("extra");
    });

    it("shows LenseCheckIcon for multipleChoice inquiries", () => {
      const { wrapper } = doMount({
        props: {
          trace: {
            ...choiceTrace,
            inquiry: {
              ...choiceTrace.inquiry,
              inquiryType: KaiInquiry.InquiryTypeEnum.MultipleChoice,
            },
            selectedOptionIds: ["opt-a", "opt-b"],
          },
        },
      });

      expect(wrapper.findComponent(LenseCheckIcon).exists()).toBe(true);
      expect(wrapper.findComponent(CircleCheckIcon).exists()).toBe(false);
    });
  });
});
