"use client";

import { useState, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { frappe } from "@/lib/api/client";
import { DataTable, Column, ColumnConfig } from "@/components/data-table";
import { LeadModal } from "@/components/modals/lead-modal";
import { LeadDetailPanel } from "@/components/detail-panel/lead-detail";
import { ViewControls } from "@/components/views";
import { useDocType } from "@/hooks/use-doctype";
// Indoor Icons
const Users = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
);
const Plus = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="M12 5v14" /></svg>
);
const Phone = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
);
const Mail = ({ className }: { className?: string }) => ( // Kept for future use if needed, though removed from import list
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>
);
const Building2 = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" /><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" /><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" /><path d="M10 6h4" /><path d="M10 10h4" /><path d="M10 14h4" /><path d="M10 18h4" /></svg>
);
const UserCircle = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><circle cx="12" cy="10" r="3" /><path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" /></svg>
);

interface Lead {
    name: string;
    lead_name: string;
    salutation: string;
    first_name: string;
    middle_name: string;
    last_name: string;
    gender: string;
    email: string;
    mobile_no: string;
    phone: string;
    organization: string;
    website: string;
    territory: string;
    industry: string;
    job_title: string;
    source: string;
    lead_owner: string;
    status: string;
    no_of_employees: string;
    annual_revenue: number;
    image: string;
    converted: number;
    sla: string;
    sla_status: string;
    creation: string;
    modified: string;
}

interface LeadsResponse {
    leads: Lead[];
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
    options: {
        statuses: string[];
        sources: string[];
        owners: string[];
        industries: string[];
        territories: string[];
        genders: string[];
        salutations: string[];
        no_of_employees: string[];
    };
}

