import { computed, onBeforeMount } from "vue";
import { storeToRefs } from "pinia";

import { useKdsDynamicModal } from "@knime/kds-components";

import { KaiMessage } from "@/api/gateway-api/generated-api";
import { getToastPresets } from "@/services/toastPresets";
import { useAiProviderStore } from "@/store/ai/aiProvider";
import { useAIAssistantStore } from "@/store/ai/legacy/aiAssistant";
import type { ChainType, Message } from "@/store/ai/types";
import { isAuthError } from "../utils";

import { isSameDay } from "./utils";

class MessageSeparator {
  timestamp: number;

  constructor(timestamp: number) {
    this.timestamp = timestamp;
  }
}

const useChat = (chainType: ChainType) => {
  const aiAssistant = storeToRefs(useAIAssistantStore());
  const { makeAiRequest, abortAiRequest, fetchUsage, setDraftMessage } =
    useAIAssistantStore();
  const { uiStrings, disconnectAiProvider } = useAiProviderStore();

  const { askConfirmation } = useKdsDynamicModal();

  const { toastPresets } = getToastPresets();

  const messagesWithSeparators = computed(() => {
    // Computes an array of messages interlaced with day separators.

    const now = Date.now();
    const rawMessages = aiAssistant[chainType].value.messages;
    const initialTimestamp = rawMessages[0]?.timestamp ?? now;
    const welcomeMessage: Message = {
      role: KaiMessage.RoleEnum.Assistant,
      content: uiStrings.welcomeMessages?.[chainType] ?? "",
      timestamp: initialTimestamp,
    };

    const allMessages: Message[] = [
      // The first message is always a welcome message.
      welcomeMessage,
      ...rawMessages,
    ];

    // Initialize array for messages and separators.
    const result: (Message | MessageSeparator)[] = [];

    for (let i = 0; i < allMessages.length; i++) {
      const currMsg = allMessages[i];
      const currMsgTimestamp = currMsg?.timestamp ?? now;
      // Use previous message's timestamp or fallback to current date for first loop iteration.
      const prevMsgTimestamp = allMessages[i - 1]?.timestamp ?? now;

      // Add a separator when the day changes
      if (!isSameDay(currMsgTimestamp, prevMsgTimestamp)) {
        result.push(new MessageSeparator(currMsgTimestamp));
      }

      if (currMsg) {
        result.push(currMsg);
      }
    }
    return result;
  });

  const isProcessing = computed(
    () => aiAssistant[chainType].value.isProcessing,
  );

  const incomingTokens = computed(
    () => aiAssistant[chainType].value.incomingTokens,
  );

  const statusUpdate = computed(
    () => aiAssistant[chainType].value.statusUpdate,
  );

  const pendingInquiry = computed(
    () => aiAssistant[chainType].value.pendingInquiry,
  );

  const pendingInquiryTraces = computed(
    () => aiAssistant[chainType].value.pendingInquiryTraces,
  );

  const lastUserMessage = computed(() => {
    const messages = aiAssistant[chainType].value.messages;

    const lastUserMessage = messages.findLast(
      (message: Message) => message.role === KaiMessage.RoleEnum.User,
    );

    return lastUserMessage?.content ?? "";
  });

  const draftMessage = computed(
    () => aiAssistant[chainType].value.draftMessage,
  );

  const saveDraftMessage = (message: string) => {
    setDraftMessage({ chainType, message });
  };

  const lastAiMessage = computed(() => {
    const messages = aiAssistant[chainType].value.messages;

    return (
      messages.findLast(
        (message: Message) => message.role === KaiMessage.RoleEnum.Assistant,
      ) ?? null
    );
  });

  const sendMessage = async ({
    message,
    targetNodes = [],
  }: {
    message: string;
    targetNodes?: string[];
  }) => {
    try {
      await makeAiRequest({
        chainType,
        message,
        targetNodes,
      });
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "message" in error &&
        typeof error.message === "string" &&
        isAuthError(error.message)
      ) {
        toastPresets.connectivity.hubSessionExpired();

        // mark the provider as disconnected to trigger the Login Panel
        disconnectAiProvider();
      }
    }
  };

  const abortSendMessage = async () => {
    const { confirmed } = await askConfirmation({
      headline: "Confirm action",
      message:
        "Are you sure you want to abort the request to the KNIME AI Assistant?",
    });

    if (confirmed) {
      abortAiRequest({ chainType });
    }
  };

  onBeforeMount(fetchUsage);

  return {
    messagesWithSeparators,
    isProcessing,
    incomingTokens,
    statusUpdate,
    pendingInquiry,
    pendingInquiryTraces,
    lastUserMessage,
    lastAiMessage,
    draftMessage,
    saveDraftMessage,
    sendMessage,
    abortSendMessage,
  };
};

export { useChat, MessageSeparator };
