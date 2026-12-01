"use client";

import { ScanBarcode, Search, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { BarcodeScanner } from "./barcode-scanner";

export function FoodSearch({
  value,
  onChange,
  placeholder = "Поиск продукта",
  startScan = false,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  startScan?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [scanning, setScanning] = useState(startScan);

  function closeScanner() {
    setScanning(false);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  return (
    <>
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          ref={inputRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={
            value.trim() === ""
              ? "h-12 rounded-full border-border/60 bg-card/90 pl-11 pr-12 text-base shadow-xs"
              : "h-12 rounded-full border-border/60 bg-card/90 pl-11 pr-23 text-base shadow-xs"
          }
          inputMode="search"
          enterKeyHint="search"
        />
        {value.trim() !== "" ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className="absolute top-1/2 right-12 -translate-y-1/2 rounded-full text-muted-foreground"
            aria-label="Очистить поиск"
            onClick={() => onChange("")}
          >
            <X className="size-4.5" />
          </Button>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-full text-muted-foreground"
          aria-label="Сканировать штрихкод"
          onClick={() => setScanning(true)}
        >
          <ScanBarcode className="size-5" />
        </Button>
      </div>
      {scanning ? (
        <BarcodeScanner
          onDetected={(ean) => {
            setScanning(false);
            onChange(ean);
          }}
          onClose={closeScanner}
        />
      ) : null}
    </>
  );
}
