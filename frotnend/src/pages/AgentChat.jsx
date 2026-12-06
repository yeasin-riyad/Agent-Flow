
import { useEffect, useRef, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, Navigate } from "react-router-dom";

import ChatLayout from "@/components/chat/ChatLayout";

import {
  getAgentChats,
  sendAgentChatMessage,
  resumeAgentChat,
} from "@/features/chat/chatThunks";

import { clearAgentChat } from "@/features/chat/chatSlice";

const EMPTY_AGENT_CHAT = {
  agent: null,
  messages: [],
  loading: false,
  historyLoading: false,
  error: null,
  approval: null,
};

const AgentChat = () => {
  const { agentId } = useParams();
  const dispatch = useDispatch();

  // Keep original File objects outside Redux
  const filesByMessageId = useRef({});

  const agentChat = useSelector(
    (state) => state.chat.agents[agentId] || EMPTY_AGENT_CHAT
  );

  const {
    agent,
    messages,
    loading,
    historyLoading,
    error,
    approval,
  } = agentChat;

  useEffect(() => {
    if (agentId) {
      dispatch(getAgentChats(agentId));
    }
  }, [dispatch, agentId]);

  // ==========================================
  // SEND MESSAGE
  // ==========================================


  // ==========================================
  // SEND MESSAGE / HANDLE TEXT APPROVAL
  // ==========================================

  const handleSendMessage = useCallback(
    async (message, attachments = []) => {
      const normalizedMessage = message.trim().toLowerCase();

      // Handle text-based approval when approval is pending
      if (approval && attachments.length === 0) {
        const approveCommands = [
          "yes",
          "send",
          "approve",
          "approved",
          "confirm",
          "yes send",
          "send it",
          "go ahead",
          "proceed",
        ];

        const rejectCommands = [
          "no",
          "reject",
          "cancel",
          "deny",
          "don't send",
          "do not send",
        ];

        if (approveCommands.includes(normalizedMessage)) {
          return dispatch(
            resumeAgentChat({
              agentId,
              approved: true,
            })
          ).unwrap();
        }

        if (rejectCommands.includes(normalizedMessage)) {
          return dispatch(
            resumeAgentChat({
              agentId,
              approved: false,
            })
          ).unwrap();
        }
      }

      // Normal agent chat message
      const request = dispatch(
        sendAgentChatMessage({
          agentId,
          message,
          attachments,
        })
      );

      filesByMessageId.current[request.requestId] = attachments;

      return request.unwrap();
    },
    [dispatch, agentId, approval]
  );


  // ==========================================
  // RETRY FAILED MESSAGE
  // ==========================================

const handleRetryMessage = (failedMessage) => {
  if (loading || failedMessage.status !== "failed") return;

  const attachments = filesByMessageId.current[failedMessage.id] || [];

  return dispatch(
    sendAgentChatMessage({
      agentId,
      message: failedMessage.content,
      attachments,
      retryMessageId: failedMessage.id,
    })
  ).unwrap();
};

  // ==========================================
  // APPROVAL
  // ==========================================


  const handleApproval = useCallback(
    async (approved) => {
      if (loading || !approval) return;

      return dispatch(
        resumeAgentChat({
          agentId,
          approved,
        })
      ).unwrap();
    },
    [dispatch, agentId, loading, approval]
  );


  // ==========================================
  // CLEAR CHAT
  // ==========================================

  const handleClearChat = () => {
    if (loading || !messages.length) return;

    dispatch(clearAgentChat(agentId));

    // Clear local attachment references
    filesByMessageId.current = {};
  };

  // ==========================================
  // VALIDATION
  // ==========================================

  if (!agentId) {
    return <Navigate to="/agents" replace />;
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <ChatLayout
      title={agent?.name || "Your AI Agent"}
      subtitle="Your dedicated AI assistant"
      badge="AGENT CHAT"
      messages={messages}
      loading={loading}
      historyLoading={historyLoading}
      error={error}
      approval={approval}
      onApproval={handleApproval}
      onSendMessage={handleSendMessage}
      onRetry={handleRetryMessage}
      onClearChat={handleClearChat}
      showAgentSelector={false}
      welcomeLabel="Your Personal AI Agent"
      welcomeTitle={`Chat with ${agent?.name || "your agent"}`}
      welcomeDescription="Your Agent uses its own instructions, knowledge base, and assigned tools."
    />
  );
};

export default AgentChat;
