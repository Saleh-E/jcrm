"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { GripVertical } from "lucide-react";

// Indoor Icons
const ChevronUp = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6" /></svg>
);
const ChevronDown = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
);
const ChevronLeft = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
);
const ChevronRight = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
);
const Search = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
);
const Trash2 = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /><line x1="10" x2="10" y1="11" y2="17" /><line x1="14" x2="14" y1="11" y2="17" /></svg>
);
const Loader2 = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
);

// Types
export interface Column<T> {
    key: keyof T | string;
    label: string;
    sortable?: boolean;
    editable?: boolean;
    type?: "text" | "select" | "currency" | "date" | "phone" | "email";
    options?: string[]; // For select type
    render?: (row: T) => React.ReactNode;
    visible?: boolean;
    width?: string | number; // Initial width
}

export interface ColumnConfig {
    width?: number;
    order?: number;
    visible?: boolean;
}

export interface DataTableProps<T> {
    columns: Column<T>[];
    columnConfig?: Record<string, ColumnConfig>;
    onColumnConfigChange?: (config: Record<string, ColumnConfig>) => void;
    data: T[];
    loading?: boolean;
    total?: number;
    page?: number;
    pageSize?: number;
    totalPages?: number;
    sortField?: string;
    sortOrder?: "asc" | "desc";
    onSort?: (field: string, order: "asc" | "desc") => void;
    onPageChange?: (page: number) => void;
    onSearch?: (search: string) => void;
    onRowUpdate?: (id: string, field: string, value: string) => Promise<boolean>;
    onRowsDelete?: (ids: string[]) => Promise<boolean>;
    onRowClick?: (row: T) => void;
    idField?: keyof T;
    searchPlaceholder?: string;
}

// Editable Cell Component
function EditableCell<T>({
    row,
    column,
    onUpdate,
    idField
}: {
    row: T;
    column: Column<T>;
    onUpdate: (id: string, field: string, value: string) => Promise<boolean>;
    idField: keyof T;
}) {
    const [isEditing, setIsEditing] = useState(false);
    const [value, setValue] = useState(String(row[column.key as keyof T] ?? ""));
    const [saving, setSaving] = useState(false);
    const inputRef = useRef<HTMLInputElement | HTMLSelectElement>(null);

    useEffect(() => {
        setValue(String(row[column.key as keyof T] ?? ""));
    }, [row, column.key]);

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            if (inputRef.current instanceof HTMLInputElement) {
                inputRef.current.select();
            }
        }
    }, [isEditing]);

    const handleSave = async () => {
        const originalValue = String(row[column.key as keyof T] ?? "");
        if (value === originalValue) {
            setIsEditing(false);
            return;
        }

        setSaving(true);
        const success = await onUpdate(
            String(row[idField]),
            String(column.key),
            value
        );
        setSaving(false);

        if (!success) {
            setValue(originalValue); // Rollback
        }
        setIsEditing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            handleSave();
        } else if (e.key === "Escape") {
            setValue(String(row[column.key as keyof T] ?? ""));
            setIsEditing(false);
        } else if (e.key === "Tab") {
            e.preventDefault();
            handleSave();
        }
    };

    const renderValue = () => {
        const cellValue = row[column.key as keyof T];

        if (column.render) {
            return column.render(row);
        }

        if (column.type === "currency") {
            const num = Number(cellValue) || 0;
            return new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
                minimumFractionDigits: 0
            }).format(num);
        }

        if (column.type === "phone" && cellValue) {
            return (
                <a
                    href={`tel:${cellValue}`}
                    className="block truncate text-blue-400 hover:underline"
                    onClick={(e) => e.stopPropagation()}
                >
                    {String(cellValue)}
                </a>
            );
        }

        if (column.type === "email" && cellValue) {
            return (
                <a
                    href={`mailto:${cellValue}`}
                    className="block truncate text-blue-400 hover:underline"
                    onClick={(e) => e.stopPropagation()}
                >
                    {String(cellValue)}
                </a>
            );
        }

        return String(cellValue ?? "—");
    };

    if (!column.editable) {
        return <div className="block w-full truncate">{renderValue()}</div>;
    }

    if (isEditing) {
        return (
            <div className="flex items-center gap-1">
                {column.type === "select" ? (
                    <select
                        ref={inputRef as React.RefObject<HTMLSelectElement>}
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        onBlur={handleSave}
                        onKeyDown={handleKeyDown}
                        className="w-full bg-white/10 border border-white/20 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        disabled={saving}
                    >
                        <option value="">Select...</option>
                        {column.options?.map((opt) => (
                            <option key={opt} value={opt} className="bg-zinc-900">
                                {opt}
                            </option>
                        ))}
                    </select>
                ) : (
                    <input
                        ref={inputRef as React.RefObject<HTMLInputElement>}
                        type={column.type === "currency" ? "number" : "text"}
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        onBlur={handleSave}
                        onKeyDown={handleKeyDown}
                        className="w-full bg-white/10 border border-white/20 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        disabled={saving}
                    />
                )}
                {saving && <Loader2 className="w-4 h-4 animate-spin text-white/40" />}
            </div>
        );
    }

    return (
        <div
            onClick={() => setIsEditing(true)}
            className="block w-full truncate cursor-pointer hover:bg-white/10 px-1 py-0.5 rounded transition-colors"
            title="Click to edit"
        >
            {renderValue()}
        </div>
    );
}

