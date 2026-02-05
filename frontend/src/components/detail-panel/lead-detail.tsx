"use client";

import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { frappe } from "@/lib/api/client";
import { SearchableSelect } from "../ui/searchable-select";
import {
    X,
    Phone,
    Mail,
    Building2,
    Edit3,
    Trash2,
    ExternalLink,
    MessageSquare,
    Clock,
    User,
    Tag,
    Loader2,
    MapPin,
    Globe,
    Briefcase,
    Users,
    DollarSign
} from "lucide-react";
import { formatMoney } from "@/lib/utils";

interface Lead {
    name: string;
    lead_name: string;
    first_name: string;
    middle_name?: string;
    last_name?: string;
    job_title?: string;
    email: string;
    mobile_no: string;
    phone?: string;
    organization?: string;
    industry?: string;
    website?: string;
    territory?: string;
    no_of_employees?: string;
    annual_revenue?: number;
    status: string;
    source: string;
    lead_owner: string;
    converted: number;
    salutation?: string;
    gender?: string;
    creation: string;
    modified: string;
}

interface DetailPanelProps {
    lead: Lead | null;
    isOpen: boolean;
    onClose: () => void;
    onUpdate: (name: string, field: string, value: string) => Promise<boolean>;
    statuses?: string[];
    sources?: string[];
    industries?: string[];
    territories?: string[];
    salutations?: string[];
    genders?: string[];
    no_of_employees_options?: string[];
}

