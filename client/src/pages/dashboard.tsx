import { useSummaries } from "@/hooks/use-summaries";
import { useScanChats } from "@/hooks/use-whatsapp";
import { useWhatsAppStatus } from "@/hooks/use-whatsapp";
import { useLocation } from "wouter";
import { format, formatDistanceToNow } from "date-fns";
import { Sparkles, FileText, Loader2, Users, MessageSquare, WifiOff, Clock, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { type Summary } from "@shared/schema";
import { useState } from "react";

function SummaryCard({ summary, index }: { summary: Summary; index: number }) {
  const [expanded, setExpanded] = useState(index === 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07 }}
      className="bg-card rounded-3xl border border-card-border overflow-hidden"
      data-testid={`card-summary-${summary.id}`}
    >
      <button
        className="w-full text-left p-6 flex items-center justify-between gap-4 hover:bg-secondary/20 transition-colors"
        onClick={() => setExpanded(!expanded)}
        data-testid={`button-expand-summary-${summary.id}`}
      >
        <div className="flex items-center gap-3 flex-wrap min-w-0">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
            summary.chatId ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"
          }`}>
            {summary.chatId ? <Users className="w-4 h-4" /> : <MessageSquare className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-foreground truncate">
              {summary.chatName || "General Summary"}
            </p>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatDistanceToNow(new Date(summary.createdAt!), { addSuffix: true })}
              </span>
              <span className="text-xs text-muted-foreground">
                {format(new Date(summary.createdAt!), "MMM d, h:mm a")}
              </span>
            </div>
          </div>
        </div>
        <div className="flex-shrink-0 text-muted-foreground">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-6 border-t border-border/40 pt-4">
              <div className="prose prose-sm max-w-none text-foreground leading-relaxed whitespace-pre-wrap text-sm">
                {summary.content}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function Dashboard() {
  const { data: summaries, isLoading } = useSummaries();
  const { data: status } = useWhatsAppStatus();
  const scanMutation = useScanChats();
  const [, setLocation] = useLocation();

  const isConnected = status?.status === "connected";

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            Daily Insights
          </h1>
          <p className="text-muted-foreground mt-1 text-lg">
            AI summaries of your WhatsApp group discussions.
          </p>
        </div>

        {isConnected ? (
          <Button
            onClick={() => scanMutation.mutate()}
            disabled={scanMutation.isPending}
            className="flex items-center gap-2"
            data-testid="button-scan"
          >
            {scanMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {scanMutation.isPending ? "Scanning..." : "Scan Now (Last 24h)"}
          </Button>
        ) : (
          <Button variant="outline" onClick={() => setLocation("/connect")} data-testid="button-connect-prompt">
            <WifiOff className="w-4 h-4 mr-2" />
            Connect WhatsApp
          </Button>
        )}
      </div>

      {!isConnected && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 flex gap-3 items-start text-sm"
        >
          <WifiOff className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-amber-800 dark:text-amber-200">
            <strong>WhatsApp not connected.</strong>{" "}
            <button className="underline" onClick={() => setLocation("/connect")}>Connect your account</button> to scan groups and generate live summaries.
          </div>
        </motion.div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-card rounded-3xl p-6 border border-card-border animate-pulse">
              <div className="flex gap-3 mb-4">
                <div className="w-9 h-9 bg-secondary rounded-xl flex-shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-secondary rounded w-1/3" />
                  <div className="h-3 bg-secondary rounded w-1/4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : summaries?.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-dashed border-border rounded-3xl p-12 text-center flex flex-col items-center justify-center gap-4"
        >
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <FileText className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold">No Summaries Yet</h3>
          <p className="text-muted-foreground max-w-md mx-auto">
            {isConnected
              ? "Mark some chats in the Chats page, then click \"Scan Now\" to generate your first summary."
              : "Connect your WhatsApp, mark the groups you want, then scan to get summaries."}
          </p>
          {isConnected ? (
            <Button variant="outline" onClick={() => setLocation("/chats")} data-testid="button-go-chats">
              Select Chats to Scan
            </Button>
          ) : (
            <Button onClick={() => setLocation("/connect")} data-testid="button-go-connect">
              Connect WhatsApp
            </Button>
          )}
        </motion.div>
      ) : (
        <div className="space-y-4">
          {summaries?.map((summary, idx) => (
            <SummaryCard key={summary.id} summary={summary} index={idx} />
          ))}
        </div>
      )}
    </div>
  );
}
