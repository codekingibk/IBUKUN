import { useListSessions, useGetChatHistory, getGetChatHistoryQueryKey, useCreateSession, useDeleteSession } from "@workspace/api-client-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquare, Plus, Trash, Send, Loader2, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface StreamMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
}

export default function Chat() {
  const { data: sessions, refetch: refetchSessions } = useListSessions();
  const [activeSession, setActiveSession] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamMessages, setStreamMessages] = useState<StreamMessage[]>([]);
  const createSession = useCreateSession();
  const deleteSession = useDeleteSession();
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const { data: history, refetch: refetchHistory } = useGetChatHistory(
    { session_id: activeSession || undefined },
    { query: { queryKey: getGetChatHistoryQueryKey({ session_id: activeSession || undefined }), enabled: !!activeSession && !isStreaming, refetchInterval: false } }
  );

  // Scroll to bottom whenever messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history, streamMessages]);

  // Auto-select first session
  useEffect(() => {
    if (sessions && sessions.length > 0 && !activeSession) {
      setActiveSession(sessions[0]!.id);
    }
  }, [sessions, activeSession]);

  // Reset stream messages when session changes
  useEffect(() => {
    setStreamMessages([]);
  }, [activeSession]);

  const displayMessages: StreamMessage[] = isStreaming || streamMessages.length > 0
    ? streamMessages
    : (history?.map(m => ({ id: m.id, role: m.role as "user" | "assistant", content: m.content, streaming: false })) ?? []);

  const handleCreateSession = () => {
    createSession.mutate({ data: { name: `Session ${new Date().toLocaleTimeString()}` } }, {
      onSuccess: (res) => {
        setActiveSession(res.id);
        setStreamMessages([]);
        refetchSessions();
      }
    });
  };

  const handleSend = useCallback(async () => {
    if (!message.trim() || isStreaming) return;
    const content = message.trim();
    setMessage("");
    setIsStreaming(true);

    // Optimistically add user message to stream
    const userMsgId = `user-${Date.now()}`;
    const assistantMsgId = `assistant-${Date.now()}`;

    // Start from current history + new user message
    const baseMessages: StreamMessage[] = [
      ...(history?.map(m => ({ id: m.id, role: m.role as "user" | "assistant", content: m.content })) ?? []),
      { id: userMsgId, role: "user", content },
      { id: assistantMsgId, role: "assistant", content: "", streaming: true },
    ];
    setStreamMessages(baseMessages);

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const params = new URLSearchParams({ content });
    if (activeSession) params.set("session_id", activeSession);

    let accumulated = "";

    try {
      const response = await fetch(`${BASE}/api/chat/stream?${params}`, { signal: ctrl.signal });
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";

        for (const part of parts) {
          if (!part.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(part.slice(6)) as {
              type: string;
              text?: string;
              session_id?: string;
              content?: string;
              tokens_used?: number;
              model_used?: string;
            };

            if (data.type === "session" && data.session_id && !activeSession) {
              setActiveSession(data.session_id);
              refetchSessions();
            }

            if (data.type === "token" && data.text) {
              accumulated += data.text;
              const acc = accumulated;
              setStreamMessages(prev => prev.map(m =>
                m.id === assistantMsgId ? { ...m, content: acc, streaming: true } : m
              ));
            }

            if (data.type === "done") {
              setStreamMessages(prev => prev.map(m =>
                m.id === assistantMsgId ? { ...m, content: data.content ?? accumulated, streaming: false } : m
              ));
              setIsStreaming(false);
              refetchHistory();
            }

            if (data.type === "error") {
              setStreamMessages(prev => prev.map(m =>
                m.id === assistantMsgId ? { ...m, content: `Error: ${data.text ?? "Unknown error"}`, streaming: false } : m
              ));
              setIsStreaming(false);
            }
          } catch { /* skip malformed events */ }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setStreamMessages(prev => prev.map(m =>
          m.id === assistantMsgId ? { ...m, content: "Connection error. Please try again.", streaming: false } : m
        ));
      }
      setIsStreaming(false);
    }
  }, [message, isStreaming, activeSession, history, refetchHistory, refetchSessions]);

  return (
    <div className="flex h-full">
      {/* Session sidebar */}
      <div className="w-64 border-r border-border bg-card p-4 space-y-4 flex flex-col">
        <Button
          onClick={handleCreateSession}
          className="w-full flex gap-2 rounded-none border-primary text-primary hover:bg-primary hover:text-black bg-transparent"
          disabled={createSession.isPending}
        >
          <Plus className="w-4 h-4" /> NEW SESSION
        </Button>
        <div className="space-y-1 flex-1 overflow-y-auto">
          {sessions?.map(s => (
            <div
              key={s.id}
              className={cn(
                "p-2 text-sm font-mono cursor-pointer flex justify-between items-center group rounded-none",
                activeSession === s.id ? "bg-primary text-black" : "hover:bg-accent"
              )}
              onClick={() => { setActiveSession(s.id); setStreamMessages([]); }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <MessageSquare className="w-3 h-3 flex-shrink-0" />
                <span className="truncate text-xs">{s.name || "UNTITLED"}</span>
              </div>
              <Trash
                className="w-3 h-3 opacity-0 group-hover:opacity-60 flex-shrink-0"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteSession.mutate({ id: s.id }, {
                    onSuccess: () => {
                      if (activeSession === s.id) { setActiveSession(null); setStreamMessages([]); }
                      refetchSessions();
                    }
                  });
                }}
              />
            </div>
          ))}
          {(!sessions || sessions.length === 0) && (
            <div className="text-xs font-mono text-muted-foreground text-center pt-4">NO SESSIONS YET</div>
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col bg-background">
        {/* Status bar */}
        {isStreaming && (
          <div className="border-b border-border px-4 py-1 flex items-center gap-2 text-xs font-mono text-primary bg-primary/5">
            <Zap className="w-3 h-3 animate-pulse" />
            STREAMING RESPONSE...
          </div>
        )}

        <ScrollArea className="flex-1 p-6" ref={scrollRef}>
          <div className="space-y-4 max-w-3xl mx-auto">
            {displayMessages.length === 0 && !isStreaming && (
              <div className="text-center pt-16 space-y-3">
                <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto" />
                <div className="font-mono text-muted-foreground text-sm">
                  {activeSession ? "START A CONVERSATION" : "SELECT OR CREATE A SESSION"}
                </div>
                <div className="font-mono text-xs text-muted-foreground/50">
                  Try /help for slash commands
                </div>
              </div>
            )}

            {displayMessages.map(msg => (
              <div
                key={msg.id}
                className={cn(
                  "p-4 font-mono max-w-[85%] text-sm",
                  msg.role === "user"
                    ? "ml-auto bg-accent text-accent-foreground border-r-2 border-primary"
                    : "mr-auto bg-card text-card-foreground border-l-2 border-primary/60"
                )}
              >
                <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-widest">
                  {msg.role === "user" ? "YOU" : "IBUKUN"}
                </div>
                <div className="whitespace-pre-wrap leading-relaxed">
                  {msg.content}
                  {msg.streaming && (
                    <span className="inline-block w-2 h-4 bg-primary ml-0.5 animate-pulse align-text-bottom" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        {/* Input */}
        <div className="border-t border-border p-4">
          <div className="flex gap-2 max-w-3xl mx-auto">
            <Input
              className="flex-1 rounded-none border-border bg-card font-mono focus-visible:ring-primary focus-visible:border-primary"
              placeholder={isStreaming ? "RECEIVING RESPONSE..." : "ENTER COMMAND OR MESSAGE... (ENTER TO SEND)"}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
              disabled={isStreaming}
            />
            <Button
              onClick={isStreaming ? () => { abortRef.current?.abort(); setIsStreaming(false); } : handleSend}
              className={cn("rounded-none font-mono", isStreaming ? "bg-destructive hover:bg-destructive/80 text-white" : "bg-primary text-primary-foreground hover:bg-primary/80")}
              disabled={!isStreaming && !message.trim()}
            >
              {isStreaming
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Send className="w-4 h-4" />
              }
            </Button>
          </div>
          <div className="text-[10px] font-mono text-muted-foreground/50 mt-2 max-w-3xl mx-auto">
            /help · /status · /model provider:model · /memory search query
          </div>
        </div>
      </div>
    </div>
  );
}
