import { useMessages } from "@/hooks/use-messages";
import { format } from "date-fns";
import { MessageCircle, CheckCircle2, Clock } from "lucide-react";
import { motion } from "framer-motion";

export default function Messages() {
  const { data: messages, isLoading } = useMessages();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
          Inbox
        </h1>
        <p className="text-muted-foreground mt-1 text-lg">
          Raw messages intercepted by your agent.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-5 border border-border/50 premium-shadow animate-pulse flex gap-4">
              <div className="w-10 h-10 bg-secondary rounded-full flex-shrink-0"></div>
              <div className="flex-1 space-y-3 py-1">
                <div className="h-4 bg-secondary rounded w-1/4"></div>
                <div className="h-4 bg-secondary rounded w-3/4"></div>
              </div>
            </div>
          ))}
        </div>
      ) : messages?.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-dashed border-border rounded-3xl p-12 text-center flex flex-col items-center justify-center"
        >
          <div className="w-16 h-16 bg-secondary rounded-2xl flex items-center justify-center text-muted-foreground mb-4">
            <MessageCircle className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold mb-2">Inbox is Empty</h3>
          <p className="text-muted-foreground max-w-md mx-auto">
            Waiting for incoming WhatsApp messages. Once your webhook receives messages, they will appear here.
          </p>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-white rounded-3xl border border-border/50 premium-shadow overflow-hidden"
        >
          <div className="divide-y divide-border/50">
            {messages?.map((msg, idx) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(idx * 0.05, 0.5) }}
                className="p-5 sm:p-6 hover:bg-secondary/30 transition-colors flex gap-4 sm:gap-6 group"
              >
                <div className="w-12 h-12 bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-200 rounded-full flex items-center justify-center text-slate-500 flex-shrink-0 group-hover:scale-105 transition-transform">
                  <MessageCircle className="w-6 h-6" />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 mb-2">
                    <div className="font-semibold text-foreground truncate">
                      {msg.phoneNumber}
                    </div>
                    <div className="flex items-center gap-3 text-xs font-medium">
                      {msg.processed ? (
                        <span className="flex items-center gap-1 text-primary bg-primary/10 px-2 py-1 rounded-md">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Summarized
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-amber-600 bg-amber-50 px-2 py-1 rounded-md">
                          <Clock className="w-3.5 h-3.5" />
                          Pending
                        </span>
                      )}
                      <span className="text-muted-foreground whitespace-nowrap">
                        {msg.timestamp ? format(msg.timestamp, "MMM d, h:mm a") : ''}
                      </span>
                    </div>
                  </div>
                  
                  <p className="text-slate-600 text-sm sm:text-base leading-relaxed break-words">
                    {msg.content}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
