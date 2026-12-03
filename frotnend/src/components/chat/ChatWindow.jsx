
import { useEffect, useRef } from "react";

import {
  Bot,
  LoaderCircle,
  AlertCircle,
  ShieldCheck,
  Check,
  X,
  Sparkles,
  LockKeyhole,
} from "lucide-react";

import ChatMessage from "./ChatMessage";
import EmptyChat from "./EmptyChat";

const ChatWindow = ({
  messages = [],
  loading = false,
  error = null,
  approval = null,
  onApproval,
  onSuggestionClick,
}) => {
  const bottomRef = useRef(null);

  // Auto Scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading, approval, error]);

  return (
   <div className="h-full min-h-0 overflow-y-auto">
  <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-4 py-6 sm:px-6">

        {/* EMPTY CHAT */}
        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col justify-center">
            <EmptyChat onSuggestionClick={onSuggestionClick} />
          </div>
        ) : (
          <div className="flex flex-col gap-6 sm:gap-8">

            {/* CHAT MESSAGES */}
            {messages.map((message, index) => (
              <ChatMessage
                key={message.id || index}
                message={message}
              />
            ))}

            {/* AI THINKING INDICATOR */}
            {loading && (
              <div className="flex items-end gap-2.5 sm:gap-3">

                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-gradient-to-br from-violet-500/15 to-blue-500/10 text-violet-300 sm:h-9 sm:w-9">
                  <Bot size={18} />
                </div>

                <div className="flex items-center gap-3 rounded-2xl rounded-bl-md border border-white/[0.08] bg-[#111729] px-4 py-3.5 shadow-lg shadow-black/10">

                  <div className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-400 [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-400 [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-400" />
                  </div>

                  <span className="text-xs font-medium text-slate-400">
                    AgentFlow is thinking...
                  </span>

                  <Sparkles
                    size={13}
                    className="text-violet-400"
                  />
                </div>
              </div>
            )}

            {/* ERROR MESSAGE */}
            {error && (
              <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.06] p-3.5 sm:p-4">

                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-400">
                  <AlertCircle size={17} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-red-300">
                    Something went wrong
                  </p>

                  <p className="mt-1 break-words text-xs leading-5 text-red-300/70">
                    {error}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* HUMAN APPROVAL */}
        {approval && (
          <section className="mt-6 overflow-hidden rounded-2xl border border-amber-400/20 bg-[#111729] shadow-xl shadow-black/10 sm:mt-8">

            {/* Approval Header */}
            <div className="border-b border-amber-400/10 bg-amber-500/[0.04] p-4 sm:p-5">

              <div className="flex items-start gap-3">

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/15 bg-amber-500/10 text-amber-400">
                  <ShieldCheck size={21} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-white">
                      {approval.title || "Action approval required"}
                    </h3>

                    <span className="rounded-full border border-amber-400/20 bg-amber-500/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-400">
                      Awaiting approval
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs leading-5 text-slate-400">
                    {approval.message ||
                      "This Agent wants to perform an action. Review the details before continuing."}
                  </p>
                </div>
              </div>
            </div>

            {/* ACTION DETAILS */}
            {approval.actions?.length > 0 && (
              <div className="space-y-3 p-4 sm:p-5">

                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">
                  <LockKeyhole size={12} />
                  Requested Actions
                </div>

                {approval.actions.map((action, index) => (
                  <div
                    key={action.id || index}
                    className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#080B16]"
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-3 py-2.5 sm:px-4">
                      <span className="truncate text-xs font-semibold text-violet-300">
                        {action.name || "Unknown action"}
                      </span>

                      <span className="shrink-0 rounded-md bg-white/[0.05] px-2 py-1 text-[9px] text-slate-500">
                        ACTION {index + 1}
                      </span>
                    </div>

                    <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words p-3 text-[10px] leading-5 text-slate-400 sm:p-4 sm:text-[11px]">
                      {JSON.stringify(
                        action.arguments ?? action.args ?? {},
                        null,
                        2
                      )}
                    </pre>
                  </div>
                ))}
              </div>
            )}

            {/* APPROVAL ACTIONS */}
            <div className="flex flex-col-reverse gap-2 border-t border-white/[0.06] bg-white/[0.015] p-4 sm:flex-row sm:justify-end sm:p-5">

              {/* REJECT */}
              <button
                type="button"
                onClick={() => onApproval?.(false)}
                disabled={loading}
                className="
                  inline-flex min-h-10 items-center justify-center gap-2
                  rounded-xl border border-white/10 bg-white/[0.04]
                  px-4 py-2.5 text-xs font-medium text-slate-300
                  transition-all duration-200
                  hover:border-red-400/20 hover:bg-red-500/10
                  hover:text-red-400
                  disabled:cursor-not-allowed disabled:opacity-40
                  sm:min-w-28
                "
              >
                <X size={15} />
                Reject
              </button>

              {/* APPROVE */}
              <button
                type="button"
                onClick={() => onApproval?.(true)}
                disabled={loading}
                className="
                  inline-flex min-h-10 items-center justify-center gap-2
                  rounded-xl bg-gradient-to-r from-violet-600 to-blue-600
                  px-5 py-2.5 text-xs font-semibold text-white
                  shadow-lg shadow-violet-500/15
                  transition-all duration-200
                  hover:-translate-y-0.5 hover:shadow-violet-500/25
                  disabled:cursor-not-allowed disabled:opacity-50
                  disabled:hover:translate-y-0
                  sm:min-w-44
                "
              >
                {loading ? (
                  <>
                    <LoaderCircle size={15} className="animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Check size={15} />
                    Approve & Continue
                  </>
                )}
              </button>
            </div>
          </section>
        )}

        {/* AUTO SCROLL TARGET */}
        <div ref={bottomRef} className="h-px shrink-0" />

      </div>
    </div>
  );
};

export default ChatWindow;
