import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export interface WAStatus {
  status: "disconnected" | "qr_ready" | "connected" | "connecting";
  qr?: string;
  phoneNumber?: string;
  name?: string;
}

export function useWhatsAppStatus() {
  return useQuery<WAStatus>({
    queryKey: ["/api/whatsapp/status"],
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "connected") return 10000;
      if (status === "qr_ready" || status === "connecting") return 2000;
      return 5000;
    },
  });
}

export function useScanChats() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/whatsapp/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Scan failed");
      }
      return res.json() as Promise<{ summaries: any[]; scannedChats: number }>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/summaries"] });
      toast({
        title: "Scan Complete",
        description: `Generated ${data.summaries.length} summaries from ${data.scannedChats} chat(s).`,
      });
    },
    onError: (err: Error) => {
      toast({ variant: "destructive", title: "Scan Failed", description: err.message });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/whatsapp/logout", { method: "POST", credentials: "include" });
      if (!res.ok) throw new Error("Failed to logout");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/whatsapp/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/whatsapp/chats"] });
      toast({ title: "Disconnected", description: "WhatsApp account disconnected." });
    },
  });
}
