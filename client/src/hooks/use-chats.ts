import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type MarkedChat } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export function useChats() {
  return useQuery<MarkedChat[]>({
    queryKey: ["/api/whatsapp/chats"],
  });
}

export function useRefreshChats() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/whatsapp/refresh-chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to refresh chats");
      }
      return res.json() as Promise<{ count: number }>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/whatsapp/chats"] });
      toast({ title: "Chats Refreshed", description: `Found ${data.count} chats from WhatsApp.` });
    },
    onError: (err: Error) => {
      toast({ variant: "destructive", title: "Refresh Failed", description: err.message });
    },
  });
}

export function useToggleChat() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ chatId, isMarked }: { chatId: string; isMarked: boolean }) => {
      const encodedId = encodeURIComponent(chatId);
      const res = await fetch(`/api/whatsapp/chats/${encodedId}/mark`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isMarked }),
      });
      if (!res.ok) throw new Error("Failed to update chat");
      return res.json() as Promise<MarkedChat>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/whatsapp/chats"] });
    },
    onError: (err: Error) => {
      toast({ variant: "destructive", title: "Error", description: err.message });
    },
  });
}