// Draggable Header Component
const DraggableHeader = ({
    column,
    sortField,
    sortOrder,
    onSort,
    width,
    onResize
}: {
    column: Column<any>;
    sortField?: string;
    sortOrder?: "asc" | "desc";
    onSort?: (field: string) => void;
    width: number;
    onResize: (newWidth: number) => void;
}) => {
    const controls = useDragControls();
    const [isResizing, setIsResizing] = useState(false);

    useEffect(() => {
        if (!isResizing) return;

        const handleMouseMove = (e: MouseEvent) => {
            onResize(Math.max(50, e.clientX)); // Basic resizing, precise diff logic would be better but this is MVP start
        };

        const handleMouseUp = () => {
            setIsResizing(false);
        };

        window.addEventListener("mousemove", handleMouseMove);
        window.addEventListener("mouseup", handleMouseUp);
        return () => {
            window.removeEventListener("mousemove", handleMouseMove);
            window.removeEventListener("mouseup", handleMouseUp);
        };
    }, [isResizing, onResize]);

    // Better Resize Logic handling deltas
    const startResize = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const startX = e.clientX;
        const startWidth = width;

        const handleMove = (moveEvent: MouseEvent) => {
            const diff = moveEvent.clientX - startX;
            onResize(Math.max(60, startWidth + diff));
        };

        const handleUp = () => {
            document.removeEventListener('mousemove', handleMove);
            document.removeEventListener('mouseup', handleUp);
        };

        document.addEventListener('mousemove', handleMove);
        document.addEventListener('mouseup', handleUp);
    };

    return (
        <Reorder.Item
            value={column}
            id={String(column.key)}
            dragListener={false}
            dragControls={controls}
            as="th"
            style={{ width, minWidth: width, maxWidth: width }}
            className={`relative p-3 text-left text-white/60 font-medium select-none group bg-[#111] ${column.sortable ? "cursor-pointer hover:text-white" : ""}`}
            onClick={() => column.sortable && onSort?.(String(column.key))}
        >
            <div className="flex items-center gap-2 overflow-hidden">
                <GripVertical
                    className="w-4 h-4 opacity-0 group-hover:opacity-50 cursor-grab active:cursor-grabbing text-white/40 flex-shrink-0"
                    onPointerDown={(e) => controls.start(e)}
                />
                <span className="truncate">{column.label}</span>
                {column.sortable && sortField === column.key && (
                    sortOrder === "asc" ? (
                        <ChevronUp className="w-4 h-4 flex-shrink-0" />
                    ) : (
                        <ChevronDown className="w-4 h-4 flex-shrink-0" />
                    )
                )}
            </div>

            {/* Resize Handle - Significantly larger hit area */}
            <div
                className="absolute top-0 bottom-0 -right-2 w-4 cursor-col-resize z-20 touch-none flex justify-center group/handle"
                onMouseDown={startResize}
                onClick={e => e.stopPropagation()}
            >
                {/* Visual indicator on hover/active */}
                <div className="w-[1px] h-full bg-blue-500 opacity-0 group-hover/handle:opacity-100 active:opacity-100 transition-opacity" />
            </div>
        </Reorder.Item>
    );
};

