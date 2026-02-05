"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { frappe } from "@/lib/api/client";
import { X, Loader2, User, Mail, Phone, Building2, Tag, Globe, MapPin, Briefcase } from "lucide-react";
import { SearchableSelect } from "@/components/ui/searchable-select";

interface LeadModalProps {
    isOpen: boolean;
    onClose: () => void;
    onRefetch?: () => void;
    statuses?: string[];
    sources?: string[];
    industries?: string[];
    territories?: string[];
    genders?: string[];
    salutations?: string[];
    no_of_employees?: string[];
}

interface LeadFormData {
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
    industry: string;
    teritory: string; // Misspelled in DocType typically? checking... assuming 'territory'
    territory: string;
    no_of_employees: string;
    annual_revenue: string;
    status: string;
    source: string;
    job_title: string;
}

export function LeadModal({
    isOpen,
    onClose,
    onRefetch,
    statuses = [],
    sources = [],
    industries = [],
    territories = [],
    genders = [],
    salutations = [],
    no_of_employees = []
}: LeadModalProps) {
    const queryClient = useQueryClient();
    const [formData, setFormData] = useState<LeadFormData>({
        salutation: "",
        first_name: "",
        middle_name: "",
        last_name: "",
        gender: "",
        email: "",
        mobile_no: "",
        phone: "",
        organization: "",
        website: "",
        industry: "",
        teritory: "",
        territory: "",
        no_of_employees: "",
        annual_revenue: "",
        status: statuses[0] || "New",
        source: "",
        job_title: ""
    });
    const [errors, setErrors] = useState<Record<string, string>>({});

    const createMutation = useMutation({
        mutationFn: async (data: LeadFormData) => {
            // Filter out empty values
            const cleanData: Record<string, string> = {};
            Object.entries(data).forEach(([key, value]) => {
                if (value && value.trim()) {
                    cleanData[key] = value;
                }
            });

            const response = await frappe.call<any>({
                method: "jcrm.api.leads.create_lead",
                type: "GET",
                args: {
                    data: cleanData
                }
            });
            return response;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["leads"] });
            if (onRefetch) onRefetch();
            onClose();
            // Reset form
            setFormData({
                salutation: "",
                first_name: "",
                middle_name: "",
                last_name: "",
                gender: "",
                email: "",
                mobile_no: "",
                phone: "",
                organization: "",
                website: "",
                industry: "",
                teritory: "",
                territory: "",
                no_of_employees: "",
                annual_revenue: "",
                status: statuses[0] || "New",
                source: "",
                job_title: ""
            });
        }
    });

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!formData.first_name.trim()) {
            newErrors.first_name = "First name is required";
        }
        if (formData.email && !formData.email.includes("@")) {
            newErrors.email = "Invalid email address";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (validate()) {
            createMutation.mutate(formData);
        }
    };

    const handleChange = (field: keyof LeadFormData, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: "" }));
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative w-full max-w-4xl h-[85vh] flex flex-col glass rounded-2xl border border-white/10 shadow-2xl shadow-black/50 animate-in fade-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-white/10 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                            <User className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-xl font-semibold">Create Lead</h2>
                            <p className="text-sm text-white/40">Add a new lead to your pipeline</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Form - Scrollable */}
                <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
                    <form onSubmit={handleSubmit} className="space-y-8">

                        {/* 1. Identity */}
                        <section>
                            <h3 className="text-sm font-semibold text-white/90 mb-4 flex items-center gap-2">
                                <User className="w-4 h-4 text-indigo-400" />
                                Identity
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div className="md:col-span-1">
                                    <label className="block text-sm text-white/60 mb-2">Salutation</label>
                                    <SearchableSelect
                                        value={formData.salutation}
                                        onChange={(val) => handleChange("salutation", val)}
                                        options={salutations.map(s => ({ value: s, label: s }))}
                                        placeholder="Mr./Ms."
                                    />
                                </div>
                                <div className="md:col-span-1">
                                    <label className="block text-sm text-white/60 mb-2">First Name *</label>
                                    <input
                                        type="text"
                                        value={formData.first_name}
                                        onChange={(e) => handleChange("first_name", e.target.value)}
                                        className={`w-full bg-white/5 border ${errors.first_name ? "border-red-500" : "border-white/10"} rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50`}
                                    />
                                    {errors.first_name && <p className="text-red-400 text-xs mt-1">{errors.first_name}</p>}
                                </div>
                                <div className="md:col-span-1">
                                    <label className="block text-sm text-white/60 mb-2">Middle Name</label>
                                    <input
                                        type="text"
                                        value={formData.middle_name}
                                        onChange={(e) => handleChange("middle_name", e.target.value)}
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                    />
                                </div>
                                <div className="md:col-span-1">
                                    <label className="block text-sm text-white/60 mb-2">Last Name</label>
                                    <input
                                        type="text"
                                        value={formData.last_name}
                                        onChange={(e) => handleChange("last_name", e.target.value)}
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                    />
                                </div>
                                <div className="md:col-span-1">
                                    <label className="block text-sm text-white/60 mb-2">Gender</label>
                                    <SearchableSelect
                                        value={formData.gender}
                                        onChange={(val) => handleChange("gender", val)}
                                        options={genders.map(s => ({ value: s, label: s }))}
                                        placeholder="Select..."
                                    />
                                </div>
                                <div className="md:col-span-3">
                                    <label className="block text-sm text-white/60 mb-2">Job Title</label>
                                    <div className="relative">
                                        <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                                        <input
                                            type="text"
                                            value={formData.job_title}
                                            onChange={(e) => handleChange("job_title", e.target.value)}
                                            placeholder="e.g. Chief Executive Officer"
                                            className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                        />
                                    </div>
                                </div>
                            </div>
                        </section>

                        <div className="h-px bg-white/5" />

                        {/* 2. Contact Info */}
                        <section>
                            <h3 className="text-sm font-semibold text-white/90 mb-4 flex items-center gap-2">
                                <Phone className="w-4 h-4 text-emerald-400" />
                                Contact Information
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-white/60 mb-2">Email</label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                                        <input
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => handleChange("email", e.target.value)}
                                            className={`w-full bg-white/5 border ${errors.email ? "border-red-500" : "border-white/10"} rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50`}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm text-white/60 mb-2">Mobile Number</label>
                                    <div className="relative">
                                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                                        <input
                                            type="tel"
                                            value={formData.mobile_no}
                                            onChange={(e) => handleChange("mobile_no", e.target.value)}
                                            className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm text-white/60 mb-2">Phone (Alt)</label>
                                    <div className="relative">
                                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                                        <input
                                            type="tel"
                                            value={formData.phone}
                                            onChange={(e) => handleChange("phone", e.target.value)}
                                            className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                        />
                                    </div>
                                </div>
                            </div>
                        </section>

                        <div className="h-px bg-white/5" />

                        {/* 3. Organization */}
                        <section>
                            <h3 className="text-sm font-semibold text-white/90 mb-4 flex items-center gap-2">
                                <Building2 className="w-4 h-4 text-purple-400" />
                                Organization
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-white/60 mb-2">Company Name</label>
                                    <input
                                        type="text"
                                        value={formData.organization}
                                        onChange={(e) => handleChange("organization", e.target.value)}
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-white/60 mb-2">Website</label>
                                    <div className="relative">
                                        <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                                        <input
                                            type="url"
                                            value={formData.website}
                                            onChange={(e) => handleChange("website", e.target.value)}
                                            placeholder="https://"
                                            className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm text-white/60 mb-2">Industry</label>
                                    <SearchableSelect
                                        value={formData.industry}
                                        onChange={(val) => handleChange("industry", val)}
                                        options={industries.map(s => ({ value: s, label: s }))}
                                        icon={Building2}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-white/60 mb-2">No. of Employees</label>
                                    <SearchableSelect
                                        value={formData.no_of_employees}
                                        onChange={(val) => handleChange("no_of_employees", val)}
                                        options={no_of_employees.map(s => ({ value: s, label: s }))}
                                        icon={User}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-white/60 mb-2">Annual Revenue</label>
                                    <input
                                        type="number"
                                        value={formData.annual_revenue}
                                        onChange={(e) => handleChange("annual_revenue", e.target.value)}
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                    />
                                </div>
                            </div>
                        </section>

                        <div className="h-px bg-white/5" />

                        {/* 4. Classification */}
                        <section>
                            <h3 className="text-sm font-semibold text-white/90 mb-4 flex items-center gap-2">
                                <Tag className="w-4 h-4 text-amber-400" />
                                Classification
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-white/60 mb-2">Status</label>
                                    <SearchableSelect
                                        value={formData.status}
                                        onChange={(val) => handleChange("status", val)}
                                        options={statuses.map(s => ({ value: s, label: s }))}
                                        icon={Tag}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-white/60 mb-2">Source</label>
                                    <SearchableSelect
                                        value={formData.source}
                                        onChange={(val) => handleChange("source", val)}
                                        options={sources.map(s => ({ value: s, label: s }))}
                                        icon={Globe}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-white/60 mb-2">Territory</label>
                                    <SearchableSelect
                                        value={formData.territory}
                                        onChange={(val) => handleChange("territory", val)}
                                        options={territories.map(s => ({ value: s, label: s }))}
                                        icon={MapPin}
                                    />
                                </div>
                            </div>
                        </section>
                    </form>
                </div>

                {/* Footer - Fixed */}
                <div className="p-6 border-t border-white/10 flex justify-end gap-3 shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg text-sm text-white/60 hover:text-white hover:bg-white/5 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={createMutation.isPending}
                        className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 rounded-lg text-sm font-medium transition-all shadow-lg shadow-indigo-500/25 disabled:opacity-50"
                    >
                        {createMutation.isPending ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Creating...
                            </>
                        ) : (
                            "Create Lead"
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default LeadModal;
