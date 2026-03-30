import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ComboInput } from "@/components/ui/combo-input";
import type { StubMapping } from "@/types/wiremock";

const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS", "ANY"];
const URL_TYPES = ["urlPath", "url", "urlPattern", "urlPathPattern"] as const;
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
  responseStatus: z.coerce.number().int().min(100).max(599).default(200),
  responseBody: z.string().optional(),
  responseContentType: z.string().optional(),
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
function mappingToForm(mapping: StubMapping | null): Partial<FormValues> {
  if (!mapping || !mapping.request) return { method: "ANY", urlType: "urlPath", responseStatus: 200, priority: 1, responseContentType: "application/json" };
  const urlType = (URL_TYPES.find((t) => mapping.request[t]) ?? "urlPath") as typeof URL_TYPES[number];
  return {
    name: mapping.name,
    priority: mapping.priority,
    method: mapping.request.method ?? "ANY",
    urlType,
    urlValue: mapping.request[urlType] ?? "",
    responseStatus: mapping.response?.status ?? 200,
    responseBody: mapping.response?.body ?? "",
    responseContentType: mapping.response?.headers?.["Content-Type"] ?? "application/json",
  };
}

/** Converts form values to a partial StubMapping. */
function formToMapping(values: FormValues, existing: StubMapping | null): Partial<StubMapping> {
  return {
    ...(existing?.id ? { id: existing.id, uuid: existing.uuid } : {}),
    name: values.name || undefined,
    priority: values.priority || undefined,
    request: {
      method: values.method === "ANY" ? undefined : values.method,
      [values.urlType]: values.urlValue,
    },
    response: {
      status: values.responseStatus,
      body: values.responseBody || undefined,
      headers: values.responseContentType
        ? { "Content-Type": values.responseContentType }
        : undefined,
    },
  };
}

/**
 * Dialog for creating or editing a stub mapping with form and raw JSON tabs.
 */
export function MappingEditor({ mapping, open, onClose, onSave, isSaving }: MappingEditorProps) {
  const [activeTab, setActiveTab] = useState("form");
  const [jsonValue, setJsonValue] = useState("");

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } =
    useForm<FormInput, unknown, FormValues>({
      resolver: zodResolver(formSchema),
      defaultValues: { method: "ANY", urlType: "urlPath", responseStatus: 200, priority: 1, responseContentType: "application/json" },
    });

  useEffect(() => {
    if (open) {
      reset(mappingToForm(mapping) as FormValues);
      setJsonValue(mapping?.request ? JSON.stringify(mapping, null, 2) : "{}");
      setActiveTab("form");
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

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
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
                  <Label>URL Match Type</Label>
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
                <div className="space-y-1 col-span-1">
                  <Label>URL Value</Label>
                  <Input {...register("urlValue")} placeholder="/api/path" />
                  {errors.urlValue && (
                    <p className="text-xs text-destructive">{errors.urlValue.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="space-y-1">
                  <Label>Response Status</Label>
                  <Input {...register("responseStatus")} type="number" />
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

              <div className="space-y-1 mt-4">
                <Label>Response Body</Label>
                <Textarea
                  {...register("responseBody")}
                  rows={6}
                  placeholder='{"key": "value"}'
                  className="font-mono text-sm"
                />
              </div>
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