// Main DataTable Component
export function DataTable<T>({
    columns,
    columnConfig = {},
    onColumnConfigChange,
    data,
    loading = false,
    total = 0,
    page = 1,
    pageSize = 20,
    totalPages = 1,
    sortField,
    sortOrder = "desc",
    onSort,
    onPageChange,
    onSearch,
    onRowUpdate,
    onRowsDelete,
    onRowClick,
    idField = "name" as keyof T,
    searchPlaceholder = "Search..."
}: DataTableProps<T>) {
    const [search, setSearch] = useState("");
    const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
    const [deleting, setDeleting] = useState(false);

    // Initial Sort Order and Widths
    const [orderedColumns, setOrderedColumns] = useState<Column<T>[]>([]);

    useEffect(() => {
        // Compute ordered columns based on config or default props
        // Visibility: check columnConfig first, then column.visible, default to true for standard columns
        let visibleCols = columns.filter(col => {
            const configVisible = columnConfig[String(col.key)]?.visible;
            // If config has explicit visibility, use it; otherwise use column.visible; default true
            if (configVisible !== undefined) return configVisible;
            return col.visible !== false;
        });

        // Map widths and order
        // 1. Assign Config
        // 2. Sort by Order
        const colsWithConfig = visibleCols.map(col => {
            const config = columnConfig[String(col.key)];
            return {
                ...col,
                width: config?.width || 200, // Default width
                order: config?.order ?? 9999
            };
        });

        // 3. Sort
        colsWithConfig.sort((a, b) => (a.order as number) - (b.order as number));

        setOrderedColumns(colsWithConfig);
    }, [columns, columnConfig]);

    const handleSearch = useCallback((value: string) => {
        setSearch(value);
        onSearch?.(value);
    }, [onSearch]);

    const handleSort = (field: string) => {
        if (!onSort) return;
        const newOrder = sortField === field && sortOrder === "asc" ? "desc" : "asc";
        onSort(field, newOrder);
    };

    const handleSelectAll = () => {
        if (selectedRows.size === data.length) {
            setSelectedRows(new Set());
        } else {
            setSelectedRows(new Set(data.map((row) => String(row[idField]))));
        }
    };

    const handleSelectRow = (id: string) => {
        const newSelected = new Set(selectedRows);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedRows(newSelected);
    };

    const handleDelete = async () => {
        if (!onRowsDelete || selectedRows.size === 0) return;
        if (!confirm(`Delete ${selectedRows.size} item(s)?`)) return;
        setDeleting(true);
        const success = await onRowsDelete(Array.from(selectedRows));
        setDeleting(false);
        if (success) {
            setSelectedRows(new Set());
        }
    };

    const handleRowUpdate = async (id: string, field: string, value: string): Promise<boolean> => {
        if (!onRowUpdate) return false;
        return onRowUpdate(id, field, value);
    };

    const handleReorder = (newOrder: Column<T>[]) => {
        setOrderedColumns(newOrder);
        // Calculate new config order
        const newConfig = { ...columnConfig };
        newOrder.forEach((col, index) => {
            const key = String(col.key);
            newConfig[key] = {
                ...newConfig[key],
                order: index
            };
        });
        onColumnConfigChange?.(newConfig);
    };

    const handleColumnResize = (key: string, newWidth: number) => {
        setOrderedColumns(prev => prev.map(c => c.key === key ? { ...c, width: newWidth } : c));
        const newConfig = {
            ...columnConfig,
            [key]: {
                ...columnConfig[key],
                width: newWidth
            }
        };
        onColumnConfigChange?.(newConfig);
    };

    return (
        <div className="flex flex-col h-full">
            {/* Toolbar */}
            <div className="flex items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-2 flex-1">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => handleSearch(e.target.value)}
                            placeholder={searchPlaceholder}
                            className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder:text-white/30"
                        />
                    </div>
                </div>

                {selectedRows.size > 0 && (
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-white/60">
                            {selectedRows.size} selected
                        </span>
                        <button
                            onClick={handleDelete}
                            disabled={deleting}
                            className="flex items-center gap-1 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg text-sm transition-colors disabled:opacity-50"
                        >
                            {deleting ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Trash2 className="w-4 h-4" />
                            )}
                            Delete
                        </button>
                    </div>
                )}
            </div>

            {/* Table */}
            <div className="flex-1 overflow-auto rounded-xl border border-white/10">
                <table className="w-full text-sm table-fixed">
                    <thead className="sticky top-0 bg-[#09090b] z-10 border-b border-white/10">
                        {/* We use standard TR for the checkbox + Reorder.Group for columns 
                            But Reorder.Group renders as UL by default. We need it to be a fragment or render 'tr' 
                            Actually, Reorder.Group as 'tr' works best.
                        */}
                        <Reorder.Group
                            as="tr"
                            axis="x"
                            values={orderedColumns}
                            onReorder={handleReorder}
                            className="flex-1"
                        >
                            <th className="w-10 p-3 bg-[#09090b]">
                                <input
                                    type="checkbox"
                                    checked={data.length > 0 && selectedRows.size === data.length}
                                    onChange={handleSelectAll}
                                    className="rounded bg-white/10 border-white/20"
                                />
                            </th>
                            {orderedColumns.map((col) => (
                                <DraggableHeader
                                    key={String(col.key)}
                                    column={col}
                                    sortField={sortField}
                                    sortOrder={sortOrder}
                                    onSort={handleSort}
                                    width={Number(col.width) || 200}
                                    onResize={(w) => handleColumnResize(String(col.key), w)}
                                />
                            ))}
                        </Reorder.Group>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan={orderedColumns.length + 1} className="p-8 text-center">
                                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-white/40" />
                                </td>
                            </tr>
                        ) : data.length === 0 ? (
                            <tr>
                                <td colSpan={orderedColumns.length + 1} className="p-8 text-center text-white/40">
                                    No data found
                                </td>
                            </tr>
                        ) : (
                            data.map((row, idx) => (
                                <tr
                                    key={String(row[idField])}
                                    onClick={() => onRowClick?.(row)}
                                    className={`border-t border-white/5 hover:bg-white/5 transition-colors cursor-pointer ${idx % 2 === 0 ? "bg-white/[0.02]" : ""
                                        }`}
                                >
                                    <td className="p-3">
                                        <input
                                            type="checkbox"
                                            checked={selectedRows.has(String(row[idField]))}
                                            onChange={() => handleSelectRow(String(row[idField]))}
                                            className="rounded bg-white/10 border-white/20"
                                        />
                                    </td>
                                    {orderedColumns.map((col) => (
                                        <td key={String(col.key)} className="p-3">
                                            <EditableCell
                                                row={row}
                                                column={col}
                                                onUpdate={handleRowUpdate}
                                                idField={idField}
                                            />
                                        </td>
                                    ))}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between mt-4 text-sm">
                <span className="text-white/40">
                    Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, total)} of {total}
                </span>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => onPageChange?.(page - 1)}
                        disabled={page <= 1}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-3 py-1">
                        Page {page} of {totalPages}
                    </span>
                    <button
                        onClick={() => onPageChange?.(page + 1)}
                        disabled={page >= totalPages}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DataTable;
