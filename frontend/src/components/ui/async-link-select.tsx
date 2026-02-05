"use client";

import React, { useState, useRef, useEffect } from "react";
import { Check, ChevronsUpDown, Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { frappe } from "@/lib/api/client";
import { useDebounce } from "@/hooks/use-debounce";

interface AsyncLinkSelectProps {
    doctype: string;
    value?: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
}

export function AsyncLinkSelect({
    doctype,
    value,
    onChange,
    placeholder = "Select...",
    className,
}: AsyncLinkSelectProps) {
    const [open, setOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [options, setOptions] = useState<{ label: string; value: string }[]>([]);
    const [loading, setLoading] = useState(false);
    const debouncedSearch = useDebounce(searchTerm, 300);

    // Initial load of value label if value exists
    useEffect(() => {
        if (value && !options.find(o => o.value === value)) {
            // In a real app we might want to fetch the name, 
            // but for now we'll just display the value or try to search it.
            // Ideally we should have a prop for initialLabel.
            // For simplicity, we just use value as label or wait for search.
            setOptions(prev => [...prev, { label: value, value }]);
        }
    }, [value]);

    useEffect(() => {
        if (!open) return;

        const fetchOptions = async () => {
            setLoading(true);
            try {
                // Call standard Frappe search
                // backend usually exposes: frappe.desk.search.search_link
                // But we can use our generic list API effectively.
                const resp = await frappe.call({
                    method: "frappe.desk.search.search_link",
                    args: {
                        doctype: doctype,
                        txt: debouncedSearch,
                        page_length: 20
                    }
                }) as any;

                if (resp.message) {
                    // response format varies, typically [{value: 'ID', description: '...'}, ...]
                    // or sometimes just strings.
                    // frappe.desk.search.search_link returns: 
                    // [{value: "Option 1", description: "Desc"}, ...]
                    const results = resp.message.map((item: any) => ({
                        value: item.value,
                        label: item.value // Link fields usually use Name as value and label
                    }));
                    setOptions(results);
                }
            } catch (error) {
                console.error("Failed to fetch link options", error);
            } finally {
                setLoading(false);
            }
        };

        fetchOptions();
    }, [open, debouncedSearch, doctype]);


    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className={cn("w-full justify-between bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-zinc-800", className)}
                >
                    {value
                        ? options.find((option) => option.value === value)?.label || value
                        : placeholder}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0 border-white/10 bg-zinc-900/95 backdrop-blur-xl">
                <Command className="bg-transparent text-zinc-300">
                    <div className="flex items-center border-b border-zinc-800 px-3" cmdk-input-wrapper="">
                        <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                        <input
                            className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-zinc-500 disabled:cursor-not-allowed disabled:opacity-50"
                            placeholder={`Search ${doctype}...`}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <CommandList>
                        {loading && <div className="p-4 text-center text-xs text-zinc-500"><Loader2 className="w-4 h-4 animate-spin mx-auto" /></div>}
                        {!loading && options.length === 0 && <CommandEmpty>No results found.</CommandEmpty>}
                        <CommandGroup>
                            {options.map((option) => (
                                <CommandItem
                                    key={option.value}
                                    value={option.value}
                                    onSelect={(currentValue) => {
                                        onChange(currentValue === value ? "" : currentValue);
                                        setOpen(false);
                                    }}
                                    className="text-zinc-400 data-[selected=true]:bg-zinc-800 data-[selected=true]:text-zinc-50"
                                >
                                    <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            value === option.value ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                    {option.label}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