export function LeadDetailPanel({
    lead,
    isOpen,
    onClose,
    onUpdate,
    statuses = [],
    sources = [],
    industries = [],
    territories = [],
    salutations = [],
    genders = [],
    no_of_employees_options = []
}: DetailPanelProps) {
    const [activeTab, setActiveTab] = useState<"details" | "activity" | "notes">("details");
    const [editingField, setEditingField] = useState<string | null>(null);
    const [editValue, setEditValue] = useState("");
    const [saving, setSaving] = useState(false);

    // Listen for escape key
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        if (isOpen) {
            window.addEventListener("keydown", handleKeyDown);
            return () => window.removeEventListener("keydown", handleKeyDown);
        }
    }, [isOpen, onClose]);

    const handleEdit = (field: string, currentValue: any) => {
        setEditingField(field);
        setEditValue(currentValue || "");
    };

    const handleSave = async () => {
        if (!lead || !editingField) return;

        setSaving(true);
        const success = await onUpdate(lead.name, editingField, editValue);
        setSaving(false);

        if (success) {
            setEditingField(null);
        }
    };

    const handleCancel = () => {
        setEditingField(null);
        setEditValue("");
    };

    if (!isOpen || !lead) return null;

    const statusColors: Record<string, string> = {
        "New": "bg-blue-500",
        "Contacted": "bg-yellow-500",
        "Qualified": "bg-green-500",
        "Interested": "bg-purple-500",
        "Lost": "bg-red-500"
    };

    const renderEditableField = (
        label: string,
        field: string,
        value: any,
        icon: any = null,
        type: "text" | "select" | "currency" = "text",
        options: string[] = []
    ) => (
        <div className="flex items-center justify-between group py-2 border-b border-white/5 last:border-0 hover:bg-white/5 px-2 rounded-lg transition-colors -mx-2">
            <div className="flex items-center gap-3">
                {icon && <div className="text-white/40">{icon}</div>}
                <div>
                    <p className="text-xs text-white/40 mb-0.5">{label}</p>
                    <p className="text-sm font-medium">{type === "currency" ? formatMoney(value) : (value || "—")}</p>
                </div>
            </div>
            <button
                onClick={() => handleEdit(field, value)}
                className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md hover:bg-white/10 transition-all text-white/60 hover:text-white"
            >
                <Edit3 className="w-3.5 h-3.5" />
            </button>
        </div>
    );

    return (
        <div className="fixed inset-0 z-40 flex justify-end">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Panel */}
            <div className="relative w-full max-w-md h-full glass border-l border-white/10 shadow-2xl shadow-black/50 animate-in slide-in-from-right duration-300 flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-5 border-b border-white/10">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-lg font-bold">
                            {lead.first_name?.[0] || "?"}
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold">
                                {lead.lead_name || `${lead.first_name} ${lead.last_name || ''}`.trim()}
                            </h2>
                            <div className="flex items-center gap-2 mt-1">
                                {lead.job_title && (
                                    <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-white/60">
                                        {lead.job_title}
                                    </span>
                                )}
                                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[lead.status] || "bg-gray-500"}/20 text-${statusColors[lead.status]?.replace("bg-", "") || "gray"}-400`}>
                                    {lead.status}
                                </span>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Quick Actions */}
                <div className="flex items-center gap-2 p-4 border-b border-white/10">
                    {lead.mobile_no && (
                        <a
                            href={`tel:${lead.mobile_no}`}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors text-sm font-medium"
                        >
                            <Phone className="w-4 h-4" />
                            Call
                        </a>
                    )}
                    {lead.email && (
                        <a
                            href={`mailto:${lead.email}`}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-colors text-sm font-medium"
                        >
                            <Mail className="w-4 h-4" />
                            Email
                        </a>
                    )}
                    {lead.website && (
                        <a
                            href={lead.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors text-sm font-medium"
                        >
                            <ExternalLink className="w-4 h-4" />
                            Visit
                        </a>
                    )}
                </div>

                {/* Tabs */}
                <div className="flex border-b border-white/10">
                    {["details", "activity", "notes"].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab as typeof activeTab)}
                            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors relative ${activeTab === tab
                                ? "text-white"
                                : "text-white/40 hover:text-white/60"
                                }`}
                        >
                            {tab.charAt(0).toUpperCase() + tab.slice(1)}
                            {activeTab === tab && (
                                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-indigo-500 to-purple-500" />
                            )}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-5 pb-20">
                    {activeTab === "details" && (
                        <div className="space-y-6">
                            {/* Identity */}
                            <div>
                                <h3 className="text-xs font-semibold text-white/30 uppercase tracking-wider mb-3">Identity</h3>
                                <div className="glass p-3 rounded-xl space-y-1">
                                    {renderEditableField("Salutation", "salutation", lead.salutation, <User className="w-4 h-4" />, "select", salutations)}
                                    {renderEditableField("First Name", "first_name", lead.first_name, <User className="w-4 h-4" />)}
                                    {renderEditableField("Last Name", "last_name", lead.last_name, <User className="w-4 h-4" />)}
                                    {renderEditableField("Gender", "gender", lead.gender, <User className="w-4 h-4" />, "select", genders)}
                                    {renderEditableField("Job Title", "job_title", lead.job_title, <Briefcase className="w-4 h-4" />)}
                                </div>
                            </div>

                            {/* Classification */}
                            <div>
                                <h3 className="text-xs font-semibold text-white/30 uppercase tracking-wider mb-3">Classification</h3>
                                <div className="glass p-3 rounded-xl space-y-1">
                                    {renderEditableField("Status", "status", lead.status, <Tag className="w-4 h-4" />, "select", statuses)}
                                    {renderEditableField("Source", "source", lead.source, <Globe className="w-4 h-4" />, "select", sources)}
                                    {renderEditableField("Territory", "territory", lead.territory, <MapPin className="w-4 h-4" />, "select", territories)}
                                </div>
                            </div>

                            {/* Contact */}
                            <div>
                                <h3 className="text-xs font-semibold text-white/30 uppercase tracking-wider mb-3">Contact Information</h3>
                                <div className="glass p-3 rounded-xl space-y-1">
                                    {renderEditableField("Email", "email", lead.email, <Mail className="w-4 h-4" />)}
                                    {renderEditableField("Mobile", "mobile_no", lead.mobile_no, <Phone className="w-4 h-4" />)}
                                    {renderEditableField("Alternate Phone", "phone", lead.phone, <Phone className="w-4 h-4" />)}
                                </div>
                            </div>

                            {/* Organization */}
                            <div>
                                <h3 className="text-xs font-semibold text-white/30 uppercase tracking-wider mb-3">Organization</h3>
                                <div className="glass p-3 rounded-xl space-y-1">
                                    {renderEditableField("Company", "organization", lead.organization, <Building2 className="w-4 h-4" />)}
                                    {renderEditableField("Website", "website", lead.website, <Globe className="w-4 h-4" />)}
                                    {renderEditableField("Industry", "industry", lead.industry, <Briefcase className="w-4 h-4" />, "select", industries)}
                                    {renderEditableField("Employees", "no_of_employees", lead.no_of_employees, <Users className="w-4 h-4" />, "select", no_of_employees_options)}
                                    {renderEditableField("Annual Revenue", "annual_revenue", lead.annual_revenue, <DollarSign className="w-4 h-4" />, "currency")}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === "activity" && (
                        <div className="flex items-center justify-center h-full text-white/40">
                            <p>Activity timeline coming soon...</p>
                        </div>
                    )}

                    {activeTab === "notes" && (
                        <div className="flex items-center justify-center h-full text-white/40">
                            <p>Notes coming soon...</p>
                        </div>
                    )}
                </div>

                {/* Edit Modal Overlay */}
                {editingField && (
                    <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="glass p-5 rounded-2xl w-full max-w-sm border border-white/20 shadow-2xl">
                            <h4 className="font-semibold mb-4 text-lg">Edit {editingField.replace(/_/g, " ")}</h4>

                            {/* Smart Input Rendering */}
                            {["status", "source", "industry", "salutation", "gender", "territory", "no_of_employees"].includes(editingField) ? (
                                <SearchableSelect
                                    value={editValue}
                                    onChange={setEditValue}
                                    options={
                                        (editingField === "status" ? statuses :
                                            editingField === "source" ? sources :
                                                editingField === "industry" ? industries :
                                                    editingField === "territory" ? territories :
                                                        editingField === "salutation" ? salutations :
                                                            editingField === "gender" ? genders :
                                                                editingField === "no_of_employees" ? no_of_employees_options :
                                                                    []).map(s => ({ value: s, label: s }))
                                    }
                                    placeholder={`Select ${editingField.replace("_", " ")}`}
                                    className="w-full"
                                />
                            ) : (
                                <input
                                    type="text"
                                    value={editValue}
                                    onChange={(e) => setEditValue(e.target.value)}
                                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                    autoFocus
                                    placeholder={`Enter ${editingField.replace("_", " ")}`}
                                />
                            )}

                            <div className="flex gap-3 mt-5">
                                <button
                                    onClick={handleCancel}
                                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-white/60 hover:bg-white/5 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSave}
                                    disabled={saving}
                                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 transition-all hover:scale-[1.02]"
                                >
                                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Changes"}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default LeadDetailPanel;
