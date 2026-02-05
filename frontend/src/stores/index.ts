"use client";

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { frappe } from '@/lib/api/client';

// ============================================
// Types
// ============================================

export interface CRMView {
    name: string;
    label: string;
    type: 'list' | 'kanban' | 'calendar';
    route_name: string;
    dt: string;  // doctype
    pinned: boolean;
    public: boolean;
    is_standard: boolean;
    is_default: boolean;
    filters?: Record<string, unknown>;
    columns?: string[];
    order_by?: string;
    group_by?: string;
}

export interface ViewsState {
    views: CRMView[];
    viewsByName: Record<string, CRMView>;
    pinnedViews: CRMView[];
    publicViews: CRMView[];
    standardViews: Record<string, CRMView>;
    defaultView: CRMView | null;
    loading: boolean;
    error: string | null;

    // Actions
    fetchViews: (doctype?: string) => Promise<void>;
    getView: (name: string, type?: string, doctype?: string) => CRMView | null;
    getDefaultView: () => CRMView | null;
    getPinnedViews: () => CRMView[];
    getPublicViews: () => CRMView[];
    reload: () => Promise<void>;
}

// ============================================
// Views Store
// ============================================

export const useViewsStore = create<ViewsState>((set, get) => ({
    views: [],
    viewsByName: {},
    pinnedViews: [],
    publicViews: [],
    standardViews: {},
    defaultView: null,
    loading: false,
    error: null,

    fetchViews: async (doctype = '') => {
        set({ loading: true, error: null });
        try {
            const response = await frappe.call<CRMView[]>({
                method: 'jcrm.api.views.get_views',
                type: 'GET',
                args: { doctype }
            });

            const views = response || [];
            const viewsByName: Record<string, CRMView> = {};
            const pinnedViews: CRMView[] = [];
            const publicViews: CRMView[] = [];
            const standardViews: Record<string, CRMView> = {};
            let defaultView: CRMView | null = null;

            for (const view of views) {
                view.type = view.type || 'list';
                viewsByName[view.name] = view;

                if (view.pinned) pinnedViews.push(view);
                if (view.public) publicViews.push(view);
                if (view.is_standard && view.dt) {
                    standardViews[`${view.dt} ${view.type}`] = view;
                }
                if (view.is_default) defaultView = view;
            }

            set({ views, viewsByName, pinnedViews, publicViews, standardViews, defaultView, loading: false });
        } catch (error) {
            set({ error: (error as Error).message, loading: false });
        }
    },

    getView: (name, type = 'list', doctype?) => {
        const { viewsByName, standardViews } = get();
        if (!name && doctype) {
            return standardViews[`${doctype} ${type}`] || null;
        }
        return viewsByName[name] || null;
    },

    getDefaultView: () => get().defaultView,
    getPinnedViews: () => get().pinnedViews,
    getPublicViews: () => get().publicViews,

    reload: async () => {
        await get().fetchViews();
    }
}));

// ============================================
// Status Types
// ============================================

export interface CRMStatus {
    name: string;
    color: string;
    position: number;
    type?: string;  // For deal statuses: 'Won', 'Lost', 'Open'
}

export interface StatusesState {
    leadStatuses: CRMStatus[];
    dealStatuses: CRMStatus[];
    communicationStatuses: CRMStatus[];
    leadStatusesByName: Record<string, CRMStatus>;
    dealStatusesByName: Record<string, CRMStatus>;
    communicationStatusesByName: Record<string, CRMStatus>;
    loading: boolean;
    error: string | null;

    // Actions
    fetchStatuses: () => Promise<void>;
    getLeadStatus: (name?: string) => CRMStatus | null;
    getDealStatus: (name?: string) => CRMStatus | null;
    getCommunicationStatus: (name?: string) => CRMStatus | null;
    getStatusColor: (doctype: 'lead' | 'deal', name: string) => string;
}

// Color parser - converts Frappe color names to CSS
function parseColor(color: string): string {
    const colorMap: Record<string, string> = {
        'red': 'text-red-500',
        'orange': 'text-orange-500',
        'yellow': 'text-yellow-500',
        'green': 'text-green-500',
        'blue': 'text-blue-500',
        'purple': 'text-purple-500',
        'pink': 'text-pink-500',
        'gray': 'text-gray-500',
        'cyan': 'text-cyan-500',
    };
    return colorMap[color?.toLowerCase()] || 'text-gray-500';
}

// ============================================
// Statuses Store
// ============================================

