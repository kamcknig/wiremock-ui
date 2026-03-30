import { useEffect, useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FilePlus, RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ComboInput } from "@/components/ui/combo-input";
import { listFiles, putFile } from "@/api/files";
import type { StubMapping } from "@/types/wiremock";

const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS", "ANY"];
const URL_TYPES = ["urlPath", "url", "urlPattern", "urlPathPattern"] as const;
const RESPONSE_TYPES = ["inline", "file", "proxy"] as const;

const RESPONSE_TYPE_DESCRIPTIONS: Record<typeof RESPONSE_TYPES[number], string> = {
  inline: "Return a response body typed directly in the editor",
  file: "Return the contents of a file from the __files/ directory",
  proxy: "Forward the request to another server and return its response",
};
const COMMON_STATUS_CODES = [
  "200 OK",
  "201 Created",
  "202 Accepted",
  "204 No Content",
  "301 Moved Permanently",
  "302 Found",
  "304 Not Modified",
  "400 Bad Request",
  "401 Unauthorized",
  "403 Forbidden",
  "404 Not Found",
  "405 Method Not Allowed",
  "409 Conflict",
  "410 Gone",
  "422 Unprocessable Entity",
  "429 Too Many Requests",
  "500 Internal Server Error",
  "502 Bad Gateway",
  "503 Service Unavailable",
  "504 Gateway Timeout",
];

const COMMON_CONTENT_TYPES = [
  "application/json",
  "application/xml",
  "application/x-www-form-urlencoded",
  "application/octet-stream",
  "text/plain",
  "text/html",
  "text/xml",
  "text/csv",
  "multipart/form-data",
];

const formSchema = z.object({
  name: z.string().optional(),
  priority: z.coerce.number().int().positive().optional(),
  method: z.string().default("ANY"),
  urlType: z.enum(URL_TYPES).default("urlPath"),
  urlValue: z.string().min(1, "URL is required"),
  responseType: z.enum(RESPONSE_TYPES).default("inline"),
  responseStatus: z.coerce.number().int().min(100).max(599).default(200),
  responseBody: z.string().optional(),
  responseBodyFileName: z.string().optional(),
  responseContentType: z.string().optional(),
  responseProxyBaseUrl: z.string().optional(),
});

/** Input type (what the form fields hold — defaults are optional). */
type FormInput = z.input<typeof formSchema>;
/** Output type (what handleSubmit receives after Zod coercion/defaults). */
type FormValues = z.output<typeof formSchema>;

interface MappingEditorProps {
  mapping: StubMapping | null;
  open: boolean;
  onClose: () => void;
  onSave: (mapping: Partial<StubMapping>) => void;
  isSaving: boolean;
}

/** Converts a StubMapping to form values. */
function mappingToForm(mapping: StubMapping | null): Partial<FormInput> {
  if (!mapping || !mapping.request) {
    return { method: "ANY", urlType: "urlPath", responseStatus: 200, priority: 1, responseType: "inline", responseContentType: "application/json" };
  }
  const urlType = (URL_TYPES.find((t) => mapping.request[t]) ?? "urlPath") as typeof URL_TYPES[number];
  const responseType: typeof RESPONSE_TYPES[number] = mapping.response?.proxyBaseUrl
    ? "proxy"
    : mapping.response?.bodyFileName
    ? "file"
    : "inline";
  return {
    name: mapping.name,
    priority: mapping.priority,
    method: mapping.request.method ?? "ANY",
    urlType,
    urlValue: mapping.request[urlType] ?? "",
    responseType,
    responseStatus: mapping.response?.status ?? 200,
    responseBody: mapping.response?.body ?? "",
    responseBodyFileName: mapping.response?.bodyFileName ?? "",
    responseContentType: mapping.response?.headers?.["Content-Type"] ?? "application/json",
    responseProxyBaseUrl: mapping.response?.proxyBaseUrl ?? "",
  };
}

/** Converts form values to a partial StubMapping. */
function formToMapping(values: FormValues, existing: StubMapping | null): Partial<StubMapping> {
  let response: StubMapping["response"];

  if (values.responseType === "proxy") {
    response = { proxyBaseUrl: values.responseProxyBaseUrl || undefined };
  } else {
    const bodyField = values.responseType === "file"
      ? { bodyFileName: values.responseBodyFileName || undefined }
      : { body: values.responseBody || undefined };
    response = {
      status: values.responseStatus,
      ...bodyField,
      headers: values.responseContentType
        ? { "Content-Type": values.responseContentType }
        : undefined,
    };
  }

  return {
    ...(existing?.id ? { id: existing.id, uuid: existing.uuid } : {}),
    persistent: false,
    name: values.name || undefined,
    priority: values.priority || undefined,
    request: {
      method: values.method === "ANY" ? undefined : values.method,
      [values.urlType]: values.urlValue,
    },
    response,
  };
}

/**
 * Dialog for creating or editing a stub mapping with form and raw JSON tabs.
 */
