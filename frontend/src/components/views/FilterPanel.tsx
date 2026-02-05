"use client";

import React, { useState } from 'react';
import { Plus, X, Trash2 } from 'lucide-react';

// ==========================================
// Types
// ==========================================

export interface FilterCondition {
    id: string;
    field: string;
    operator: string;
    value: string | number | boolean | string[];
}

interface FilterPanelProps {
    doctype: string;
    fields: { fieldname: string; label: string; fieldtype: string; options?: string }[];
    conditions: FilterCondition[];
    onChange: (conditions: FilterCondition[]) => void;
    onClose: () => void;
}

// ==========================================
// Operators by field type
// ==========================================

const OPERATORS: Record<string, { label: string; value: string }[]> = {
    default: [
        { label: 'equals', value: '=' },
        { label: 'not equals', value: '!=' },
        { label: 'like', value: 'like' },
        { label: 'not like', value: 'not like' },
        { label: 'is set', value: 'is' },
        { label: 'is not set', value: 'is not' },
    ],
    number: [
        { label: 'equals', value: '=' },
        { label: 'not equals', value: '!=' },
        { label: 'greater than', value: '>' },
        { label: 'greater than or equal', value: '>=' },
        { label: 'less than', value: '<' },
        { label: 'less than or equal', value: '<=' },
        { label: 'between', value: 'between' },
    ],
    date: [
        { label: 'equals', value: '=' },
        { label: 'greater than', value: '>' },
        { label: 'less than', value: '<' },
        { label: 'between', value: 'between' },
        { label: 'timespan', value: 'timespan' },
    ],
    select: [
        { label: 'equals', value: '=' },
        { label: 'not equals', value: '!=' },
        { label: 'in', value: 'in' },
        { label: 'not in', value: 'not in' },
    ],
};

function getOperators(fieldtype: string) {
    if (['Int', 'Float', 'Currency', 'Percent'].includes(fieldtype)) {
        return OPERATORS.number;
    }
    if (['Date', 'Datetime'].includes(fieldtype)) {
        return OPERATORS.date;
    }
    if (['Select', 'Link'].includes(fieldtype)) {
        return OPERATORS.select;
    }
    return OPERATORS.default;
}

// ==========================================
// FilterRow Component
// ==========================================

function FilterRow({
    condition,
    fields,
    onUpdate,
    onRemove,
}: {
    condition: FilterCondition;
    fields: { fieldname: string; label: string; fieldtype: string; options?: string }[];
    onUpdate: (condition: FilterCondition) => void;
    onRemove: () => void;
}) {
    const selectedField = fields.find(f => f.fieldname === condition.field);
    const operators = selectedField ? getOperators(selectedField.fieldtype) : OPERATORS.default;

    return (
        <div className="flex items-center gap-2 p-2 bg-white/5 rounded-lg">
            {/* Field Select */}
            <select
                className="h-9 px-3 rounded-lg bg-white/10 border border-white/10 text-sm flex-1"
                value={condition.field}
                onChange={(e) => onUpdate({ ...condition, field: e.target.value, value: '' })}
            >
                <option value="">Select field</option>
                {fields.map(f => (
                    <option key={f.fieldname} value={f.fieldname}>
                        {f.label}
                    </option>
                ))}
            </select>

            {/* Operator Select */}
            <select
                className="h-9 px-3 rounded-lg bg-white/10 border border-white/10 text-sm w-40"
                value={condition.operator}
                onChange={(e) => onUpdate({ ...condition, operator: e.target.value })}
            >
                {operators.map(op => (
                    <option key={op.value} value={op.value}>
                        {op.label}
                    </option>
                ))}
            </select>

            {/* Value Input */}
            {!['is', 'is not'].includes(condition.operator) && (
                <input
                    type="text"
                    className="h-9 px-3 rounded-lg bg-white/10 border border-white/10 text-sm flex-1"
                    placeholder="Value"
                    value={condition.value as string}
                    onChange={(e) => onUpdate({ ...condition, value: e.target.value })}
                />
            )}

            {/* Remove Button */}
            <button
                className="p-2 rounded hover:bg-white/10 text-white/60 hover:text-red-400"
                onClick={onRemove}
            >
                <Trash2 className="w-4 h-4" />
            </button>
        </div>
    );
}

// ==========================================
// Main FilterPanel Component
// ==========================================

export default function FilterPanel({
    doctype,
    fields,
    conditions,
    onChange,
    onClose,
}: FilterPanelProps) {
    const [localConditions, setLocalConditions] = useState<FilterCondition[]>(conditions);

    // Add new filter
    const addFilter = () => {
        const newCondition: FilterCondition = {
            id: `filter-${Date.now()}`,
            field: '',
            operator: '=',
            value: '',
        };
        setLocalConditions([...localConditions, newCondition]);
    };

    // Update filter
    const updateFilter = (id: string, updated: FilterCondition) => {
        setLocalConditions(localConditions.map(c => c.id === id ? updated : c));
    };

    // Remove filter
    const removeFilter = (id: string) => {
        setLocalConditions(localConditions.filter(c => c.id !== id));
    };

    // Apply filters
    const applyFilters = () => {
        const validConditions = localConditions.filter(c => c.field && c.value);
        onChange(validConditions);
        onClose();
    };

    // Clear all filters
    const clearFilters = () => {
        setLocalConditions([]);
        onChange([]);
        onClose();
    };

    return (
        <div className="bg-gray-900 border border-white/10 rounded-xl shadow-xl">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
                <h3 className="font-semibold">Filters</h3>
                <button onClick={onClose} className="text-white/40 hover:text-white">
                    <X className="w-5 h-5" />
                </button>
            </div>

            {/* Filter Rows */}
            <div className="p-4 space-y-2 max-h-80 overflow-y-auto">
                {localConditions.length === 0 ? (
                    <div className="text-center text-white/40 py-8">
                        No filters applied. Click "Add Filter" to start.
                    </div>
                ) : (
                    localConditions.map(condition => (
                        <FilterRow
                            key={condition.id}
                            condition={condition}
                            fields={fields}
                            onUpdate={(updated) => updateFilter(condition.id, updated)}
                            onRemove={() => removeFilter(condition.id)}
                        />
                    ))
                )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between p-4 border-t border-white/10">
                <button
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-white/5 text-indigo-400"
                    onClick={addFilter}
                >
                    <Plus className="w-4 h-4" />
                    Add Filter
                </button>
                <div className="flex items-center gap-2">
                    <button
                        className="px-4 py-2 rounded-lg text-sm hover:bg-white/5"
                        onClick={clearFilters}
                    >
                        Clear All
                    </button>
                    <button
                        className="px-4 py-2 rounded-lg text-sm bg-indigo-500 hover:bg-indigo-600"
                        onClick={applyFilters}
                    >
                        Apply Filters
                    </button>
                </div>
            </div>
        </div>
    );
}
