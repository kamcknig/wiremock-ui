import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getRequests, clearRequests } from "@/api/requests";

const REFRESH_OPTIONS: { label: string; ms: number }[] = [
  { label: "5s", ms: 5000 },
  { label: "10s", ms: 10000 },
  { label: "30s", ms: 30000 },
  { label: "Off", ms: 0 },
];

/**
 * Page for viewing the WireMock request journal.
 */
export default function RequestsPage() {
  const queryClient = useQueryClient();
  const [refreshLabel, setRefreshLabel] = useState("5s");
  const refetchInterval = REFRESH_OPTIONS.find((o) => o.label === refreshLabel)?.ms ?? 5000;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["requests"],
    queryFn: getRequests,
    refetchInterval: refetchInterval || false,
  });

  const clearMutation = useMutation({
    mutationFn: clearRequests,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["requests"] });
      toast.success("Request journal cleared");
    },
    onError: () => toast.error("Failed to clear request journal"),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Request Journal</h2>
          {data && (
            <p className="text-sm text-muted-foreground">
              {data.meta.total} request{data.meta.total !== 1 ? "s" : ""}
            </p>
          )}
        </div>
        <div className="flex gap-2 items-center">
          <Select value={refreshLabel} onValueChange={setRefreshLabel}>
            <SelectTrigger className="w-24 h-8 text-sm">
              <RefreshCw className="h-3 w-3 mr-1" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REFRESH_OPTIONS.map(({ label }) => (
                <SelectItem key={label} value={label}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => clearMutation.mutate()}
            disabled={clearMutation.isPending}
          >
            <Trash2 className="h-4 w-4 mr-1" />
            Clear Journal
          </Button>
        </div>
      </div>

      {isLoading && <p className="text-muted-foreground">Loading requests...</p>}
      {isError && (
        <p className="text-destructive">
          Failed to load requests. Is WireMock running?
        </p>
      )}
      {data?.requestJournalDisabled && (
        <p className="text-amber-600">
          Request journal is disabled on this WireMock instance.
        </p>
      )}
      {data && !data.requestJournalDisabled && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Matched</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>URL</TableHead>
                <TableHead>Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.requests.length ? (
                data.requests.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>
                      <Badge variant={entry.wasMatched ? "secondary" : "destructive"}>
                        {entry.wasMatched ? "Matched" : "Unmatched"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{entry.request.method}</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-sm max-w-md truncate">
                      {entry.request.url}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {entry.request.loggedDateString}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                    No requests logged yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
