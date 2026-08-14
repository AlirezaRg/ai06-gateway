"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Upload, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EjariDocumentKey } from "@/lib/ejari";

export function DocumentUploadItem({
  docKey,
  uploaded,
  onUpload,
  onRemove,
}: {
  docKey: EjariDocumentKey;
  uploaded: boolean;
  onUpload: (key: EjariDocumentKey, file: File) => Promise<void>;
  onRemove: (key: EjariDocumentKey) => void;
}) {
  const t = useTranslations("ejari");
  const tCommon = useTranslations("common");
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    try {
      await onUpload(docKey, file);
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
      <div className="flex items-center gap-3">
        <div
          className={`flex size-8 shrink-0 items-center justify-center rounded-full ${
            uploaded
              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
              : "bg-muted text-muted-foreground"
          }`}
        >
          {loading ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : uploaded ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Upload className="size-4" aria-hidden="true" />
          )}
        </div>
        <span className="text-sm font-medium">{t(`checklist.${docKey}`)}</span>
      </div>

      {uploaded ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => onRemove(docKey)}
          className="gap-1 text-muted-foreground"
        >
          <X className="size-3.5" aria-hidden="true" />
          {tCommon("delete")}
        </Button>
      ) : (
        <>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,image/*"
            className="hidden"
            id={`upload-${docKey}`}
            onChange={handleFileChange}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => inputRef.current?.click()}
          >
            {tCommon("upload")}
          </Button>
        </>
      )}
    </div>
  );
}
