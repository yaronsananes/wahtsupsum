import { useChats, useRefreshChats, useToggleChat } from "@/hooks/use-chats";
import { useWhatsAppStatus } from "@/hooks/use-whatsapp";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Users, MessageSquare, RefreshCw, CheckSquare, Square, Loader2, WifiOff, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { type MarkedChat } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

function ChatRow({ chat }: { chat: MarkedChat }) {
  const toggle = useToggleChat();

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex items-center gap-4 p-5 hover:bg-secondary/30 transition-colors group"
      data-testid={`row-chat-${chat.id}`}
    >
      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
        chat.isGroup ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"
      }`}>
        {chat.isGroup ? <Users className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-foreground truncate">{chat.chatName}</span>
          {chat.isGroup && (
            <Badge variant="secondary" className="text-xs">Group</Badge>
          )}
          {chat.isMarked && (
            <Badge className="text-xs bg-primary/10 text-primary border-primary/20">Scanning</Badge>
          )}
        </div>
        <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
          {chat.participantCount && (
            <span>{chat.participantCount} members</span>
          )}
          {chat.lastScanned && (
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Scanned {formatDistanceToNow(new Date(chat.lastScanned), { addSuffix: true })}
            </span>
          )}
        </div>
      </div>

      <Button
        variant={chat.isMarked ? "default" : "outline"}
        size="sm"
        disabled={toggle.isPending}
        onClick={() => toggle.mutate({ chatId: chat.chatId, isMarked: !chat.isMarked })}
        data-testid={`button-toggle-chat-${chat.id}`}
        className="flex-shrink-0"
      >
        {toggle.isPending ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : chat.isMarked ? (
          <>
            <CheckSquare className="w-4 h-4 mr-1.5" />
            Marked
          </>
        ) : (
          <>
            <Square className="w-4 h-4 mr-1.5" />
            Mark
          </>
        )}
      </Button>
    </motion.div>
  );
}

export default function Chats() {
  const { data: status } = useWhatsAppStatus();
  const { data: chats, isLoading } = useChats();
  const refreshChats = useRefreshChats();
  const [, setLocation] = useLocation();

  const isConnected = status?.status === "connected";
  const markedCount = chats?.filter(c => c.isMarked).length ?? 0;

  if (!isConnected) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Select Chats</h1>
          <p className="text-muted-foreground mt-1 text-lg">Choose which groups to scan for summaries.</p>
        </div>
        <div className="bg-card rounded-3xl border border-card-border p-12 text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-secondary rounded-2xl flex items-center justify-center">
            <WifiOff className="w-8 h-8 text-muted-foreground" />
          </div>
          <div>
            <h3 className="text-xl font-bold">Not Connected</h3>
            <p className="text-muted-foreground mt-1">Connect your WhatsApp first to see your chats.</p>
          </div>
          <Button onClick={() => setLocation("/connect")} data-testid="button-go-connect">
            Connect WhatsApp
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Select Chats</h1>
          <p className="text-muted-foreground mt-1 text-lg">
            {markedCount > 0
              ? `${markedCount} chat${markedCount !== 1 ? "s" : ""} marked for scanning`
              : "Mark chats you want the agent to scan"}
          </p>
        </div>

        <Button
          variant="outline"
          onClick={() => refreshChats.mutate()}
          disabled={refreshChats.isPending}
          data-testid="button-refresh-chats"
        >
          {refreshChats.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <RefreshCw className="w-4 h-4 mr-2" />
          )}
          Sync from WhatsApp
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="bg-card rounded-2xl p-5 border border-card-border animate-pulse flex gap-4">
              <div className="w-10 h-10 bg-secondary rounded-full flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-secondary rounded w-1/3" />
                <div className="h-3 bg-secondary rounded w-1/4" />
              </div>
            </div>
          ))}
        </div>
      ) : !chats || chats.length === 0 ? (
        <div className="bg-card rounded-3xl border border-dashed border-border p-12 text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-secondary rounded-2xl flex items-center justify-center">
            <Users className="w-8 h-8 text-muted-foreground" />
          </div>
          <div>
            <h3 className="text-xl font-bold">No Chats Loaded</h3>
            <p className="text-muted-foreground mt-1 max-w-sm mx-auto">
              Click "Sync from WhatsApp" to load your chats and groups. WhatsApp may take a moment to sync.
            </p>
          </div>
          <Button onClick={() => refreshChats.mutate()} disabled={refreshChats.isPending} data-testid="button-refresh-empty">
            {refreshChats.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            Sync Chats
          </Button>
        </div>
      ) : (
        <div className="bg-card rounded-3xl border border-card-border overflow-hidden">
          <div className="px-5 py-4 border-b border-border/50 flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">{chats.length} chats available</span>
            <span className="text-sm font-medium text-primary">{markedCount} selected</span>
          </div>
          <div className="divide-y divide-border/50">
            {chats.map((chat) => (
              <ChatRow key={chat.chatId} chat={chat} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
