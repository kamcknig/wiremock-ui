import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useRef } from "react";
import { Plus, Save, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MappingsTable } from "@/components/mappings/mappings-table";
import { MappingEditor } from "@/components/mappings/mapping-editor";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
import {
  getMappings,
  createMapping,
  updateMapping,
  deleteMapping,
  saveMappings,
  saveSingleMapping,
  resetMappings,
} from "@/api/mappings";
import type { StubMapping } from "@/types/wiremock";

/**
 * Page for listing and managing WireMock stub mappings.
 */
export default function MappingsPage() {
  const queryClient = useQueryClient();
  const [editTarget, setEditTarget] = useState<StubMapping | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<StubMapping | null>(null);
  // Keeps the label stable during the dialog close animation so it doesn't
  // flash to the fallback text while deleteTarget is being cleared.
  const deleteTargetLabelRef = useRef<string>("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["mappings"],
    queryFn: getMappings,
  });

  const createMutation = useMutation({
    mutationFn: (m: Omit<StubMapping, "id" | "uuid">) => createMapping(m),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mappings"] });
      toast.success("Mapping created");
      setEditorOpen(false);
    },
    onError: () => toast.error("Failed to create mapping"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, mapping }: { id: string; mapping: Partial<StubMapping> }) =>
      updateMapping(id, mapping),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mappings"] });
      toast.success("Mapping updated");
      setEditorOpen(false);
    },
    onError: () => toast.error("Failed to update mapping"),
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mappings"] });
      toast.success("Mappings saved to disk");
    },
    onError: () => toast.error("Failed to save mappings"),
  });

  const saveSingleMutation = useMutation({
    mutationFn: ({ id, mapping }: { id: string; mapping: StubMapping }) =>
      saveSingleMapping(id, mapping),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mappings"] });
      toast.success("Mapping saved to disk");
    },
    onError: () => toast.error("Failed to save mapping"),
  });

  const resetMutation = useMutation({
    mutationFn: resetMappings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mappings"] });
      toast.success("Mappings reset");
    },
    onError: () => toast.error("Failed to reset mappings"),
  });

  const handleSave = (mapping: Partial<StubMapping>) => {
    if (editTarget?.id) {
      updateMutation.mutate({ id: editTarget.id, mapping });
    } else {
      createMutation.mutate(mapping as Omit<StubMapping, "id" | "uuid">);
    }
  };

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
          <Button
            size="sm"
            onClick={() => {
              setEditTarget(null);
              setEditorOpen(true);
            }}
          >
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
          savingId={saveSingleMutation.isPending ? saveSingleMutation.variables?.id ?? null : null}
          onEdit={(m) => {
            setEditTarget(m);
            setEditorOpen(true);
          }}
          onDelete={(m) => {
            deleteTargetLabelRef.current = m.name ?? m.request?.urlPath ?? "mapping";
            setDeleteTarget(m);
          }}
          onSave={(m) => saveSingleMutation.mutate({ id: m.id, mapping: m })}
        />
      )}

      <MappingEditor
        mapping={editTarget}
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        onSave={handleSave}
        isSaving={createMutation.isPending || updateMutation.isPending}
      />

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        title={`Delete "${deleteTargetLabelRef.current}"?`}
        description="This will permanently remove the stub from WireMock."
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
