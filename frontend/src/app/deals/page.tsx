"use client";

import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { frappe } from "@/lib/api/client";
import { DataTable, Column } from "@/components/data-table";
import {
    Briefcase,
    Plus,
    DollarSign,
    TrendingUp,
    Target,
    Clock
} from "lucide-react";

interface Deal {
    name: string;
    organization: string;
    organization_name: string;
    deal_value: number;
    expected_deal_value: number;
    status: string;
    probability: number;
    deal_owner: string;
    expected_closure_date: string;
    closed_date: string;
    lead: string;
    lead_name: string;
    email: string;
    mobile_no: string;
    source: string;
    next_step: string;
    creation: string;
    modified: string;
}

interface DealsResponse {
    deals: Deal[];
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
    options: {
        statuses: string[];
        owners: string[];
        organizations: string[];
    };
}

export default function DealsPage() {
    const queryClient = useQueryClient();
    const [page, setPage] = useState(1);
    const [pageSize] = useState(20);
    const [sortField, setSortField] = useState("modified");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [search, setSearch] = useState("");

    // Fetch deals
    const { data, isLoading } = useQuery<DealsResponse>({
        queryKey: ["deals", page, pageSize, sortField, sortOrder, search],
        queryFn: async () => {
            const response = await frappe.call<{ message: DealsResponse }>({
                method: "jcrm.api.deals.get_deals",
                args: {
                    page,
                    page_size: pageSize,
                    sort_field: sortField,
                    sort_order: sortOrder,
                    search: search || undefined
                }
            });
            return response.message;
        },
        refetchInterval: 30000
    });

    // Update mutation
    const updateMutation = useMutation({
        mutationFn: async ({ name, field, value }: { name: string; field: string; value: string }) => {
            const response = await frappe.call<{ message: { success: boolean } }>({
                method: "jcrm.api.deals.update_deal_field",
                args: { name, field, value }
            });
            return response.message;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["deals"] });
        }
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: async (names: string[]) => {
            const response = await frappe.call<{ message: { success: boolean; deleted: number } }>({
                method: "jcrm.api.deals.delete_deals",
                args: { names }
            });
            return response.message;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["deals"] });
        }
    });

    // Calculate pipeline value
    const pipelineValue = data?.deals?.reduce((sum, d) => sum + (d.deal_value || 0), 0) || 0;
    const avgProbability = data?.deals?.length
        ? Math.round(data.deals.reduce((sum, d) => sum + (d.probability || 0), 0) / data.deals.length)
        : 0;

    // Column definitions
    const columns: Column<Deal>[] = [
        {
            key: "organization",
            label: "Organization",
            sortable: true,
            editable: true,
            type: "text",
            width: "200px",
            render: (row) => (
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-xs font-bold">
                        {(row.organization || row.organization_name)?.[0] || "?"}
                    </div>
                    <div>
                        <p className="font-medium">{row.organization || row.organization_name || "—"}</p>
                        {row.lead_name && (
                            <p className="text-xs text-white/40">{row.lead_name}</p>
                        )}
                    </div>
                </div>
            )
        },
        {
            key: "deal_value",
            label: "Value",
            sortable: true,
            editable: true,
            type: "currency"
        },
        {
            key: "status",
            label: "Stage",
            sortable: true,
            editable: true,
            type: "select",
            options: data?.options?.statuses || [],
            render: (row) => {
                const colors: Record<string, string> = {
                    "Qualification": "bg-blue-500/20 text-blue-400",
                    "Demo/Meeting": "bg-cyan-500/20 text-cyan-400",
                    "Proposal": "bg-yellow-500/20 text-yellow-400",
                    "Negotiation": "bg-orange-500/20 text-orange-400",
                    "Won": "bg-green-500/20 text-green-400",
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
            key: "probability",
            label: "Probability",
            sortable: true,
            editable: true,
            type: "text",
            render: (row) => {
                const prob = row.probability || 0;
                const color = prob >= 70 ? "text-green-400" : prob >= 40 ? "text-yellow-400" : "text-red-400";
                return (
                    <div className="flex items-center gap-2">
                        <div className="w-16 h-2 rounded-full bg-white/10 overflow-hidden">
                            <div
                                className={`h-full rounded-full ${prob >= 70 ? "bg-green-500" : prob >= 40 ? "bg-yellow-500" : "bg-red-500"}`}
                                style={{ width: `${prob}%` }}
                            />
                        </div>
                        <span className={`text-xs ${color}`}>{prob}%</span>
                    </div>
                );
            }
        },
        {
            key: "expected_closure_date",
            label: "Close Date",
            sortable: true,
            editable: true,
            type: "date",
            render: (row) => row.expected_closure_date
                ? new Date(row.expected_closure_date).toLocaleDateString()
                : "—"
        },
        {
            key: "deal_owner",
            label: "Owner",
            editable: true,
            type: "select",
            options: data?.options?.owners || [],
            render: (row) => (
                <span className="text-white/60">{row.deal_owner?.split("@")[0] || "—"}</span>
            )
        },
        {
            key: "next_step",
            label: "Next Step",
            editable: true,
            type: "text"
        }
    ];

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

    const formatCurrency = (value: number) => {
        if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
        if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
        return `$${value}`;
    };

    return (
        <div className="h-[calc(100vh-6rem)] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                        <Briefcase className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-semibold">Deals</h1>
                        <p className="text-xs text-white/40">{data?.total || 0} active deals</p>
                    </div>
                </div>
                <button className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 rounded-lg text-sm font-medium transition-all shadow-lg shadow-indigo-500/25">
                    <Plus className="w-4 h-4" />
                    Add Deal
                </button>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-4 gap-4 mb-6">
                {[
                    { label: "Pipeline Value", value: formatCurrency(pipelineValue), icon: DollarSign, color: "from-green-500 to-emerald-500" },
                    { label: "Active Deals", value: data?.total || 0, icon: Briefcase, color: "from-blue-500 to-cyan-500" },
                    { label: "Avg Probability", value: `${avgProbability}%`, icon: TrendingUp, color: "from-purple-500 to-pink-500" },
                    {
                        label: "Closing Soon", value: data?.deals?.filter(d => {
                            if (!d.expected_closure_date) return false;
                            const closeDate = new Date(d.expected_closure_date);
                            const now = new Date();
                            const diffDays = Math.ceil((closeDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                            return diffDays >= 0 && diffDays <= 7;
                        }).length || 0, icon: Clock, color: "from-yellow-500 to-orange-500"
                    }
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

            {/* Data Table */}
            <div className="flex-1 glass p-4 rounded-xl overflow-hidden">
                <DataTable
                    columns={columns}
                    data={data?.deals || []}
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
                    searchPlaceholder="Search deals..."
                />
            </div>
        </div>
    );
}
