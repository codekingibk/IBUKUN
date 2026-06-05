import { useListSessions, useGetChatHistory, getGetChatHistoryQueryKey, useSendMessage, useCreateSession, useDeleteSession } from "@workspace/api-client-react";
import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquare, Plus, Trash, Send } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Chat() {
  const { data: sessions, refetch: refetchSessions } = useListSessions();
  const [activeSession, setActiveSession] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const createSession = useCreateSession();
  const deleteSession = useDeleteSession();
  const sendMessage = useSendMessage();

  const { data: history, refetch: refetchHistory } = useGetChatHistory(
    { session_id: activeSession || undefined },
    { query: { queryKey: getGetChatHistoryQueryKey({ session_id: activeSession || undefined }), enabled: !!activeSession, refetchInterval: 3000 } }
  );

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sessions && sessions.length > 0 && !activeSession) {
      setActiveSession(sessions[0].id);
    }
  }, [sessions, activeSession]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history]);

  const handleCreateSession = () => {
    createSession.mutate({ data: { name: "New Session" } }, {
      onSuccess: (res) => {
        setActiveSession(res.id);
        refetchSessions();
      }
    });
  };

  const handleSend = () => {
    if (!message.trim()) return;
    sendMessage.mutate({ data: { content: message, session_id: activeSession } }, {
      onSuccess: () => {
        setMessage("");
        refetchHistory();
      }
    });
  };

  return (
    <div className="flex h-full">
      <div className="w-64 border-r border-border bg-card p-4 space-y-4">
        <Button onClick={handleCreateSession} className="w-full flex gap-2 rounded-none border-primary text-primary hover:bg-primary hover:text-black bg-transparent">
          <Plus className="w-4 h-4" /> NEW SESSION
        </Button>
        <div className="space-y-2">
          {sessions?.map(s => (
            <div 
              key={s.id} 
              className={cn(
                "p-2 text-sm font-mono cursor-pointer flex justify-between group", 
                activeSession === s.id ? "bg-primary text-black" : "hover:bg-accent"
              )}
              onClick={() => setActiveSession(s.id)}
            >
              <span className="truncate">{s.name || "UNTITLED"}</span>
              <Trash 
                className="w-4 h-4 opacity-0 group-hover:opacity-100" 
                onClick={(e) => {
                  e.stopPropagation();
                  deleteSession.mutate({ id: s.id }, { onSuccess: () => refetchSessions() });
                }} 
              />
            </div>
          ))}
        </div>
      </div>
      
      <div className="flex-1 flex flex-col p-4 bg-background">
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          <div className="space-y-4">
            {history?.map(msg => (
              <div key={msg.id} className={cn("p-4 font-mono max-w-[80%]", msg.role === "user" ? "ml-auto bg-accent text-accent-foreground border-r-2 border-primary" : "mr-auto bg-card text-card-foreground border-l-2 border-primary")}>
                <div className="text-xs text-muted-foreground mb-1 uppercase">{msg.role}</div>
                <div>{msg.content}</div>
              </div>
            ))}
          </div>
        </ScrollArea>
        <div className="pt-4 flex gap-2">
          <Input 
            className="flex-1 rounded-none border-border bg-card font-mono focus-visible:ring-primary focus-visible:border-primary"
            placeholder="ENTER COMMAND OR MESSAGE..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
          />
          <Button onClick={handleSend} className="rounded-none bg-primary text-primary-foreground hover:bg-primary/80">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
