"use client";

/**
 * DataImportWizard - CSV Import with Column Mapping
 * 
 * Steps:
 * 1. Upload - Select a CSV file
 * 2. Map Columns - Map CSV headers to DocType fields
 * 3. Result - Show import summary
 */

import React, { useState, useCallback, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import Papa from "papaparse";
import { useDocType, DocField } from "@/hooks/use-doctype";
import { frappe } from "@/lib/api/client";
import { SearchableSelect } from "@/components/ui/searchable-select";

interface DataImportWizardProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    doctype: string;
    onSuccess?: () => void;
}

type Step = "upload" | "map" | "result";

interface ImportResult {
    success_count: number;
    error_count: number;
    errors: Array<{ row: number; message: string }>;
}

// ========================
// Icons
// ========================
const UploadIcon = () => (
    <svg className="w-10 h-10 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
    </svg>
);

const FileIcon = () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
);

const CheckIcon = () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
);

const XIcon = () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
);

const ArrowRightIcon = () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
    </svg>
);

const LoaderIcon = () => (
    <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
);

// ========================
// Portal
// ========================
function Portal({ children }: { children: React.ReactNode }) {
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
        return () => setMounted(false);
    }, []);
    if (!mounted) return null;
    return createPortal(children, document.body);
}

