import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useRef, useCallback } from "react";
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
import type { StubMapping, DisplayMapping } from "@/types/wiremock";

const DISABLED_MAPPINGS_KEY = "wiremock-ui:disabled-mappings";

/** Loads disabled mappings from localStorage. */
function loadDisabledMappings(): StubMapping[] {
  try {
    const raw = localStorage.getItem(DISABLED_MAPPINGS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** Saves disabled mappings to localStorage. */
function saveDisabledMappings(mappings: StubMapping[]) {
  localStorage.setItem(DISABLED_MAPPINGS_KEY, JSON.stringify(mappings));
}

/**
 * Page for listing and managing WireMock stub mappings.
 */
export default function MappingsPage() {
  const queryClient = useQueryClient();
  const [editTarget, setEditTarget] = useState<StubMapping | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DisplayMapping | null>(null);
  const [disabledMappings, setDisabledMappings] = useState<StubMapping[]>(loadDisabledMappings);
  // Keeps the label stable during the dialog close animation so it doesn't
  // flash to the fallback text while deleteTarget is being cleared.
  const deleteTargetLabelRef = useRef<string>("");

  /** Persists disabled mappings to both state and localStorage. */
  const updateDisabledMappings = useCallback((mappings: StubMapping[]) => {
    setDisabledMappings(mappings);
    saveDisabledMappings(mappings);
  }, []);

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

  const disableMutation = useMutation({
    mutationFn: async (mapping: DisplayMapping) => {
      await deleteMapping(mapping.id);
      return mapping;
    },
    onSuccess: (mapping) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { disabled, ...stub } = mapping;
      updateDisabledMappings([...disabledMappings, stub]);
      queryClient.invalidateQueries({ queryKey: ["mappings"] });
      toast.success("Mapping disabled");
    },
    onError: () => toast.error("Failed to disable mapping"),
  });

  const enableMutation = useMutation({
    mutationFn: async (mapping: DisplayMapping) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { disabled, ...stub } = mapping;
      await createMapping(stub as Omit<StubMapping, "id" | "uuid">);
      return mapping;
    },
    onSuccess: (mapping) => {
      updateDisabledMappings(disabledMappings.filter((m) => m.id !== mapping.id));
      queryClient.invalidateQueries({ queryKey: ["mappings"] });
      toast.success("Mapping enabled");
    },
    onError: () => toast.error("Failed to enable mapping"),
  });

  const handleToggle = (mapping: DisplayMapping) => {
    if (mapping.disabled) {
      enableMutation.mutate(mapping);
    } else {
      disableMutation.mutate(mapping);
    }
  };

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
          mappings={[
            ...data.mappings.map((m): DisplayMapping => ({ ...m, disabled: false })),
            ...disabledMappings.map((m): DisplayMapping => ({ ...m, disabled: true })),
          ]}
          savingId={saveSingleMutation.isPending ? saveSingleMutation.variables?.id ?? null : null}
          togglingId={
            disableMutation.isPending ? disableMutation.variables?.id ?? null
            : enableMutation.isPending ? enableMutation.variables?.id ?? null
            : null
          }
          onEdit={(m) => {
            setEditTarget(m);
            setEditorOpen(true);
          }}
          onDelete={(m) => {
            deleteTargetLabelRef.current = m.name ?? m.request?.urlPath ?? "mapping";
            setDeleteTarget(m);
          }}
          onSave={(m) => {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { disabled, ...stub } = m;
            saveSingleMutation.mutate({ id: stub.id, mapping: stub });
          }}
          onToggle={handleToggle}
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
          if (deleteTarget) {
            if (deleteTarget.disabled) {
              updateDisabledMappings(disabledMappings.filter((m) => m.id !== deleteTarget.id));
              toast.success("Mapping deleted");
            } else {
              deleteMutation.mutate(deleteTarget.id);
            }
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
