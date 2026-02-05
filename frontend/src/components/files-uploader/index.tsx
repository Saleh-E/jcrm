"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Upload, X, File as FileIcon, Image as ImageIcon, CheckCircle, AlertCircle, Trash2 } from "lucide-react";
import { FilesUploadHandler, UploadOptions } from "./file-uploader-handler";
import { frappe } from "@/lib/api/client";
import { toast } from "sonner"; // Assuming sonner or use generic alert
import { cn } from "@/lib/utils";

interface FileUploaderProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    doctype?: string;
    docname?: string;
    onSuccess?: () => void;
}

interface UploadFile {
    file: File;
    status: "pending" | "uploading" | "success" | "error";
    progress: number;
    error?: string;
    id: string;
}

export default function FileUploader({
    open,
    onOpenChange,
    doctype,
    docname,
    onSuccess
}: FileUploaderProps) {
    const [files, setFiles] = useState<UploadFile[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    const [restrictions, setRestrictions] = useState<any>({});
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (open && doctype) {
            frappe.call({
                method: "jcrm.api.get_file_uploader_defaults", // Use JCRM api
                args: { doctype },
            }).then((r: any) => {
                if (r.message) {
                    setRestrictions(r.message);
                }
            }).catch(console.error);
        }
    }, [open, doctype]);

    const handleFiles = (newFiles: FileList | null) => {
        if (!newFiles) return;
        const validFiles: UploadFile[] = Array.from(newFiles).map(f => ({
            file: f,
            status: "pending",
            progress: 0,
            id: Math.random().toString(36).substring(7)
        }));
        setFiles(prev => [...prev, ...validFiles]);
    };

    const onDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const onDragLeave = () => setIsDragging(false);

    const onDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
    };

    const removeFile = (id: string) => {
        setFiles(prev => prev.filter(f => f.id !== id));
    };

    const uploadFiles = async () => {
        const handler = new FilesUploadHandler();

        for (const f of files) {
            if (f.status === "success") continue;

            setFiles(prev => prev.map(pf => pf.id === f.id ? { ...pf, status: "uploading" } : pf));

            const opts: UploadOptions = {
                fileObj: f.file,
                doctype: doctype,
                docname: docname,
                folder: "Home/Attachments", // Default
                private: false // Todo: Make configurable
            };

            await new Promise<void>((resolve) => {
                // Hook into progress
                const progressHandler = (data: any) => {
                    setFiles(prev => prev.map(pf => pf.id === f.id ? {
                        ...pf,
                        progress: Math.round((data.uploaded / data.total) * 100)
                    } : pf));
                };

                // We need to create a new handler instance per file or reset listeners? 
                // The ported class adds listeners. Let's use a new instance per file to be safe or manage listeners.
                // Actually the ported class is designed for one upload per instance or we need to clear listeners.
                // Let's instantiate per file.
                const uploader = new FilesUploadHandler();
                uploader.on("progress", progressHandler);

                uploader.upload(f.file, opts)
                    .then(() => {
                        setFiles(prev => prev.map(pf => pf.id === f.id ? { ...pf, status: "success", progress: 100 } : pf));
                        resolve();
                    })
                    .catch((err: any) => {
                        let msg = "Upload failed";
                        if (typeof err === "string") msg = err;
                        else if (err?.message) msg = err.message;

                        setFiles(prev => prev.map(pf => pf.id === f.id ? { ...pf, status: "error", error: msg } : pf));
                        resolve(); // Continue to next file
                    });
            });
        }

        if (files.every(f => f.status === "success")) {
            // Optional auto-close or toast
            if (onSuccess) onSuccess();
        }
    };

    const hasPending = files.some(f => f.status === "pending" || f.status === "uploading" || f.status === "error");

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Upload Files</DialogTitle>
                </DialogHeader>

                <div
                    className={cn(
                        "mt-4 border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center transition-colors cursor-pointer",
                        isDragging ? "border-indigo-500 bg-indigo-500/10" : "border-zinc-700 hover:border-zinc-600 bg-zinc-900/50"
                    )}
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onDrop={onDrop}
                    onClick={() => fileInputRef.current?.click()}
                >
                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        multiple
                        onChange={(e) => handleFiles(e.target.files)}
                    />
                    <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center mb-4">
                        <Upload className="w-6 h-6 text-zinc-400" />
                    </div>
                    <p className="text-sm font-medium text-zinc-300">
                        Click to upload or drag and drop
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">
                        SVG, PNG, JPG or GIF (max. {restrictions.max_file_size ? (restrictions.max_file_size / 1024 / 1024).toFixed(0) : 10}MB)
                    </p>
                </div>

                {files.length > 0 && (
                    <div className="mt-4 space-y-2 max-h-60 overflow-y-auto pr-2">
                        {files.map(file => (
                            <div key={file.id} className="flex items-center gap-3 p-3 rounded-lg bg-zinc-900 border border-zinc-800">
                                <div className="w-10 h-10 rounded bg-zinc-800 flex items-center justify-center flex-shrink-0 relative overflow-hidden">
                                    {file.file.type.startsWith("image/") ? (
                                        <img src={URL.createObjectURL(file.file)} alt="" className="w-full h-full object-cover" />
                                    ) : (
                                        <FileIcon className="w-5 h-5 text-zinc-500" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-zinc-200 truncate">{file.file.name}</p>
                                    <p className="text-xs text-zinc-500">{(file.file.size / 1024).toFixed(1)} KB</p>

                                    {file.status === "uploading" && (
                                        <div className="w-full h-1 bg-zinc-800 rounded-full mt-2 overflow-hidden">
                                            <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${file.progress}%` }} />
                                        </div>
                                    )}
                                    {file.status === "error" && <p className="text-xs text-red-400 mt-1">{file.error}</p>}
                                </div>

                                {file.status === "success" ? (
                                    <CheckCircle className="w-5 h-5 text-green-500" />
                                ) : file.status === "error" ? (
                                    <AlertCircle className="w-5 h-5 text-red-500" />
                                ) : (
                                    <button onClick={(e) => { e.stopPropagation(); removeFile(file.id); }} className="p-1 hover:bg-zinc-800 rounded">
                                        <X className="w-4 h-4 text-zinc-500 hover:text-zinc-300" />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                <DialogFooter className="mt-4">
                    <Button
                        onClick={() => onOpenChange(false)}
                        variant="soft" // Assuming shadcn, if not 'ghost' or 'outline'
                    // If 'soft' not exist, use default
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={uploadFiles}
                        disabled={!files.length || !hasPending}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white"
                    >
                        {files.length > 1 ? "Upload All" : "Upload"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