// ========================
// Main Component
// ========================
export default function DataImportWizard({
    open,
    onOpenChange,
    doctype,
    onSuccess
}: DataImportWizardProps) {
    const { fields, meta } = useDocType(doctype);
    const [step, setStep] = useState<Step>("upload");
    const [file, setFile] = useState<File | null>(null);
    const [csvData, setCsvData] = useState<string[][]>([]);
    const [headers, setHeaders] = useState<string[]>([]);
    const [mapping, setMapping] = useState<Record<string, string>>({});
    const [isImporting, setIsImporting] = useState(false);
    const [result, setResult] = useState<ImportResult | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    console.log("[DataImportWizard] Render. Open:", open, "Doctype:", doctype);
    console.log("[DataImportWizard] Fields loaded:", fields?.length);
    console.log("[DataImportWizard] Meta loaded:", !!meta);

    // Reset when closed & Fetch fresh token when open
    useEffect(() => {
        if (!open) {
            setStep("upload");
            setFile(null);
            setCsvData([]);
            setHeaders([]);
            setMapping({});
            setResult(null);
        } else {
            // Fetch fresh CSRF token to prevent stale session issues
            frappe.call({
                method: "jcrm.api.doc.get_token",
                type: "GET"
            }).then((token: any) => {
                if (token && typeof window !== "undefined") {
                    console.log("[DataImportWizard] Refreshed CSRF Token:", token);
                    (window as any).csrf_token = token;
                }
            }).catch(console.error);
        }
    }, [open]);

    const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;

        setFile(selectedFile);

        Papa.parse(selectedFile, {
            complete: (results) => {
                const data = results.data as string[][];
                if (data.length > 0) {
                    setHeaders(data[0]);
                    setCsvData(data.slice(1).filter(row => row.some(cell => cell.trim())));

                    // Auto-map where possible
                    const autoMap: Record<string, string> = {};
                    data[0].forEach((header: string) => {
                        const normalizedHeader = header.toLowerCase().trim();
                        const matchedField = fields.find(f =>
                            f.fieldname.toLowerCase() === normalizedHeader ||
                            f.label.toLowerCase() === normalizedHeader
                        );
                        if (matchedField) {
                            autoMap[header] = matchedField.fieldname;
                        }
                    });
                    setMapping(autoMap);
                    setStep("map");
                }
            },
            error: (err) => {
                console.error("CSV parse error:", err);
            }
        });
    }, [fields]);

    const handleMappingChange = (csvHeader: string, fieldname: string) => {
        setMapping(prev => ({
            ...prev,
            [csvHeader]: fieldname === "ignore" ? "" : fieldname
        }));
    };

    const startImport = async () => {
        setIsImporting(true);
        try {
            // Build rows from csvData using the mapping
            const rows = csvData.map(row => {
                const doc: Record<string, string> = {};
                headers.forEach((header, idx) => {
                    const fieldname = mapping[header];
                    if (fieldname && row[idx]) {
                        doc[fieldname] = row[idx];
                    }
                });
                return doc;
            }).filter(doc => Object.keys(doc).length > 0);

            console.log("[DataImportWizard] Importing", rows.length, "rows");

            const res = await frappe.call<ImportResult>({
                method: "jcrm.api.doc.import_data",
                args: {
                    doctype,
                    data: rows,
                    mapping
                }
            });

            setResult(res || { success_count: 0, error_count: 0, errors: [] });
            setStep("result");
            if (res && res.success_count > 0) {
                onSuccess?.();
            }
        } catch (err: unknown) {
            console.error("[DataImportWizard] Import failed:", err);
            setResult({
                success_count: 0,
                error_count: csvData.length,
                errors: [{ row: 0, message: err instanceof Error ? err.message : String(err) }]
            });
            setStep("result");
        } finally {
            setIsImporting(false);
        }
    };

    const close = () => onOpenChange(false);

    if (!open) return null;

    // Build field options for the dropdown
    const fieldOptions = [
        { label: "-- Ignore --", value: "ignore" },
        ...fields.map(f => ({
            label: `${f.label} (${f.fieldname})`,
            value: f.fieldname
        }))
    ];

    return (
        <Portal>
            <div
                className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm"
                onClick={close}
            >
                <div
                    className="bg-gray-900/95 border border-white/10 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col"
                    onClick={e => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
                        <div>
                            <h2 className="text-lg font-semibold text-white">Import Data: {doctype}</h2>
                            <div className="flex items-center gap-4 mt-1 text-xs text-white/50">
                                <span className={step === "upload" ? "text-indigo-400" : ""}>1. Upload</span>
                                <span>→</span>
                                <span className={step === "map" ? "text-indigo-400" : ""}>2. Map Columns</span>
                                <span>→</span>
                                <span className={step === "result" ? "text-indigo-400" : ""}>3. Result</span>
                            </div>
                        </div>
                        <button onClick={close} className="p-2 rounded-lg hover:bg-white/10 text-white/60 hover:text-white">
                            <XIcon />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-6">
                        {step === "upload" && (
                            <div
                                className="border-2 border-dashed border-white/20 rounded-xl p-12 text-center hover:border-indigo-500/50 transition-colors cursor-pointer"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".csv"
                                    onChange={handleFileChange}
                                    className="hidden"
                                />
                                <div className="flex flex-col items-center gap-4">
                                    <UploadIcon />
                                    <div>
                                        <p className="text-white font-medium">Drop your CSV file here</p>
                                        <p className="text-white/50 text-sm mt-1">or click to browse</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {step === "map" && (
                            <div className="space-y-4">
                                <div className="flex items-center gap-3 p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-lg">
                                    <FileIcon />
                                    <div className="flex-1">
                                        <p className="text-white text-sm font-medium">{file?.name}</p>
                                        <p className="text-white/50 text-xs">{csvData.length} rows found</p>
                                    </div>
                                </div>

                                <p className="text-sm text-white/60">Map columns from your CSV to {doctype} fields.</p>

                                <div className="space-y-3">
                                    <div className="grid grid-cols-3 gap-4 text-xs text-white/40 font-semibold uppercase pb-2 border-b border-white/10">
                                        <span>CSV Column</span>
                                        <span>Map to Field</span>
                                        <span>Preview (Row 1)</span>
                                    </div>

                                    {headers.map((header, idx) => (
                                        <div key={header} className="grid grid-cols-3 gap-4 items-center">
                                            <span className="text-white/80 text-sm truncate">{header}</span>
                                            <SearchableSelect
                                                options={fieldOptions}
                                                value={mapping[header] || "ignore"}
                                                onChange={(val) => handleMappingChange(header, val)}
                                                placeholder="Select field..."
                                            />
                                            <span className="text-white/50 text-sm truncate">
                                                {csvData[0]?.[idx] || "-"}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {step === "result" && result && (
                            <div className="space-y-6">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-6 bg-green-500/10 border border-green-500/30 rounded-xl text-center">
                                        <p className="text-3xl font-bold text-green-400">{result.success_count}</p>
                                        <p className="text-green-300/80 text-sm mt-1">Successfully Imported</p>
                                    </div>
                                    <div className="p-6 bg-red-500/10 border border-red-500/30 rounded-xl text-center">
                                        <p className="text-3xl font-bold text-red-400">{result.error_count}</p>
                                        <p className="text-red-300/80 text-sm mt-1">Failed</p>
                                    </div>
                                </div>

                                {result.errors.length > 0 && (
                                    <div className="space-y-2">
                                        <h4 className="text-sm font-medium text-white/80">Errors:</h4>
                                        <div className="max-h-48 overflow-y-auto space-y-1 p-3 bg-red-500/5 border border-red-500/20 rounded-lg">
                                            {result.errors.slice(0, 10).map((err, i) => (
                                                <p key={i} className="text-xs text-red-300/80">
                                                    Row {err.row}: {err.message}
                                                </p>
                                            ))}
                                            {result.errors.length > 10 && (
                                                <p className="text-xs text-white/40">...and {result.errors.length - 10} more</p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/10 bg-white/[0.02]">
                        <button
                            onClick={close}
                            className="px-4 py-2 text-sm text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                        >
                            Cancel
                        </button>

                        {step === "map" && (
                            <button
                                onClick={startImport}
                                disabled={isImporting || Object.values(mapping).filter(Boolean).length === 0}
                                className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium flex items-center gap-2 transition-colors"
                            >
                                {isImporting ? (
                                    <>
                                        <LoaderIcon />
                                        Importing...
                                    </>
                                ) : (
                                    <>
                                        Start Import
                                        <ArrowRightIcon />
                                    </>
                                )}
                            </button>
                        )}

                        {step === "result" && (
                            <button
                                onClick={close}
                                className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium flex items-center gap-2"
                            >
                                <CheckIcon />
                                Done
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </Portal>
    );
}
