import { Sparkles, LoaderCircle } from "lucide-react";

import ChatWindow from "@/components/chat/ChatWindow";
import ChatInput from "@/components/chat/ChatInput";

const ChatLayout = ({
  approval = null,
  onApproval,
  onRetry,
  title = "AgentFlow Assistant",
  subtitle = "Ready to help",
  badge = "AI CHAT",
  messages = [],
  loading = false,
  historyLoading = false,
  error = null,
  onSendMessage,
  onClearChat,
  onSelectAgent,
  showAgentSelector = true,
  welcomeLabel = "Your AI Workspace",
  welcomeTitle = "Your AI Workspace",
  welcomeDescription = "Ask questions, explore ideas, and automate your workflow.",
}) => {
  const hasMessages = messages.length > 0;
  const showWelcome = !historyLoading && !hasMessages;

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#080B16] text-white lg:flex-row">
      <main className="mx-auto flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden px-3 pt-4 sm:px-6 lg:px-10 lg:pt-6">
        {/* Welcome Section */}
        {showWelcome && (
          <section className="mb-4 shrink-0">
            <div className="mb-1.5 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-violet-400 sm:text-xs">
              <Sparkles size={14} />
              {welcomeLabel}
            </div>

            <h1 className="text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">
              {welcomeTitle}
            </h1>

            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              {welcomeDescription}
            </p>
          </section>
        )}

        {/* Chat Container */}
        <section className="mb-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#0C1120] shadow-2xl shadow-black/20 sm:mb-5 sm:rounded-2xl">
          {/* Messages Area */}
          <div className="min-h-0 flex-1 overflow-hidden">
            {historyLoading ? (
              <div className="flex h-full items-center justify-center">
                <LoaderCircle
                  size={25}
                  className="animate-spin text-violet-400"
                />
              </div>
            ) : (
              <ChatWindow
                messages={messages}
                loading={loading}
                error={error}
                onSuggestionClick={onSendMessage}
                approval={approval}
                onApproval={onApproval}
                onRetry={onRetry}
              />
            )}
          </div>

          {/* Fixed Chat Input */}
          <div className="z-10 shrink-0 border-t border-white/[0.08] bg-[#0C1120]">
            <ChatInput
              onSend={onSendMessage}
              loading={loading || historyLoading}
              onSelectAgent={onSelectAgent}
              showAgentSelector={showAgentSelector}
            />
          </div>
        </section>
      </main>
    </div>
  );
};

export default ChatLayout;