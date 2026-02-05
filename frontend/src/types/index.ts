/**
 * JCRM Types
 * Centralized type definitions for the entire application
 */

// ============================================
// DocType Types
// ============================================

export interface Lead {
    name: string;
    lead_name: string;
    salutation?: string;
    first_name: string;
    middle_name?: string;
    last_name?: string;
    gender?: string;
    email?: string;
    mobile_no?: string;
    phone?: string;
    organization?: string;
    website?: string;
    territory?: string;
    industry?: string;
    job_title?: string;
    source?: string;
    lead_owner?: string;
    status: string;
    no_of_employees?: string;
    annual_revenue?: number;
    image?: string;
    converted: number;
    sla?: string;
    sla_status?: string;
    communication_status?: string;
    creation: string;
    modified: string;
    _liked_by?: string;
    _assign?: string;
}

export interface Deal {
    name: string;
    deal_name: string;
    organization?: string;
    contact?: string;
    email?: string;
    mobile_no?: string;
    status: string;
    deal_owner?: string;
    expected_closing_date?: string;
    annual_revenue?: number;
    probability?: number;
    next_action?: string;
    next_action_date?: string;
    source?: string;
    territory?: string;
    industry?: string;
    creation: string;
    modified: string;
    _liked_by?: string;
    _assign?: string;
}

export interface Contact {
    name: string;
    first_name: string;
    last_name?: string;
    full_name?: string;
    salutation?: string;
    gender?: string;
    email_id?: string;
    mobile_no?: string;
    phone?: string;
    company_name?: string;
    designation?: string;
    department?: string;
    address?: string;
    image?: string;
    is_primary_contact?: number;
    creation: string;
    modified: string;
}

export interface Organization {
    name: string;
    organization_name: string;
    website?: string;
    industry?: string;
    territory?: string;
    no_of_employees?: string;
    annual_revenue?: number;
    address?: string;
    creation: string;
    modified: string;
}

export interface Task {
    name: string;
    title: string;
    description?: string;
    status: string;
    priority?: string;
    due_date?: string;
    assigned_to?: string;
    reference_doctype?: string;
    reference_name?: string;
    creation: string;
    modified: string;
}

export interface Note {
    name: string;
    title: string;
    content?: string;
    reference_doctype?: string;
    reference_name?: string;
    owner: string;
    creation: string;
    modified: string;
}

export interface CallLog {
    name: string;
    type: 'Incoming' | 'Outgoing' | 'Missed';
    from: string;
    to: string;
    duration?: number;
    start_time?: string;
    end_time?: string;
    recording_url?: string;
    reference_doctype?: string;
    reference_name?: string;
    note?: string;
    creation: string;
}

export interface Event {
    name: string;
    subject: string;
    description?: string;
    starts_on: string;
    ends_on?: string;
    all_day?: number;
    event_type?: string;
    event_category?: string;
    reference_doctype?: string;
    reference_name?: string;
    owner: string;
    creation: string;
}

// ============================================
// API Response Types
// ============================================

export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
}

export interface LeadsResponse {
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

export interface DealsResponse {
    deals: Deal[];
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
    options: {
        statuses: string[];
        sources: string[];
        owners: string[];
    };
}

// ============================================
// Filter & View Types
// ============================================

export interface FilterCondition {
    field: string;
    operator: string;
    value: string | number | boolean | string[];
}

export interface ViewConfig {
    name: string;
    label: string;
    type: 'list' | 'kanban' | 'calendar';
    doctype: string;
    filters?: FilterCondition[];
    columns?: string[];
    order_by?: string;
    group_by?: string;
    is_default?: boolean;
    pinned?: boolean;
    public?: boolean;
}

// ============================================
// Column & Table Types
// ============================================

export interface Column<T = unknown> {
    key: keyof T | string;
    label: string;
    sortable?: boolean;
    editable?: boolean;
    editType?: 'text' | 'select' | 'date' | 'number' | 'currency';
    editOptions?: string[];
    width?: string | number;
    minWidth?: number;
    maxWidth?: number;
    align?: 'left' | 'center' | 'right';
    render?: (row: T) => React.ReactNode;
    hidden?: boolean;
}

// ============================================
// Activity Types
// ============================================

export type ActivityType =
    | 'email'
    | 'call'
    | 'note'
    | 'task'
    | 'event'
    | 'whatsapp'
    | 'comment'
    | 'attachment'
    | 'status_change';

export interface Activity {
    type: ActivityType;
    title: string;
    content?: string;
    timestamp: string;
    user: string;
    user_image?: string;
    reference_doctype?: string;
    reference_name?: string;
    metadata?: Record<string, unknown>;
}

// ============================================
// Integration Types
// ============================================

export interface TelephonyCall {
    id: string;
    status: 'ringing' | 'connected' | 'ended' | 'failed';
    type: 'incoming' | 'outgoing';
    phone_number: string;
    contact_name?: string;
    start_time?: string;
    duration?: number;
}

export interface WhatsAppMessage {
    id: string;
    from: string;
    to: string;
    message: string;
    template?: string;
    status: 'sent' | 'delivered' | 'read' | 'failed';
    timestamp: string;
}

// ============================================
// UI Component Types
// ============================================

export interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export interface SidePanelProps {
    isOpen: boolean;
    onClose: () => void;
}

// ============================================
// Window Extensions
// ============================================

declare global {
    interface Window {
        csrf_token?: string;
        frappe?: {
            csrf_token?: string;
            session?: {
                user: string;
            };
            boot?: Record<string, unknown>;
        };
    }
}

export { };
