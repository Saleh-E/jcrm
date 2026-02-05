"use client";

/**
 * ViewControls Component
 * 
 * Includes Saved Views Manager (Tabs, Switcher, Save/Delete/Pin).
 * This guarantees:
 * 1. Visibility (z-index 9999 over everything)
 * 2. Premium Styling (Custom CSS, no native select)
 * 3. Consistent UX
 */



import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useDocType, DocField } from '@/hooks/use-doctype';
import { frappe } from '@/lib/api/client';
import { useRouter } from 'next/navigation';
import DataImportWizard from '@/components/data-import';
import Filter from '@/components/filter';
import { toast } from 'sonner';
import { ColumnConfig } from '@/components/data-table';

// ==========================================
// Types
// ==========================================

interface ViewSettings {
    name: string;
    label: string;
    columns: any; // JSON string or object
    filters: any; // JSON string or object
    sort_field?: string;
    sort_order?: string;
    pinned?: number;
    user?: string;
    public?: number;
    is_standard?: number;
}

interface QuickFilter {
    fieldname: string;
    label: string;
    options?: string[];
}

interface ViewControlsProps {
    doctype: string;
    filterOptions?: {
        statuses?: string[];
        owners?: string[];
        sources?: string[];
        territories?: string[];
        industries?: string[];
        genders?: string[];
        salutations?: string[];
    };
    onFiltersChange?: (filters: Record<string, unknown>) => void;
    onRefresh?: () => void;
    isLoading?: boolean;
    columns?: { key: string; label: string; visible?: boolean }[];
    allowedViews?: ('list' | 'kanban')[];
    onViewChange?: (view: 'list' | 'kanban') => void;
    // New Props for Actions
    onSortChange?: (field: string) => void;
    onColumnsChange?: (columnKey: string | Record<string, boolean> | Record<string, ColumnConfig>) => void;
    currentSortField?: string;
    currentSortOrder?: 'asc' | 'desc';
    columnConfig?: Record<string, ColumnConfig>;
}

// ==========================================
// Dialog Component (Simple Portal)
// ==========================================
function Dialog({
    isOpen,
    onClose,
    title,
    children,
    footer
}: {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    footer?: React.ReactNode
}) {
    if (!isOpen) return null;
    return (
        <Portal>
            <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
                <div className="bg-gray-900 border border-white/10 rounded-xl shadow-2xl w-full max-w-md m-4 scale-100 animate-in fade-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                        <h3 className="font-medium text-white">{title}</h3>
                        <button onClick={onClose} className="text-white/50 hover:text-white"><XIcon /></button>
                    </div>
                    <div className="p-4">{children}</div>
                    {footer && <div className="px-4 py-3 bg-white/5 border-t border-white/10 flex justify-end gap-2">{footer}</div>}
                </div>
            </div>
        </Portal>
    );
}

