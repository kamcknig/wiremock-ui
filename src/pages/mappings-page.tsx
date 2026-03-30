import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Save, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MappingsTable } from "@/components/mappings/mappings-table";
import { getMappings, deleteMapping, saveMappings, resetMappings } from "@/api/mappings";
import type { StubMapping } from "@/types/wiremock";

/**
 * Page for listing and managing WireMock stub mappings.
 */
export default function MappingsPage() {
  const queryClient = useQueryClient();
  const [_editTarget, setEditTarget] = useState<StubMapping | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["mappings"],
    queryFn: getMappings,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteMapping(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mappings"] });
      toast.success("Mapping deleted");
    },
    onError: () => toast.error("Failed to delete mapping"),
  });

  const saveMutation = useMutation({
    mutationFn: saveMappings,
    onSuccess: () => toast.success("Mappings saved to disk"),
    onError: () => toast.error("Failed to save mappings"),
  });

  const resetMutation = useMutation({
    mutationFn: resetMappings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mappings"] });
      toast.success("Mappings reset");
    },
    onError: () => toast.error("Failed to reset mappings"),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Stub Mappings</h2>
          {data && (
            <p className="text-sm text-muted-foreground">
              {data.meta.total} mapping{data.meta.total !== 1 ? "s" : ""}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => resetMutation.mutate()}
            disabled={resetMutation.isPending}
          >
            <RotateCcw className="h-4 w-4 mr-1" />
            Reset
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
          >
            <Save className="h-4 w-4 mr-1" />
            Save to Disk
          </Button>
          <Button size="sm" onClick={() => setEditTarget({} as StubMapping)}>
            <Plus className="h-4 w-4 mr-1" />
            New Mapping
          </Button>
        </div>
      </div>

      {isLoading && <p className="text-muted-foreground">Loading mappings...</p>}
      {isError && (
        <p className="text-destructive">
          Failed to load mappings. Is WireMock running?
        </p>
      )}
      {data && (
        <MappingsTable
          mappings={data.mappings}
          onEdit={setEditTarget}
          onDelete={(m) => deleteMutation.mutate(m.id)}
        />
      )}
    </div>
  );
}