export const useStatusesStore = create<StatusesState>((set, get) => ({
    leadStatuses: [],
    dealStatuses: [],
    communicationStatuses: [],
    leadStatusesByName: {},
    dealStatusesByName: {},
    communicationStatusesByName: {},
    loading: false,
    error: null,

    fetchStatuses: async () => {
        set({ loading: true, error: null });
        try {
            // Fetch all status types in parallel
            const [leadRes, dealRes, commRes] = await Promise.all([
                frappe.call<CRMStatus[]>({
                    method: 'frappe.client.get_list',
                    type: 'GET',
                    args: {
                        doctype: 'CRM Lead Status',
                        fields: ['name', 'color', 'position'],
                        order_by: 'position asc',
                        limit_page_length: 0
                    }
                }),
                frappe.call<CRMStatus[]>({
                    method: 'frappe.client.get_list',
                    type: 'GET',
                    args: {
                        doctype: 'CRM Deal Status',
                        fields: ['name', 'color', 'position', 'type'],
                        order_by: 'position asc',
                        limit_page_length: 0
                    }
                }),
                frappe.call<CRMStatus[]>({
                    method: 'frappe.client.get_list',
                    type: 'GET',
                    args: {
                        doctype: 'CRM Communication Status',
                        fields: ['name'],
                        limit_page_length: 0
                    }
                })
            ]);

            const leadStatuses = leadRes || [];
            const dealStatuses = dealRes || [];
            const communicationStatuses = commRes || [];

            const leadStatusesByName: Record<string, CRMStatus> = {};
            const dealStatusesByName: Record<string, CRMStatus> = {};
            const communicationStatusesByName: Record<string, CRMStatus> = {};

            for (const status of leadStatuses) {
                status.color = parseColor(status.color);
                leadStatusesByName[status.name] = status;
            }
            for (const status of dealStatuses) {
                status.color = parseColor(status.color);
                dealStatusesByName[status.name] = status;
            }
            for (const status of communicationStatuses) {
                communicationStatusesByName[status.name] = status;
            }

            set({
                leadStatuses,
                dealStatuses,
                communicationStatuses,
                leadStatusesByName,
                dealStatusesByName,
                communicationStatusesByName,
                loading: false
            });
        } catch (error) {
            set({ error: (error as Error).message, loading: false });
        }
    },

    getLeadStatus: (name) => {
        const { leadStatuses, leadStatusesByName } = get();
        if (!name) return leadStatuses[0] || null;
        return leadStatusesByName[name] || null;
    },

    getDealStatus: (name) => {
        const { dealStatuses, dealStatusesByName } = get();
        if (!name) return dealStatuses[0] || null;
        return dealStatusesByName[name] || null;
    },

    getCommunicationStatus: (name) => {
        const { communicationStatuses, communicationStatusesByName } = get();
        if (!name) return communicationStatuses[0] || null;
        return communicationStatusesByName[name] || null;
    },

    getStatusColor: (doctype, name) => {
        const status = doctype === 'lead'
            ? get().getLeadStatus(name)
            : get().getDealStatus(name);
        return status?.color || 'text-gray-500';
    }
}));

// ============================================
// User Types
// ============================================

export interface CRMUser {
    name: string;
    email: string;
    full_name: string;
    first_name: string;
    last_name: string;
    user_image: string | null;
    role: string | null;
    user_type: string;
    is_telphony_agent?: boolean;
}

export interface UsersState {
    users: CRMUser[];
    crmUsers: CRMUser[];  // Users with CRM roles
    usersByName: Record<string, CRMUser>;
    currentUser: string;
    loading: boolean;
    error: string | null;

    // Actions
    fetchUsers: () => Promise<void>;
    getUser: (email?: string) => CRMUser;
    isAdmin: (email?: string) => boolean;
    isManager: (email?: string) => boolean;
    isSalesUser: (email?: string) => boolean;
    isTelephonyAgent: (email?: string) => boolean;
    isWebsiteUser: (email?: string) => boolean;
    getUserRole: (email?: string) => string | null;
}

// ============================================
// Users Store
// ============================================

