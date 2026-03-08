import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { type Summary } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export function useSummaries() {
  return useQuery({
    queryKey: [api.summaries.list.path],
    queryFn: async () => {
      const res = await fetch(api.summaries.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch summaries");
      
      const data = await res.json();
      const parsed = api.summaries.list.responses[200].parse(data);
      
      // Coerce date strings to Date objects
      return parsed.map((summary: any) => ({
        ...summary,
        createdAt: summary.createdAt ? new Date(summary.createdAt) : null
      })) as Summary[];
    },
  });
}

export function useGenerateSummary() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.summaries.generate.path, {
        method: api.summaries.generate.method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        throw new Error(errorData?.message || "Failed to generate summary");
      }
      
      const data = await res.json();
      return api.summaries.generate.responses[200].parse(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.summaries.list.path] });
      toast({
        title: "Summary Generated",
        description: "Your daily summary is ready.",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Generation Failed",
        description: error.message,
      });
    }
  });
}
