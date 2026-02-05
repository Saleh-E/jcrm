"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { frappe } from "@/lib/api/client";
import {
    Users,
    Plus,
    Building2,
    Mail,
    Phone,
    Globe,
    MapPin,
    Loader2
} from "lucide-react";

interface Organization {
    name: string;
    organization_name: string;
    website: string;
    territory: string;
    industry: string;
    no_of_employees: string;
    annual_revenue: number;
    currency: string;
}

export default function ContactsPage() {
    const [search, setSearch] = useState("");

    // Fetch organizations as contacts
    const { data, isLoading } = useQuery({
        queryKey: ["organizations", search],
        queryFn: async () => {
            const organizations = await frappe.call<{ message: Organization[] }>({
                method: "frappe.client.get_list",
                args: {
                    doctype: "CRM Organization",
                    fields: ["name", "organization_name", "website", "territory", "industry", "no_of_employees", "annual_revenue", "currency"],
                    filters: search ? [["organization_name", "like", `%${search}%`]] : undefined,
                    order_by: "modified desc",
                    limit_page_length: 50
                }
            });
            return organizations.message || [];
        },
        refetchInterval: 30000
    });

    return (
        <div className="h-[calc(100vh-6rem)] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                        <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-semibold">Organizations</h1>
                        <p className="text-xs text-white/40">{data?.length || 0} organizations</p>
                    </div>
                </div>
                <button className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 rounded-lg text-sm font-medium transition-all shadow-lg shadow-indigo-500/25">
                    <Plus className="w-4 h-4" />
                    Add Organization
                </button>
            </div>

            {/* Search */}
            <div className="mb-6">
                <div className="relative max-w-md">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search organizations..."
                        className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    />
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                </div>
            </div>

            {/* Organizations Grid */}
            <div className="flex-1 overflow-auto">
                {isLoading ? (
                    <div className="flex items-center justify-center h-full">
                        <Loader2 className="w-8 h-8 animate-spin text-white/40" />
                    </div>
                ) : data?.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-white/40">
                        <Building2 className="w-12 h-12 mb-4 opacity-50" />
                        <p>No organizations found</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-3 gap-4">
                        {data?.map((org) => (
                            <div
                                key={org.name}
                                className="glass p-5 rounded-xl hover:bg-white/5 transition-colors cursor-pointer group"
                            >
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-lg font-bold flex-shrink-0">
                                        {org.organization_name?.[0] || "?"}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-semibold truncate group-hover:text-indigo-400 transition-colors">
                                            {org.organization_name || org.name}
                                        </h3>
                                        {org.industry && (
                                            <p className="text-xs text-white/40 truncate">{org.industry}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="mt-4 space-y-2 text-sm">
                                    {org.website && (
                                        <div className="flex items-center gap-2 text-white/60">
                                            <Globe className="w-4 h-4 flex-shrink-0" />
                                            <a
                                                href={org.website.startsWith("http") ? org.website : `https://${org.website}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="truncate hover:text-indigo-400 transition-colors"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                {org.website}
                                            </a>
                                        </div>
                                    )}
                                    {org.territory && (
                                        <div className="flex items-center gap-2 text-white/60">
                                            <MapPin className="w-4 h-4 flex-shrink-0" />
                                            <span className="truncate">{org.territory}</span>
                                        </div>
                                    )}
                                    {org.no_of_employees && (
                                        <div className="flex items-center gap-2 text-white/60">
                                            <Users className="w-4 h-4 flex-shrink-0" />
                                            <span>{org.no_of_employees} employees</span>
                                        </div>
                                    )}
                                </div>

                                {org.annual_revenue && org.annual_revenue > 0 && (
                                    <div className="mt-4 pt-4 border-t border-white/10">
                                        <p className="text-xs text-white/40">Annual Revenue</p>
                                        <p className="text-lg font-bold text-green-400">
                                            {new Intl.NumberFormat("en-US", {
                                                style: "currency",
                                                currency: org.currency || "USD",
                                                minimumFractionDigits: 0
                                            }).format(org.annual_revenue)}
                                        </p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
