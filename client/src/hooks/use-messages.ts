import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { type Message } from "@shared/schema";

export function useMessages() {
  return useQuery({
    queryKey: [api.messages.list.path],
    queryFn: async () => {
      const res = await fetch(api.messages.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch messages");
      
      const data = await res.json();
      const parsed = api.messages.list.responses[200].parse(data);
      
      // Coerce date strings to Date objects
      return parsed.map((msg: any) => ({
        ...msg,
        timestamp: msg.timestamp ? new Date(msg.timestamp) : null
      })) as Message[];
    },
  });
}