export const useUsersStore = create<UsersState>((set, get) => ({
    users: [],
    crmUsers: [],
    usersByName: {},
    currentUser: '',
    loading: false,
    error: null,

    fetchUsers: async () => {
        set({ loading: true, error: null });
        try {
            const response = await frappe.call<{ allUsers: CRMUser[]; crmUsers: CRMUser[] }>({
                method: 'jcrm.api.session.get_users',
                type: 'GET',
                args: {}
            });

            const { allUsers = [], crmUsers = [] } = response || {};
            const usersByName: Record<string, CRMUser> = {};

            for (const user of allUsers) {
                usersByName[user.name] = user;
                if (user.name === 'Administrator') {
                    usersByName[user.email] = user;
                }
            }

            // Get current user from window
            const currentUser = typeof window !== 'undefined'
                ? (window as unknown as { frappe?: { session?: { user: string } } }).frappe?.session?.user || ''
                : '';

            set({ users: allUsers, crmUsers, usersByName, currentUser, loading: false });
        } catch (error) {
            set({ error: (error as Error).message, loading: false });
        }
    },

    getUser: (email) => {
        const { usersByName, currentUser } = get();
        const targetEmail = !email || email === 'sessionUser' ? currentUser : email;

        if (!usersByName[targetEmail]) {
            return {
                name: targetEmail,
                email: targetEmail,
                full_name: targetEmail.split('@')[0],
                first_name: targetEmail.split('@')[0],
                last_name: '',
                user_image: null,
                role: null,
                user_type: 'System User'
            };
        }
        return usersByName[targetEmail];
    },

    isAdmin: (email) => {
        return get().getUser(email).role === 'System Manager';
    },

    isManager: (email) => {
        const role = get().getUser(email).role;
        return role === 'Sales Manager' || get().isAdmin(email);
    },

    isSalesUser: (email) => {
        return get().getUser(email).role === 'Sales User';
    },

    isTelephonyAgent: (email) => {
        return get().getUser(email).is_telphony_agent === true;
    },

    isWebsiteUser: (email) => {
        return get().getUser(email).user_type === 'Website User';
    },

    getUserRole: (email) => {
        return get().getUser(email).role;
    }
}));

// ============================================
// Notifications Store
// ============================================

export interface Notification {
    name: string;
    type: string;
    message: string;
    read: boolean;
    creation: string;
    reference_doctype?: string;
    reference_name?: string;
}

export interface NotificationsState {
    notifications: Notification[];
    unreadCount: number;
    loading: boolean;

    fetchNotifications: () => Promise<void>;
    markAsRead: (name: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
}

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
    notifications: [],
    unreadCount: 0,
    loading: false,

    fetchNotifications: async () => {
        set({ loading: true });
        try {
            const response = await frappe.call<Notification[]>({
                method: 'jcrm.api.notifications.get_notifications',
                type: 'GET',
                args: {}
            });

            const notifications = response || [];
            const unreadCount = notifications.filter(n => !n.read).length;

            set({ notifications, unreadCount, loading: false });
        } catch {
            set({ loading: false });
        }
    },

    markAsRead: async (name) => {
        try {
            await frappe.call({
                method: 'jcrm.api.notifications.mark_as_read',
                type: 'GET',
                args: { name }
            });
            await get().fetchNotifications();
        } catch (error) {
            console.error('Failed to mark notification as read:', error);
        }
    },

    markAllAsRead: async () => {
        try {
            await frappe.call({
                method: 'jcrm.api.notifications.mark_all_as_read',
                type: 'GET',
                args: {}
            });
            await get().fetchNotifications();
        } catch (error) {
            console.error('Failed to mark all notifications as read:', error);
        }
    }
}));

// ============================================
// Settings Store (with persistence)
// ============================================

export interface SettingsState {
    sidebarCollapsed: boolean;
    theme: 'light' | 'dark' | 'system';
    defaultView: 'list' | 'kanban' | 'calendar';
    lastLeadTab: string;
    lastDealTab: string;
    columnPreferences: Record<string, string[]>;

    setSidebarCollapsed: (collapsed: boolean) => void;
    setTheme: (theme: 'light' | 'dark' | 'system') => void;
    setDefaultView: (view: 'list' | 'kanban' | 'calendar') => void;
    setLastTab: (doctype: 'lead' | 'deal', tab: string) => void;
    setColumnPreferences: (doctype: string, columns: string[]) => void;
}

export const useSettingsStore = create<SettingsState>()(
    persist(
        (set) => ({
            sidebarCollapsed: false,
            theme: 'system',
            defaultView: 'list',
            lastLeadTab: 'activity',
            lastDealTab: 'activity',
            columnPreferences: {},

            setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
            setTheme: (theme) => set({ theme }),
            setDefaultView: (view) => set({ defaultView: view }),
            setLastTab: (doctype, tab) => {
                if (doctype === 'lead') {
                    set({ lastLeadTab: tab });
                } else {
                    set({ lastDealTab: tab });
                }
            },
            setColumnPreferences: (doctype, columns) => set((state) => ({
                columnPreferences: { ...state.columnPreferences, [doctype]: columns }
            }))
        }),
        {
            name: 'jcrm-settings'
        }
    )
);
