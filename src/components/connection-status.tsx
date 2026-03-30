import { useQuery } from "@tanstack/react-query";
import { Activity } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiClient } from "@/api/client";

/**
 * Displays WireMock server connection status with a colored indicator.
 */
export function ConnectionStatus() {
  const { status } = useQuery({
    queryKey: ["health"],
    queryFn: () => apiClient("/mappings?limit=0"),
    refetchInterval: 10000,
    retry: false,
  });

  const isConnected = status === "success";

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <Activity className="h-4 w-4" />
      <span
        className={cn(
          "h-2 w-2 rounded-full",
          isConnected ? "bg-green-500" : "bg-red-500"
        )}
      />
      {isConnected ? "Connected" : "Disconnected"}
    </div>
  );
}
