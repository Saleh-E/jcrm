"use client";

import React, { useState, useEffect } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { ListFilter, Plus, X, Trash2 } from "lucide-react"; // Added Trash2
import { motion, AnimatePresence } from "framer-motion"; // Added framer-motion
import { frappe } from "@/lib/api/client";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { AsyncLinkSelect } from "@/components/ui/async-link-select";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getOperators, getDefaultOperator } from "./utils";
import { cn } from "@/lib/utils";

interface FilterProps {
    doctype: string;
    filters?: Record<string, any>; // Current active filters (Dict)
    onChange?: (filters: Record<string, any>) => void;
    preloadedOptions?: Record<string, string[]>;
}

interface FilterRow {
    id: string;
    fieldname: string;
    fieldtype: string;
    label: string;
    operator: string;
    value: any;
    options?: string; // for Select fields
}

export default function Filter({ doctype, filters: initialFilters, onChange, preloadedOptions = {} }: FilterProps) {
    const [open, setOpen] = useState(false);
    const [filterableFields, setFilterableFields] = useState<any[]>([]);
    const [rows, setRows] = useState<FilterRow[]>([]);

    useEffect(() => {
        if (open && filterableFields.length === 0) {
            frappe.call({
                method: "jcrm.api.doc.get_filterable_fields",
                args: { doctype },
                type: "GET"
            }).then((r: any) => {
                if (Array.isArray(r)) setFilterableFields(r);
            });
        }
    }, [open, doctype]);

    // Initialize rows from initialFilters prop?
    // Doing it reversely (Dict -> Rows) is hard without metadata for every field loaded.
    // We will assume "Add Filter" manages the rows, and we emit the Dict.
    // Syncing back from Prop to State is complicated if Dict doesn't have operator info (standard Frappe Dict is simple equality).
    // For now we start empty or just don't sync back? 
    // If we want persistence, we should persist Rows state in parent or re-construct.
    // For MVP, we maintain local state. Parent "filters" is result.

    const addFilter = (fieldname: string) => {
        const field = filterableFields.find(f => f.fieldname === fieldname);
        if (!field) return;

        const newRow: FilterRow = {
            id: Math.random().toString(36),
            fieldname: field.fieldname,
            fieldtype: field.fieldtype,
            label: field.label,
            operator: getDefaultOperator(field.fieldtype),
            value: "",
            options: field.options
        };
        setRows([...rows, newRow]);
    };

    const updateRow = (id: string, updates: Partial<FilterRow>) => {
        setRows(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
    };

    const removeRow = (id: string) => {
        setRows(prev => prev.filter(r => r.id !== id));
    };

    const apply = () => {
        // Convert rows to Dict or List List
        // Since get_leads expects Dict, we try to map.
        // But for Operators -> we can't map to simple Dict unless equality.
        // We will emit Dict for equality, and Arrays for others if parent supports it.
        // ViewControls expects Record<string, any>.

        const result: Record<string, any> = {};
        rows.forEach(r => {
            if (!r.value) return;
            if (r.operator === "equals") {
                result[r.fieldname] = r.value;
            } else if (r.operator === "like") {
                result[r.fieldname] = ["like", `%${r.value}%`];
            } else {
                result[r.fieldname] = [r.operator, r.value];
            }
        });

        if (onChange) onChange(result);
        setOpen(false);
    };

    const clear = () => {
        setRows([]);
        if (onChange) onChange({});
        setOpen(false);
    };

    const fieldOptions = filterableFields.map(f => ({ label: f.label, value: f.fieldname }));

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button variant="outline" className={cn("gap-2", rows.length > 0 && "bg-indigo-500/10 border-indigo-500/50 text-indigo-400")}>
                    <ListFilter className="w-4 h-4" />
                    Filter
                    {rows.length > 0 && (
                        <span className="bg-indigo-500 text-white text-[10px] px-1.5 py-0.5 rounded-full ml-1">
                            {rows.length}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[520px] p-0 border-white/10 bg-zinc-900/95 backdrop-blur-xl shadow-2xl rounded-xl" align="end">
                <div className="p-4 border-b border-zinc-800 rounded-t-xl">
                    <h4 className="font-medium text-zinc-100">Filters</h4>
                </div>

                <div className="p-4 space-y-3 max-h-[300px] overflow-y-auto">
                    {rows.length === 0 ? (
                        <p className="text-sm text-zinc-500 text-center py-4">
                            No filters applied
                        </p>
                    ) : (
                        <AnimatePresence mode="popLayout">
                            {rows.map((row, index) => (
                                <motion.div
                                    key={row.id}
                                    initial={{ opacity: 0, x: -10, height: 0 }}
                                    animate={{ opacity: 1, x: 0, height: "auto" }}
                                    exit={{ opacity: 0, x: 10, height: 0 }}
                                    className="flex gap-3 items-center group bg-white/5 p-3 rounded-xl border border-white/5 hover:border-white/10 transition-colors"
                                >
                                    <div className="text-[10px] font-bold text-indigo-400 font-mono uppercase w-12 shrink-0 tracking-wider">
                                        {index === 0 ? "WHERE" : "AND"}
                                    </div>
                                    <div className="flex-1 text-sm font-medium text-zinc-200 truncate" title={row.label}>
                                        {row.label}
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Select
                                            value={row.operator}
                                            onValueChange={(val) => updateRow(row.id, { operator: val })}
                                        >
                                            <SelectTrigger className="w-24 h-8 text-xs bg-black/20 border-white/10 text-zinc-300 focus:ring-indigo-500/50">
                                                <SelectValue placeholder="Op" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {getOperators(row.fieldtype).map(op => (
                                                    <SelectItem key={op.value} value={op.value} className="text-xs">
                                                        {op.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>

                                        {row.fieldtype === "Select" && row.options ? (
                                            <Select
                                                value={row.value}
                                                onValueChange={(val) => updateRow(row.id, { value: val })}
                                            >
                                                <SelectTrigger className="w-32 h-8 text-xs bg-black/20 border-white/10 text-zinc-300 focus:ring-indigo-500/50">
                                                    <SelectValue placeholder="Select..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {row.options.split("\n").map(opt => (
                                                        <SelectItem key={opt} value={opt} className="text-xs">
                                                            {opt}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        ) : (row.fieldtype === "Link" || row.fieldtype === "Select") && preloadedOptions[row.fieldname] ? (
                                            <Select
                                                value={row.value}
                                                onValueChange={(val) => updateRow(row.id, { value: val })}
                                            >
                                                <SelectTrigger className="w-32 h-8 text-xs bg-black/20 border-white/10 text-zinc-300 focus:ring-indigo-500/50">
                                                    <SelectValue placeholder="Select..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {preloadedOptions[row.fieldname].map(opt => (
                                                        <SelectItem key={opt} value={opt} className="text-xs">
                                                            {opt}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        ) : row.fieldtype === "Link" && row.options ? (
                                            <AsyncLinkSelect
                                                doctype={row.options}
                                                value={row.value}
                                                onChange={(val) => updateRow(row.id, { value: val })}
                                                className="w-40"
                                            />
                                        ) : (
                                            <input
                                                type={row.fieldtype === "Int" || row.fieldtype === "Currency" ? "number" : "text"}
                                                className="bg-black/20 border border-white/10 text-zinc-300 text-xs rounded-lg h-8 px-2 w-32 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 placeholder:text-zinc-600"
                                                value={row.value}
                                                onChange={(e) => updateRow(row.id, { value: e.target.value })}
                                                placeholder="Value"
                                            />
                                        )}

                                        <button
                                            onClick={() => removeRow(row.id)}
                                            className="text-zinc-500 hover:text-red-400 hover:bg-white/5 p-1.5 rounded-md transition-all"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    )}
                </div>

                <div className="p-4 border-t border-zinc-800 bg-zinc-900/50 space-y-4 rounded-b-xl">
                    <SearchableSelect
                        options={fieldOptions}
                        onChange={addFilter}
                        placeholder="Add Filter..."
                        className="w-full"
                        icon={Plus}
                    />

                    <div className="flex justify-between pt-2">
                        <Button variant="ghost" size="sm" onClick={clear} disabled={rows.length === 0}>
                            Clear All
                        </Button>
                        <Button size="sm" onClick={apply} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                            Apply Filters
                        </Button>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
