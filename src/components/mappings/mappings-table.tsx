import { useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { Pencil, Trash2, ArrowUpDown, Save, PowerOff, Power } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DisplayMapping } from "@/types/wiremock";

interface MappingsTableProps {
  mappings: DisplayMapping[];
  savingId: string | null;
  togglingId: string | null;
  onEdit: (mapping: DisplayMapping) => void;
  onDelete: (mapping: DisplayMapping) => void;
  onSave: (mapping: DisplayMapping) => void;
  onToggle: (mapping: DisplayMapping) => void;
}

/** Returns the primary URL identifier for a mapping. */
function getMappingUrl(mapping: DisplayMapping): string {
  const r = mapping.request;
  return r.url ?? r.urlPath ?? r.urlPattern ?? r.urlPathPattern ?? "(any)";
}

/** Returns a display label for a mapping (name or URL). */
function getMappingLabel(mapping: DisplayMapping): string {
  return mapping.name ?? getMappingUrl(mapping);
}

/**
 * Sortable, filterable table of WireMock stub mappings.
 */
export function MappingsTable({ mappings, savingId, togglingId, onEdit, onDelete, onSave, onToggle }: MappingsTableProps) {
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);

  const columns: ColumnDef<DisplayMapping>[] = [
    {
      accessorKey: "priority",
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Priority
          <ArrowUpDown className="ml-2 h-3 w-3" />
        </Button>
      ),
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {row.original.priority ?? "—"}
        </span>
      ),
    },
    {
      id: "label",
      header: "Name / URL",
      accessorFn: getMappingLabel,
      cell: ({ row }) => {
        const isDisabled = row.original.disabled === true;
        const inMemoryOnly = !isDisabled && row.original.persistent !== true;
        return (
          <div className={isDisabled ? "opacity-50" : ""}>
            <div className="flex items-center gap-2">
              <p className="font-medium">{getMappingLabel(row.original)}</p>
              {isDisabled && (
                <Badge variant="outline" className="text-muted-foreground border-muted-foreground/50 cursor-default">
                  disabled
                </Badge>
              )}
              {inMemoryOnly && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge variant="outline" className="text-amber-500 border-amber-500/50 cursor-default">
                        memory only
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent>
                      This mapping has not been saved to disk and will be lost on reset.
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            {row.original.name && (
              <p className="text-xs text-muted-foreground">
                {getMappingUrl(row.original)}
              </p>
            )}
          </div>
        );
      },
    },
    {
      id: "method",
      header: "Method",
      accessorFn: (row) => row.request.method ?? "ANY",
      cell: ({ getValue }) => (
        <Badge variant="outline">{getValue<string>()}</Badge>
      ),
    },
    {
      id: "response",
      header: "Response",
      cell: ({ row }) => {
        const res = row.original.response;
        if (res.proxyBaseUrl) {
          return (
            <span className="text-muted-foreground text-sm">
              Proxy → {res.proxyBaseUrl}
            </span>
          );
        }
        return (
          <Badge variant={res.status && res.status >= 400 ? "destructive" : "secondary"}>
            {res.status ?? 200}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const isDisabled = row.original.disabled === true;
        const isSaved = row.original.persistent === true;
        const isSaving = savingId === row.original.id;
        const isToggling = togglingId === row.original.id;
        return (
          <div className="flex gap-1 justify-end">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onToggle(row.original)}
                    disabled={isToggling}
                    aria-label={isDisabled ? "Enable mapping" : "Disable mapping"}
                  >
                    {isDisabled
                      ? <Power className="h-4 w-4 text-green-500" />
                      : <PowerOff className="h-4 w-4 text-muted-foreground" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{isDisabled ? "Enable" : "Disable"}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            {!isDisabled && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onSave(row.original)}
                  disabled={isSaved || isSaving}
                  aria-label={isSaved ? "Mapping saved to disk" : "Save mapping to disk"}
                >
                  <Save className={`h-4 w-4 ${isSaved ? "text-muted-foreground/40" : "text-amber-500"}`} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onEdit(row.original)}
                  aria-label="Edit mapping"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(row.original)}
              aria-label="Delete mapping"
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        );
      },
    },
  ];

  const table = useReactTable({
    data: mappings,
    columns,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="space-y-4">
      <Input
        placeholder="Search mappings..."
        value={globalFilter}
        onChange={(e) => setGlobalFilter(e.target.value)}
        className="max-w-sm"
      />
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id}>
                {hg.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="text-center text-muted-foreground py-8">
                  No mappings found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