export function MappingEditor({ mapping, open, onClose, onSave, isSaving }: MappingEditorProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("form");
  const [jsonValue, setJsonValue] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } =
    useForm<FormInput, unknown, FormValues>({
      resolver: zodResolver(formSchema),
      defaultValues: { method: "ANY", urlType: "urlPath", responseStatus: 200, priority: 1, responseType: "inline", responseContentType: "application/json" },
    });

  const responseType = watch("responseType");

  const { data: files = [], refetch: refetchFiles, isFetching: isRefetchingFiles } = useQuery({
    queryKey: ["files"],
    queryFn: listFiles,
    enabled: open,
  });

  const uploadMutation = useMutation({
    mutationFn: ({ name, content }: { name: string; content: string }) =>
      putFile(name, content),
    onSuccess: (_, { name }) => {
      queryClient.invalidateQueries({ queryKey: ["files"] });
      setValue("responseBodyFileName", name);
      toast.success(`File "${name}" uploaded`);
    },
    onError: () => toast.error("Failed to upload file"),
  });

  useEffect(() => {
    if (open) {
      reset(mappingToForm(mapping) as FormInput);
      setJsonValue(mapping?.request ? JSON.stringify(mapping, null, 2) : "{}");
      setActiveTab("form");
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, [open, mapping, reset]);

  const onFormSubmit = (values: FormValues) => {
    onSave(formToMapping(values, mapping));
  };

  const onJsonSubmit = () => {
    try {
      const parsed = JSON.parse(jsonValue);
      onSave(parsed);
    } catch {
      alert("Invalid JSON");
    }
  };

  /** Opens the native file picker and uploads the selected file. */
  const handlePickFile = () => fileInputRef.current?.click();

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      uploadMutation.mutate({ name: file.name, content: reader.result as string });
    };
    reader.readAsText(file);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mapping?.id ? "Edit Mapping" : "New Mapping"}
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="form">Form</TabsTrigger>
            <TabsTrigger value="json">Raw JSON</TabsTrigger>
          </TabsList>

          <TabsContent value="form" className="space-y-4 pt-4">
            <form id="mapping-form" onSubmit={handleSubmit(onFormSubmit)}>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Name (optional)</Label>
                  <Input {...register("name")} placeholder="My stub name" />
                </div>
                <div className="space-y-1">
                  <Label>Priority (optional)</Label>
                  <Input {...register("priority")} type="number" placeholder="1" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mt-4">
                <div className="space-y-1">
                  <Label>Method</Label>
                  <Select
                    value={watch("method") ?? "ANY"}
                    onValueChange={(v) => v !== null && setValue("method", v)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {HTTP_METHODS.map((m) => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Match Type</Label>
                  <Select
                    value={watch("urlType") ?? "urlPath"}
                    onValueChange={(v) => v !== null && setValue("urlType", v as typeof URL_TYPES[number])}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {URL_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>URL Value</Label>
                  <Input {...register("urlValue")} placeholder="/api/path" />
                  {errors.urlValue && (
                    <p className="text-xs text-destructive">{errors.urlValue.message}</p>
                  )}
                </div>
              </div>

              <Separator className="my-4" />

              {/* Response section */}
              {responseType !== "proxy" && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label>Response Status</Label>
                    <Select
                      value={String(watch("responseStatus") ?? "200")}
                      onValueChange={(v) => v !== null && setValue("responseStatus", Number(v) as never)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {COMMON_STATUS_CODES.map((s) => (
                          <SelectItem key={s} value={s.split(" ")[0]}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Content-Type</Label>
                    <ComboInput
                      value={watch("responseContentType") ?? ""}
                      onChange={(v) => setValue("responseContentType", v)}
                      options={COMMON_CONTENT_TYPES}
                      placeholder="application/json"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1 mt-4">
                <Label>Response Body</Label>
                <div className="flex gap-1 rounded-md border border-input p-1 w-fit">
                  {RESPONSE_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setValue("responseType", t)}
                      className={`px-3 py-1 text-xs rounded font-medium transition-colors capitalize ${
                        responseType === t
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{RESPONSE_TYPE_DESCRIPTIONS[responseType]}</p>
              </div>

              {responseType === "inline" && (
                <div className="mt-2">
                  <Textarea
                    {...register("responseBody")}
                    rows={6}
                    placeholder='{"key": "value"}'
                    className="font-mono text-sm"
                  />
                </div>
              )}

              {responseType === "proxy" && (
                <div className="mt-2">
                  <Label>Proxy Base URL</Label>
                  <Input
                    {...register("responseProxyBaseUrl")}
                    placeholder="https://api.example.com"
                    className="mt-1"
                  />
                </div>
              )}

              {responseType === "file" && (
                <div className="mt-2 space-y-2">
                  <div className="flex gap-2">
                    <Select
                      value={watch("responseBodyFileName") ?? ""}
                      onValueChange={(v) => v !== null && setValue("responseBodyFileName", v)}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select a file…" />
                      </SelectTrigger>
                      <SelectContent>
                        {files.length === 0 && (
                          <div className="px-2 py-1.5 text-sm text-muted-foreground">No files in __files/</div>
                        )}
                        {files.map((f) => (
                          <SelectItem key={f} value={f}>{f}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => refetchFiles()}
                      disabled={isRefetchingFiles}
                      aria-label="Refresh file list"
                    >
                      <RefreshCw className={`h-4 w-4 ${isRefetchingFiles ? "animate-spin" : ""}`} />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handlePickFile}
                      disabled={uploadMutation.isPending}
                    >
                      <FilePlus className="h-4 w-4 mr-1" />
                      {uploadMutation.isPending ? "Uploading…" : "Upload file"}
                    </Button>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={handleFileSelected}
                  />
                </div>
              )}
            </form>
          </TabsContent>

          <TabsContent value="json" className="pt-4">
            <Textarea
              value={jsonValue}
              onChange={(e) => setJsonValue(e.target.value)}
              rows={16}
              className="font-mono text-sm"
              placeholder="{}"
            />
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          {activeTab === "form" ? (
            <Button type="submit" form="mapping-form" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save"}
            </Button>
          ) : (
            <Button onClick={onJsonSubmit} disabled={isSaving}>
              {isSaving ? "Saving..." : "Save JSON"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