export default function LeadsPage() {
    const queryClient = useQueryClient();
    const [page, setPage] = useState(1);
    const [pageSize] = useState(20);
    const [sortField, setSortField] = useState("modified");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [search, setSearch] = useState("");
    const [quickFilters, setQuickFilters] = useState<Record<string, unknown>>({});
    const [viewType, setViewType] = useState<"list" | "kanban">("list");

    // Modal and Panel state
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
    const [showDetailPanel, setShowDetailPanel] = useState(false);

    // Metadata
    const { fields: metaFields } = useDocType("CRM Lead");

    // Column Config State (Width, Order, Visibility)
    const [columnConfig, setColumnConfig] = useState<Record<string, ColumnConfig>>({});

    // Fetch leads with filters
    const { data, isLoading, refetch, isError, error } = useQuery<LeadsResponse>({
        queryKey: ["leads", page, pageSize, sortField, sortOrder, search, quickFilters],
        queryFn: async () => {
            console.log("Fetching leads with filters:", quickFilters);
            const response = await frappe.call<LeadsResponse>({
                method: "jcrm.api.leads.get_leads",
                type: "GET",
                args: {
                    page,
                    page_size: pageSize,
                    sort_field: sortField,
                    sort_order: sortOrder,
                    search: search || undefined,
                    filters: Object.keys(quickFilters).length > 0 ? JSON.stringify(quickFilters) : undefined
                }
            });
            return response;
        },
        refetchInterval: 30000
    });

    // Update mutation
    const updateMutation = useMutation({
        mutationFn: async ({ name, field, value }: { name: string; field: string; value: string }) => {
            const response = await frappe.call<{ success: boolean }>({
                method: "jcrm.api.leads.update_lead_field",
                type: "GET",
                args: { name, field, value }
            });
            return response;
        },
        onSuccess: () => {
            refetch();
        }
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: async (names: string[]) => {
            const response = await frappe.call<{ success: boolean; deleted: number }>({
                method: "jcrm.api.leads.delete_leads",
                type: "GET",
                args: { names }
            });
            return response;
        },
        onSuccess: () => {
            refetch();
        }
    });

    // Column definitions
    const columns = useMemo(() => {
        const standardColumns: Column<Lead>[] = [
            {
                key: "lead_name",
                label: "Name",
                sortable: true,
                editable: true,
                type: "text",
                // width is now handled by config in DataTable, initial width here is fallback
                render: (row) => (
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xs font-bold">
                            {row.first_name?.[0] || "?"}
                        </div>
                        <div>
                            <p className="font-medium">{row.lead_name || `${row.first_name} ${row.last_name}`.trim()}</p>
                            {row.job_title && (
                                <p className="text-xs text-white/40">{row.job_title}</p>
                            )}
                        </div>
                    </div>
                )
            },
            {
                key: "organization",
                label: "Organization",
                sortable: true,
                editable: true,
                type: "text"
            },
            {
                key: "email",
                label: "Email",
                editable: true,
                type: "email"
            },
            {
                key: "mobile_no",
                label: "Phone",
                editable: true,
                type: "phone"
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                editable: true,
                type: "select",
                options: data?.options?.statuses || [],
                render: (row) => {
                    const colors: Record<string, string> = {
                        "New": "bg-blue-500/20 text-blue-400",
                        "Contacted": "bg-yellow-500/20 text-yellow-400",
                        "Qualified": "bg-green-500/20 text-green-400",
                        "Interested": "bg-purple-500/20 text-purple-400",
                        "Lost": "bg-red-500/20 text-red-400"
                    };
                    return (
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[row.status] || "bg-white/10"}`}>
                            {row.status}
                        </span>
                    );
                }
            },
            {
                key: "source",
                label: "Source",
                editable: true,
                type: "select",
                options: data?.options?.sources || []
            },
            {
                key: "lead_owner",
                label: "Owner",
                editable: true,
                type: "select",
                options: data?.options?.owners || [],
                render: (row) => (
                    <span className="text-white/60">{row.lead_owner?.split("@")[0] || "—"}</span>
                )
            },
            {
                key: "industry",
                label: "Industry",
                editable: true,
                type: "select",
                options: data?.options?.industries || []
            },
            {
                key: "territory",
                label: "Territory",
                editable: true,
                type: "select",
                options: data?.options?.territories || []
            }
        ];

        // Merge with dynamic fields
        const standardKeys = standardColumns.map(c => c.key);
        const dynamicColumns = (metaFields || [])
            .filter(f => !standardKeys.includes(f.fieldname))
            .map(f => ({
                key: f.fieldname,
                label: f.label,
                editable: !f.read_only,
                type: "text"
            } as Column<Lead>));

        // Note: we don't set 'visible' property here anymore, DataTable handles it via config
        return [...standardColumns, ...dynamicColumns];
    }, [data, metaFields]);

    const handleSortChange = (field: string) => {
        if (sortField === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortOrder('desc');
        }
    };

    const handleColumnsChange = (keyOrMap: string | Record<string, boolean> | Record<string, ColumnConfig>) => {
        setColumnConfig(prev => {
            const newConfig = { ...prev };

            if (typeof keyOrMap === 'string') {
                // Toggle visibility - if currently visible (true or undefined), make hidden; if hidden, make visible
                const currentlyVisible = prev[keyOrMap]?.visible !== false;
                newConfig[keyOrMap] = {
                    ...prev[keyOrMap],
                    visible: !currentlyVisible
                };
            } else {
                // Bulk update (could be just visibility map OR full config)
                Object.entries(keyOrMap).forEach(([key, val]) => {
                    if (typeof val === 'boolean') {
                        newConfig[key] = {
                            ...newConfig[key],
                            visible: val
                        };
                    } else {
                        // Full config object
                        newConfig[key] = val as ColumnConfig;
                    }
                });
            }
            return newConfig;
        });
    };

    const handleSort = useCallback((field: string, order: "asc" | "desc") => {
        setSortField(field);
        setSortOrder(order);
    }, []);

    const handleSearch = useCallback((value: string) => {
        setSearch(value);
        setPage(1);
    }, []);

    const handleRowUpdate = async (id: string, field: string, value: string): Promise<boolean> => {
        try {
            await updateMutation.mutateAsync({ name: id, field, value });
            return true;
        } catch (error) {
            console.error("Update failed:", error);
            return false;
        }
    };

    const handleRowsDelete = async (ids: string[]): Promise<boolean> => {
        try {
            await deleteMutation.mutateAsync(ids);
            return true;
        } catch (error) {
            console.error("Delete failed:", error);
            return false;
        }
    };

    const handleRowClick = (row: Lead) => {
        setSelectedLead(row);
        setShowDetailPanel(true);
    };

    const handleDetailPanelUpdate = async (name: string, field: string, value: string): Promise<boolean> => {
        const result = await handleRowUpdate(name, field, value);
        if (result && selectedLead?.name === name) {
            // Update local state
            setSelectedLead(prev => prev ? { ...prev, [field]: value } : null);
        }
        return result;
    };

    return (
        <div className="h-[calc(100vh-6rem)] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                        <Users className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-semibold">Leads</h1>
                        <p className="text-xs text-white/40">{data?.total || 0} total leads</p>
                    </div>
                </div>
                <button
                    onClick={() => setShowCreateModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 rounded-lg text-sm font-medium transition-all shadow-lg shadow-indigo-500/25"
                >
                    <Plus className="w-4 h-4" />
                    Add Lead
                </button>
            </div>

            {/* View Controls - Filters, Columns, Views */}
            <div className="glass rounded-xl mb-6 overflow-hidden relative">
                <ViewControls
                    doctype="CRM Lead"
                    filterOptions={{
                        statuses: data?.options?.statuses || [],
                        owners: data?.options?.owners || [],
                        sources: data?.options?.sources || [],
                        territories: data?.options?.territories || [],
                        industries: data?.options?.industries || [],
                        genders: data?.options?.genders || [],
                        salutations: data?.options?.salutations || []
                    }}
                    onFiltersChange={(newFilters: Record<string, unknown>) => {
                        console.log('Filters changed:', newFilters);
                        setQuickFilters(newFilters);
                        setPage(1);
                    }}
                    onViewChange={setViewType}
                    onRefresh={() => refetch()}
                    isLoading={isLoading}
                    columns={columns}
                    allowedViews={["list", "kanban"]}
                    onSortChange={handleSortChange}
                    onColumnsChange={handleColumnsChange}
                    currentSortField={sortField}
                    currentSortOrder={sortOrder}
                    columnConfig={columnConfig}
                />
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-4 gap-4 mb-6">
                {[
                    { label: "Total", value: data?.total || 0, icon: Users, color: "from-blue-500 to-cyan-500" },
                    { label: "New", value: data?.leads?.filter((l: Lead) => l.status === "New").length || 0, icon: UserCircle, color: "from-green-500 to-emerald-500" },
                    { label: "Contacted", value: data?.leads?.filter((l: Lead) => l.status === "Contacted").length || 0, icon: Phone, color: "from-yellow-500 to-orange-500" },
                    { label: "Qualified", value: data?.leads?.filter((l: Lead) => l.status === "Qualified").length || 0, icon: Building2, color: "from-purple-500 to-pink-500" }
                ].map((stat) => (
                    <div key={stat.label} className="glass p-4 rounded-xl">
                        <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                                <stat.icon className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold">{stat.value}</p>
                                <p className="text-xs text-white/40">{stat.label}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Error Display */}
            {isError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl mb-6 text-center">
                    <p className="font-semibold">Failed to load leads</p>
                    <p className="text-sm opacity-80">{error instanceof Error ? error.message : "Unknown error occurred"}</p>
                </div>
            )}

            {/* Data Table */}
            <div className="flex-1 glass p-4 rounded-xl overflow-hidden">
                <DataTable
                    columns={columns}
                    data={data?.leads || []}
                    loading={isLoading}
                    total={data?.total || 0}
                    page={page}
                    pageSize={pageSize}
                    totalPages={data?.total_pages || 1}
                    sortField={sortField}
                    sortOrder={sortOrder}
                    onSort={handleSort}
                    onPageChange={setPage}
                    onSearch={handleSearch}
                    onRowUpdate={handleRowUpdate}
                    onRowsDelete={handleRowsDelete}
                    onRowClick={handleRowClick}
                    searchPlaceholder="Search leads..."
                    columnConfig={columnConfig}
                    onColumnConfigChange={setColumnConfig}
                />
            </div>

            {/* Create Modal */}
            <LeadModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                onRefetch={refetch}
                statuses={data?.options?.statuses || []}
                sources={data?.options?.sources || []}
                industries={data?.options?.industries || []}
                territories={data?.options?.territories || []}
                genders={data?.options?.genders || []}
                salutations={data?.options?.salutations || []}
                no_of_employees={data?.options?.no_of_employees || []}
            />

            {/* Detail Panel */}
            <LeadDetailPanel
                lead={selectedLead}
                isOpen={showDetailPanel}
                onClose={() => {
                    setShowDetailPanel(false);
                    setSelectedLead(null);
                }}
                onUpdate={handleDetailPanelUpdate}
                statuses={data?.options?.statuses || []}
                sources={data?.options?.sources || []}
                industries={data?.options?.industries || []}
                territories={data?.options?.territories || []}
                genders={data?.options?.genders || []}
                salutations={data?.options?.salutations || []}
                no_of_employees_options={data?.options?.no_of_employees || []}
            />
        </div>
    );
}