// ==========================================
// SVGs
// ==========================================
const RefreshIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" /></svg>
);
const FilterIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" /></svg>
);
const ColumnsIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2" /><line x1="12" x2="12" y1="3" y2="21" /></svg>
);
const MoreIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></svg>
);
const ListIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" x2="21" y1="6" y2="6" /><line x1="8" x2="21" y1="12" y2="12" /><line x1="8" x2="21" y1="18" y2="18" /><line x1="3" x2="3.01" y1="6" y2="6" /><line x1="3" x2="3.01" y1="12" y2="12" /><line x1="3" x2="3.01" y1="18" y2="18" /></svg>
);
const GridIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" /></svg>
);
const SortIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 16 4 4 4-4" /><path d="M7 20V4" /><path d="m21 8-4-4-4 4" /><path d="M17 4v16" /></svg>
);
const ChevronDown = () => (
    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
);
const DownloadIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" /></svg>
);
const UploadIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" /></svg>
);
const SettingsIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.74v-.47a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></svg>
);
const XIcon = () => (
    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
);
const PinIcon = ({ filled }: { filled?: boolean }) => (
    <svg className={`w-3.5 h-3.5 ${filled ? 'fill-current' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="17" x2="12" y2="22" /><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z" /></svg>
);
const SaveIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" /><polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" /></svg>
);
const TrashIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
);
const EditIcon = () => (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
);

// ==========================================
// Portal System
// ==========================================

function Portal({ children }: { children: React.ReactNode }) {
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
        return () => setMounted(false);
    }, []);
    if (!mounted) return null;
    return createPortal(children, document.body);
}

function Dropdown({
    trigger,
    children,
    header,
    width = 200
}: {
    trigger: (isOpen: boolean) => React.ReactNode;
    children: React.ReactNode;
    header?: React.ReactNode;
    width?: number;
}) {
    const [isOpen, setIsOpen] = useState(false);
    const buttonRef = useRef<HTMLDivElement>(null);
    const [position, setPosition] = useState({ top: 0, left: 0 });

    const toggleOpen = () => {
        if (!isOpen && buttonRef.current) {
            const rect = buttonRef.current.getBoundingClientRect();
            // Calculate best position
            const spaceRight = window.innerWidth - rect.left;
            let left = rect.left;

            // If not enough space on right, align to right edge of button
            if (spaceRight < width) {
                left = rect.right - width;
            }

            setPosition({
                top: rect.bottom + 6,
                left: Math.max(10, left) // padding from screen edge
            });
        }
        setIsOpen(!isOpen);
    };

    // Update position on scroll/resize
    useEffect(() => {
        if (isOpen) {
            const handleUpdate = () => {
                if (buttonRef.current) {
                    const rect = buttonRef.current.getBoundingClientRect();
                    const spaceRight = window.innerWidth - rect.left;
                    let left = rect.left;
                    if (spaceRight < width) {
                        left = rect.right - width;
                    }
                    setPosition({
                        top: rect.bottom + 6,
                        left: Math.max(10, left)
                    });
                }
            };
            window.addEventListener('scroll', handleUpdate, true);
            window.addEventListener('resize', handleUpdate);
            return () => {
                window.removeEventListener('scroll', handleUpdate, true);
                window.removeEventListener('resize', handleUpdate);
            };
        }
    }, [isOpen, width]);

    return (
        <div ref={buttonRef} onClick={toggleOpen}>
            {trigger(isOpen)}

            {isOpen && (
                <Portal>
                    <div
                        className="fixed inset-0 z-[9998] bg-transparent"
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(false);
                        }}
                    />
                    <div
                        className="fixed z-[9999] bg-gray-900 border border-white/10 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
                        style={{
                            top: `${position.top}px`,
                            left: `${position.left}px`,
                            width: `${width}px`
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {header && (
                            <div className="px-3 py-2 border-b border-white/10 bg-white/5">
                                {header}
                            </div>
                        )}
                        <div className="max-h-[300px] overflow-y-auto">
                            {children}
                        </div>
                    </div>
                </Portal>
            )}
        </div>
    );
}

// ==========================================
// Filter Field Component (Portalized)
// ==========================================

function QuickFilterField({
    filter,
    onApply
}: {
    filter: QuickFilter;
    onApply: (fieldname: string, value: string) => void;
}) {
    const [value, setValue] = useState('');
    const options = filter.options || [];

    const handleSelect = (val: string) => {
        console.log('[QuickFilterField] Selected:', filter.fieldname, val);
        setValue(val);
        onApply(filter.fieldname, val);
    };

    return (
        <Dropdown
            width={220}
            trigger={(isOpen) => (
                <button
                    type="button"
                    className={`
                        h-9 px-3 flex items-center gap-2 rounded-lg border text-sm transition-all
                        ${value
                            ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
                            : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10'
                        }
                    `}
                >
                    <span className="truncate max-w-[100px]">{value || filter.label}</span>
                    <span className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
                        <ChevronDown />
                    </span>
                    {value && (
                        <span
                            onClick={(e) => {
                                e.stopPropagation();
                                handleSelect('');
                            }}
                            className="ml-1 p-0.5 rounded-full hover:bg-white/20"
                        >
                            <XIcon />
                        </span>
                    )}
                </button>
            )}
        >
            <div className="p-1">
                <button
                    onClick={() => handleSelect('')}
                    className="w-full text-left px-3 py-2 text-sm text-white/50 hover:bg-white/10 hover:text-white rounded-md"
                >
                    All {filter.label}
                </button>
                {options.map(opt => (
                    <button
                        key={opt}
                        onClick={() => handleSelect(opt)}
                        className={`
                            w-full text-left px-3 py-2 text-sm rounded-md transition-colors
                            ${value === opt
                                ? 'bg-indigo-600 text-white'
                                : 'text-white/80 hover:bg-white/10 hover:text-white'
                            }
                        `}
                    >
                        {opt}
                    </button>
                ))}
            </div>
        </Dropdown>
    );
}


// ==========================================
// Views Tabs Component (Pinned Views)
// ==========================================
function ViewsTabs({
    views,
    currentViewId,
    onSelect,
    isDirty
}: {
    views: ViewSettings[];
    currentViewId: string;
    onSelect: (id: string) => void;
    isDirty: boolean;
}) {
    return (
        <div className="flex items-center gap-1 px-4 pt-4 pb-0 overflow-x-auto hide-scrollbar">
            {/* Default View Tab */}
            <button
                onClick={() => onSelect('')}
                className={`
                    px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors whitespace-nowrap
                    ${!currentViewId
                        ? 'border-indigo-500 text-white bg-white/5'
                        : 'border-transparent text-zinc-400 hover:text-white hover:bg-white/5'
                    }
                `}
            >
                All {isDirty && !currentViewId ? '*' : ''}
            </button>

            {views.map(view => (
                <button
                    key={view.name}
                    onClick={() => onSelect(view.name)}
                    className={`
                        px-4 py-2 text-sm font-medium rounded-t-lg border-b-2 transition-colors whitespace-nowrap flex items-center gap-2
                        ${currentViewId === view.name
                            ? 'border-indigo-500 text-white bg-white/5'
                            : 'border-transparent text-zinc-400 hover:text-white hover:bg-white/5'
                        }
                    `}
                >
                    {view.label}
                    {isDirty && currentViewId === view.name && <span className="text-indigo-400">*</span>}
                </button>
            ))}
        </div>
    );
}

// ==========================================
// Main ViewControls
// ==========================================

export default function ViewControls({
    doctype,
    filterOptions = {},
    onFiltersChange,
    onRefresh,
    isLoading = false,
    columns = [],
    allowedViews = ['list', 'kanban'],
    onViewChange,
    onSortChange,
    onColumnsChange,
    currentSortField,
    currentSortOrder = 'desc',
    columnConfig
}: ViewControlsProps) {
    const { fields, meta } = useDocType(doctype);
    const router = useRouter();
    const [showExportDialog, setShowExportDialog] = useState(false);
    const [showDataImport, setShowDataImport] = useState(false);
    const [exportType, setExportType] = useState<'Excel' | 'CSV'>('Excel');

    const [currentView, setCurrentView] = useState<'list' | 'kanban'>('list');
    const [activeFilters, setActiveFilters] = useState<Record<string, unknown>>({});

    // Saved Views State
    const [savedViews, setSavedViews] = useState<ViewSettings[]>([]);
    const [currentViewId, setCurrentViewId] = useState<string>(''); // '' = Default/Unsaved
    const [isDirty, setIsDirty] = useState(false);
    const [showSaveViewDialog, setShowSaveViewDialog] = useState(false);
    const [viewNameInput, setViewNameInput] = useState('');
    const [isPinnedInput, setIsPinnedInput] = useState(false);
    const [isGlobalInput, setIsGlobalInput] = useState(false);

    // Fetch views on mount and auto-select default
    useEffect(() => {
        const fetchViews = async () => {
            try {
                const res = await frappe.call({
                    method: 'jcrm.api.views.get_views',
                    args: { doctype }
                }) as any;
                console.log("[ViewControls] Fetched views:", res);
                if (res && Array.isArray(res)) {
                    console.log("[ViewControls] Setting savedViews to:", res);
                    setSavedViews(res);

                    // Auto-select default view on first load (if no view currently selected)
                    if (!currentViewId && res.length > 0) {
                        // Prefer pinned view, then first view
                        const pinnedView = res.find((v: ViewSettings) => v.pinned === 1);
                        const defaultViewId = pinnedView?.name || res[0]?.name;
                        if (defaultViewId) {
                            console.log("[ViewControls] Auto-selecting default view:", defaultViewId);
                            // We'll trigger handleSelectView after render via a separate effect
                            setCurrentViewId(defaultViewId);
                        }
                    }
                }
            } catch (e) {
                console.error("Failed to load views", e);
            }
        };
        fetchViews();
    }, [doctype]); // Note: currentViewId intentionally not in deps to only run on mount

    // Check Dirty State
    useEffect(() => {
        if (!currentViewId) {
            // If on default view, check if any filters are applied
            setIsDirty(Object.keys(activeFilters).length > 0);
            return;
        }

        const view = savedViews.find(v => v.name === currentViewId);
        if (!view) return;

        // Compare filters (Deep comparison simplified)
        // Note: Sort and Columns should also be compared in a real app
        const savedFilters = typeof view.filters === 'string' ? JSON.parse(view.filters) : view.filters;
        const currentFiltersJson = JSON.stringify(activeFilters);
        const savedFiltersJson = JSON.stringify(savedFilters);

        // Also compare columns if possible, but for now just filters
        setIsDirty(JSON.stringify(activeFilters) !== JSON.stringify(savedFilters));

    }, [activeFilters, currentViewId, savedViews]);

    // Apply view settings when currentViewId changes (including auto-select on mount)
    const [hasAppliedInitialView, setHasAppliedInitialView] = useState(false);
    useEffect(() => {
        if (currentViewId && savedViews.length > 0 && !hasAppliedInitialView) {
            const view = savedViews.find(v => v.name === currentViewId);
            if (view) {
                console.log("[ViewControls] Applying initial view settings:", view.label);

                // Restore filters
                try {
                    const savedFilters = typeof view.filters === 'string' ? JSON.parse(view.filters) : (view.filters || {});
                    setActiveFilters(savedFilters);
                    onFiltersChange?.(savedFilters);
                } catch (e) {
                    console.error("Failed to parse saved filters", e);
                }

                // Restore columns
                if (view.columns) {
                    try {
                        const savedColumns = typeof view.columns === 'string' ? JSON.parse(view.columns) : view.columns;
                        if (Array.isArray(savedColumns)) {
                            const colMap: Record<string, boolean> = {};
                            savedColumns.forEach((c: any) => {
                                if (c.key) colMap[c.key] = c.visible !== false;
                            });
                            onColumnsChange?.(colMap);
                        } else if (typeof savedColumns === 'object') {
                            onColumnsChange?.(savedColumns);
                        }
                    } catch (e) {
                        console.error("Failed to parse saved columns", e);
                    }
                }

                // Restore Sort
                if (view.sort_field && onSortChange && view.sort_field !== currentSortField) {
                    onSortChange(view.sort_field);
                }

                setHasAppliedInitialView(true);
            }
        }
    }, [currentViewId, savedViews, hasAppliedInitialView, onFiltersChange, onColumnsChange, onSortChange, currentSortField]);

    // Derived lists
    const pinnedViews = useMemo(() => savedViews.filter(v => v.pinned), [savedViews]);
    const otherViews = useMemo(() => savedViews.filter(v => !v.pinned), [savedViews]);

    // API Handlers
    const handleSaveView = async () => {
        if (!viewNameInput.trim()) {
            toast.error("Please enter a view name");
            return;
        }
        try {
            const res = await frappe.call({
                method: 'jcrm.api.views.save_view',
                args: {
                    doctype,
                    view_name: viewNameInput,
                    columns: JSON.stringify(columnConfig || columns), // Save full config if available, else fallback to columns array
                    filters: JSON.stringify(activeFilters),
                    sort_field: currentSortField || 'modified',
                    sort_order: currentSortOrder,
                    is_global: isGlobalInput ? 1 : 0,
                    is_pinned: isPinnedInput ? 1 : 0
                }
            }) as any;

            toast.success("View saved successfully");
            setShowSaveViewDialog(false);

            // Reload views
            const viewsRes = await frappe.call({
                method: 'jcrm.api.views.get_views',
                args: { doctype }
            }) as any;
            console.log("[ViewControls] After save, fetched views:", viewsRes);
            if (viewsRes) {
                setSavedViews(viewsRes);
                // Switch to new view
                if (res && res.name) {
                    setCurrentViewId(res.name);
                }
            }
            setIsDirty(false);

        } catch (e) {
            console.error(e);
            toast.error("Failed to save view");
        }
    };

    const handleDeleteView = async (name: string) => {
        if (!confirm("Are you sure you want to delete this view?")) return;

        try {
            await frappe.call({
                method: 'jcrm.api.views.delete_view',
                args: { name }
            });
            toast.success("View deleted");
            setSavedViews(prev => prev.filter(v => v.name !== name));
            if (currentViewId === name) {
                setCurrentViewId('');
            }
        } catch (e) {
            toast.error("Failed to delete view");
        }
    };

    const handlePinToggle = async (view: ViewSettings) => {
        try {
            const newPinnedState = view.pinned ? 0 : 1;
            await frappe.call({
                method: 'jcrm.api.views.pin_view',
                args: { name: view.name, pinned: newPinnedState }
            });
            // Optimistic update
            setSavedViews(prev => prev.map(v => v.name === view.name ? { ...v, pinned: newPinnedState } : v));
        } catch (e) {
            toast.error("Failed to update pin");
        }
    };

    const handleSelectView = (viewId: string) => {
        if (!viewId) {
            setCurrentViewId('');
            setActiveFilters({});
            onFiltersChange?.({});
            return;
        }

        const view = savedViews.find(v => v.name === viewId);
        if (view) {
            setCurrentViewId(viewId);

            // Restore filters
            const savedFilters = typeof view.filters === 'string' ? JSON.parse(view.filters) : view.filters;
            setActiveFilters(savedFilters);
            onFiltersChange?.(savedFilters);

            // Restore columns
            if (view.columns) {
                try {
                    const savedColumns = typeof view.columns === 'string' ? JSON.parse(view.columns) : view.columns;

                    // Handle both old array format (visibility only) and new object format (full config)
                    if (Array.isArray(savedColumns)) {
                        const colMap: Record<string, boolean> = {};
                        savedColumns.forEach((c: any) => {
                            if (c.key) colMap[c.key] = c.visible !== false;
                        });
                        onColumnsChange?.(colMap);
                    } else if (typeof savedColumns === 'object') {
                        // New format: Record<string, ColumnConfig>
                        onColumnsChange?.(savedColumns);
                    }
                } catch (e) {
                    console.error("Failed to parse saved columns", e);
                }
            }

            // Restore Sort
            if (view.sort_field && onSortChange) {
                // We only support toggling field for now, so we can't easily force order if the parent doesn't support 'set sort'.
                // But at least we set the field.
                if (view.sort_field !== currentSortField) {
                    onSortChange(view.sort_field);
                }
            }
        }
    };
    const quickFilterList: QuickFilter[] = [
        { fieldname: 'status', label: 'Status', options: filterOptions.statuses || [] },
        { fieldname: 'lead_owner', label: 'Owner', options: filterOptions.owners || [] },
        { fieldname: 'source', label: 'Source', options: filterOptions.sources || [] },
        { fieldname: 'territory', label: 'Territory', options: filterOptions.territories || [] },
    ];

    const applyQuickFilter = useCallback((fieldname: string, value: string) => {
        console.log('[ViewControls] Applying filter:', fieldname, value);
        const newFilters = { ...activeFilters };
        if (value) {
            newFilters[fieldname] = value;
        } else {
            delete newFilters[fieldname];
        }
        setActiveFilters(newFilters);
        onFiltersChange?.(newFilters);
    }, [activeFilters, onFiltersChange]);

    const handleViewChange = (view: 'list' | 'kanban') => {
        setCurrentView(view);
        onViewChange?.(view);
    };

    // Merge passed columns with DocType fields for the switcher
    // defaultColumns are those passed from page (likely hardcoded custom ones) + dynamic ones
    // We want to show ALL fields in the switcher.

    // Sort logic
    const sortOptions = ['Modified', 'Name', ...(meta?.sort_field ? [meta.sort_field] : []), 'Creation'];

    useEffect(() => {
        console.log("ViewControls mounted for", doctype, "Fields:", fields?.length);
        // Ensure wizard starts closed
        setShowDataImport(false);
    }, [doctype]); // Removed 'fields' dependency to avoid re-triggering logic unnecessarily


    const handleImport = () => {
        // Open Data Import Wizard
        setShowDataImport(true);
    };

    const handleExport = async () => {
        // Construct Export URL
        // Use visible columns if available, otherwise all fields
        let exportFieldsList = fields.map(f => f.fieldname);

        if (columns && columns.length > 0) {
            // Filter for visible columns
            const visibleKeys = columns
                .filter(c => c.visible !== false)
                .map(c => c.key);

            // We might want to ensure we only export real fields, not custom render columns if they don't map to fields?
            // But usually key == fieldname.
            if (visibleKeys.length > 0) {
                exportFieldsList = visibleKeys;
            }
        }

        const fieldsParam = JSON.stringify(exportFieldsList);
        const filtersParam = JSON.stringify(activeFilters);

        const queryParams = new URLSearchParams({
            file_format_type: exportType,
            title: doctype,
            doctype: doctype,
            fields: fieldsParam,
            filters: filtersParam,
            view: 'Report',
            cmd: 'frappe.desk.reportview.export_query'
        });

        const url = `${window.location.origin}/api/method/frappe.desk.reportview.export_query?${queryParams.toString()}`;
        window.open(url, '_blank');
        setShowExportDialog(false);
    };

    const handleCustomize = () => {
        window.location.href = `/app/customize-form?doctype=${doctype}`;
    };

    return (
        <>
            {/* Pinned Views Tabs */}
            <ViewsTabs
                views={pinnedViews}
                currentViewId={currentViewId}
                onSelect={handleSelectView}
                isDirty={isDirty}
            />

            <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-t border-white/10 bg-white/[0.02]">
                {/* LEFT: Filters */}
                <div className="flex items-center gap-2 flex-1 overflow-x-auto pb-1 hide-scrollbar">
                    {quickFilterList.map(filter => (
                        <QuickFilterField
                            key={filter.fieldname}
                            filter={filter}
                            onApply={applyQuickFilter}
                        />
                    ))}
                </div>

                <div className="h-6 w-px bg-white/10 flex-shrink-0" />

                {/* RIGHT: Actions */}
                <div className="flex items-center gap-1 flex-shrink-0">

                    {/* Refresh */}
                    <button
                        type="button"
                        className="p-2 rounded-lg hover:bg-white/10 text-white/70 hover:text-white transition-colors"
                        onClick={() => onRefresh?.()}
                        disabled={isLoading}
                        title="Refresh"
                    >
                        <div className={isLoading ? 'animate-spin' : ''}>
                            <RefreshIcon />
                        </div>
                    </button>

                    {/* Filters */}
                    <Filter
                        doctype={doctype}
                        filters={activeFilters}
                        onChange={(newFilters) => {
                            setActiveFilters(newFilters);
                            onFiltersChange?.(newFilters);
                        }}
                        preloadedOptions={{
                            status: filterOptions.statuses || [],
                            lead_owner: filterOptions.owners || [],
                            source: filterOptions.sources || [],
                            territory: filterOptions.territories || [],
                            industry: filterOptions.industries || [],
                            gender: filterOptions.genders || [],
                            salutation: filterOptions.salutations || []
                        }}
                    />

                    {/* Sort */}
                    <Dropdown
                        width={200}
                        trigger={(isOpen) => (
                            <button className={`p-2 rounded-lg transition-colors ${isOpen ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/10'}`}>
                                <SortIcon />
                            </button>
                        )}
                    >
                        <div className="py-1">
                            <div className="px-3 py-2 text-xs font-semibold text-white/40 uppercase tracking-wider">Sort By</div>
                            {['modified', 'creation', 'name', 'status'].map(opt => (
                                <button
                                    key={opt}
                                    onClick={() => {
                                        onSortChange?.(opt);
                                    }}
                                    className={`w-full text-left px-4 py-2 text-sm hover:bg-white/10 flex items-center justify-between group
                                    ${currentSortField === opt ? 'text-indigo-400 bg-indigo-500/10' : 'text-white/80'}
                                `}
                                >
                                    <span className="capitalize">{opt}</span>
                                </button>
                            ))}
                        </div>
                    </Dropdown>

                    {/* Columns */}
                    <Dropdown
                        width={280}
                        header={<div className="text-xs font-semibold text-white/40 uppercase tracking-wider">Visible Columns</div>}
                        trigger={(isOpen) => (
                            <button className={`p-2 rounded-lg transition-colors ${isOpen ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/10'}`}>
                                <ColumnsIcon />
                            </button>
                        )}
                    >
                        <div className="p-1 max-h-[400px]">
                            {/* Combine props columns + fields form meta */}
                            {fields.length > 0 ? fields.map((field: DocField) => {
                                const isVisible = columns.find(c => c.key === field.fieldname)?.visible !== false;
                                // We check if it is explicitly passed in columns array, if so use its visibility, if not defaults to false (hidden by default in page logic if not in initial list? Or we add it?)
                                // Actually page.columns only has the 'standard' ones initially.
                                // We want to be able to TOGGLE any field.
                                // Logic: If onColumnsChange is called with a fieldname not in 'columns', page.tsx should ADD it to columns.
                                // So we rely on onColumnsChange handling it.

                                // Check visibility from columnConfig (the source of truth)
                                // Default to true if the column is in the standard columns list, false otherwise
                                const colDef = columns.find(c => c.key === field.fieldname);
                                const isInStandardColumns = !!colDef;
                                const configVisible = columnConfig?.[field.fieldname]?.visible;
                                // If config exists, use it; otherwise default to true for standard columns
                                const checked = configVisible !== undefined ? configVisible : isInStandardColumns;

                                return (
                                    <label key={field.fieldname} className="flex items-center gap-3 px-3 py-2 hover:bg-white/5 rounded-md cursor-pointer group">
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => onColumnsChange?.(field.fieldname)}
                                            className="rounded border-white/20 bg-white/5 text-indigo-500 focus:ring-0 focus:ring-offset-0"
                                        />
                                        <span className="text-sm text-white/80 group-hover:text-white truncate">{field.label} ({field.fieldname})</span>
                                    </label>
                                );
                            }) : (
                                <div className="p-4 text-center text-sm text-white/40">Loading fields...</div>
                            )}
                        </div>
                    </Dropdown>

                    {/* View Switcher */}
                    {allowedViews.length > 1 && (
                        <div className="flex items-center mx-1 bg-white/5 rounded-lg p-0.5 border border-white/10">
                            <button
                                onClick={() => handleViewChange('list')}
                                className={`p-1.5 rounded-md transition-all ${currentView === 'list' ? 'bg-indigo-600 text-white shadow-sm' : 'text-white/50 hover:text-white'}`}
                                title="List View"
                            >
                                <ListIcon />
                            </button>
                            <button
                                onClick={() => handleViewChange('kanban')}
                                className={`p-1.5 rounded-md transition-all ${currentView === 'kanban' ? 'bg-indigo-600 text-white shadow-sm' : 'text-white/50 hover:text-white'}`}
                                title="Kanban View"
                            >
                                <GridIcon />
                            </button>
                        </div>
                    )}

                    {/* More Menu */}
                    <Dropdown
                        width={180}
                        trigger={(isOpen) => (
                            <button className={`p-2 rounded-lg transition-colors ${isOpen ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/10'}`}>
                                <MoreIcon />
                            </button>
                        )}
                    >
                        <div className="py-1">
                            <button
                                className="w-full text-left px-4 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white flex items-center gap-2"
                                onClick={handleImport}
                            >
                                <UploadIcon /> Import
                            </button>
                            <button
                                className="w-full text-left px-4 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white flex items-center gap-2"
                                onClick={() => setShowExportDialog(true)}
                            >
                                <DownloadIcon /> Export
                            </button>
                            <div className="h-px bg-white/10 my-1" />
                            <button
                                className="w-full text-left px-4 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white flex items-center gap-2"
                                onClick={handleCustomize}
                            >
                                <SettingsIcon /> Customize
                            </button>
                        </div>
                    </Dropdown>

                </div>
            </div>

            {/* Saved Views Switcher & Actions */}
            <Dropdown
                width={240}
                header={<div className="text-xs font-semibold text-white/40 uppercase tracking-wider">My Views</div>}
                trigger={(isOpen) => (
                    <button
                        className={`
                                    h-9 px-3 flex items-center gap-2 rounded-lg border text-sm transition-all
                                    ${currentViewId
                                ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
                                : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10'
                            }
                                `}
                    >
                        <span className="max-w-[100px] truncate">
                            {currentViewId
                                ? savedViews.find(v => v.name === currentViewId)?.label
                                : 'Unsaved View'
                            }
                        </span>
                        {isDirty && <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />}
                        <ChevronDown />
                    </button>
                )}
            >
                <div className="p-1">
                    {/* Save Actions */}
                    <div className="p-1 mb-2 border-b border-white/10">
                        <button
                            onClick={() => { setShowSaveViewDialog(true); setViewNameInput(currentViewId ? (savedViews.find(v => v.name === currentViewId)?.label || '') : ''); setIsPinnedInput(false); }}
                            className="w-full text-left px-3 py-2 text-sm text-indigo-400 hover:bg-indigo-500/10 rounded-md flex items-center gap-2 font-medium"
                        >
                            <SaveIcon /> {currentViewId ? 'Update / Save As...' : 'Save New View'}
                        </button>
                    </div>

                    {/* Other Views List */}
                    <div className="max-h-[200px] overflow-y-auto">
                        <div className="px-2 py-1 text-xs text-white/40 uppercase">All Views</div>
                        {/* Default View Option - Always visible */}
                        <button
                            onClick={() => handleSelectView('')}
                            className={`w-full text-left px-3 py-2 text-sm rounded-md flex items-center justify-between transition-colors ${!currentViewId
                                    ? 'text-indigo-300 bg-indigo-500/20'
                                    : 'text-white/60 hover:bg-white/10'
                                }`}
                        >
                            <span>⬚ Default (Reset)</span>
                        </button>
                        {otherViews.map(view => (
                            <div key={view.name} className="group relative list-none">
                                <button
                                    onClick={() => handleSelectView(view.name)}
                                    className={`
                                                w-full text-left px-3 py-2 text-sm rounded-md transition-colors flex items-center justify-between
                                                ${currentViewId === view.name
                                            ? 'bg-indigo-600 text-white'
                                            : 'text-white/80 hover:bg-white/10'
                                        }
                                            `}
                                >
                                    <span>{view.label}</span>
                                    {view.public === 1 && <span className="text-[10px] bg-white/20 px-1 rounded text-white/70">GLOBAL</span>}
                                </button>

                                {/* Hover Actions */}
                                <div className="absolute right-1 top-1/2 -translate-y-1/2 hidden group-hover:flex items-center gap-1 bg-gray-900 border border-white/10 rounded p-0.5 shadow-lg">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handlePinToggle(view); }}
                                        className={`p-1 rounded hover:bg-white/20 ${view.pinned ? 'text-indigo-400' : 'text-zinc-500'}`}
                                        title={view.pinned ? "Unpin" : "Pin"}
                                    >
                                        <PinIcon filled={!!view.pinned} />
                                    </button>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleDeleteView(view.name); }}
                                        className="p-1 rounded hover:bg-white/20 text-red-400 hover:text-red-300"
                                        title="Delete"
                                    >
                                        <TrashIcon />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </Dropdown>

            <div className="h-6 w-px bg-white/10 flex-shrink-0" />

            <Dialog
                isOpen={showSaveViewDialog}
                onClose={() => setShowSaveViewDialog(false)}
                title="Save View"
                footer={
                    <>
                        <button
                            onClick={() => setShowSaveViewDialog(false)}
                            className="px-3 py-1.5 rounded-lg text-sm text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSaveView}
                            className="px-3 py-1.5 rounded-lg text-sm bg-indigo-600 hover:bg-indigo-500 text-white transition-colors font-medium flex items-center gap-2"
                        >
                            <SaveIcon /> Save View
                        </button>
                    </>
                }
            >
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm text-white/60 mb-1">View Name</label>
                        <input
                            type="text"
                            value={viewNameInput}
                            onChange={(e) => setViewNameInput(e.target.value)}
                            placeholder="e.g. High Value Leads"
                            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            autoFocus
                        />
                    </div>
                    <div className="flex items-center gap-4">
                        <label className="flex items-center gap-2 text-sm text-white/80 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={isPinnedInput}
                                onChange={(e) => setIsPinnedInput(e.target.checked)}
                                className="rounded border-white/20 bg-white/5 text-indigo-500"
                            />
                            Pin this view
                        </label>
                        {/* Only show Global option if user has permission - simplified logic for now */}
                        <label className="flex items-center gap-2 text-sm text-white/80 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={isGlobalInput}
                                onChange={(e) => setIsGlobalInput(e.target.checked)}
                                className="rounded border-white/20 bg-white/5 text-indigo-500"
                            />
                            Make Global (Public)
                        </label>
                    </div>
                </div>
            </Dialog>

            <Dialog
                isOpen={showExportDialog}
                onClose={() => setShowExportDialog(false)}
                title="Export Data"
                footer={
                    <>
                        <button
                            onClick={() => setShowExportDialog(false)}
                            className="px-3 py-1.5 rounded-lg text-sm text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleExport}
                            className="px-3 py-1.5 rounded-lg text-sm bg-indigo-600 hover:bg-indigo-500 text-white transition-colors font-medium"
                        >
                            Export
                        </button>
                    </>
                }
            >
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm text-white/60 mb-1">Format</label>
                        <select
                            value={exportType}
                            onChange={(e) => setExportType(e.target.value as 'Excel' | 'CSV')}
                            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                            <option value="Excel" className="bg-gray-900">Excel</option>
                            <option value="CSV" className="bg-gray-900">CSV</option>
                        </select>
                    </div>
                    <p className="text-xs text-white/40">
                        Export will include all fields for {Object.keys(activeFilters).length > 0 ? 'filtered' : 'all'} records.
                    </p>
                </div>
            </Dialog>

            {showDataImport && (
                <DataImportWizard
                    open={showDataImport}
                    onOpenChange={setShowDataImport}
                    doctype={doctype}
                    onSuccess={() => {
                        onRefresh?.();
                        setShowDataImport(false);
                    }}
                />
            )}
        </>
    );
}
