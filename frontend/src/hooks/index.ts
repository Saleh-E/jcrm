"use client";

import { useEffect, useCallback } from 'react';
import {
    useViewsStore,
    useStatusesStore,
    useUsersStore,
    useNotificationsStore
} from '@/stores';

/**
 * Initialize all CRM stores on app load
 * This hook should be called once in the root layout or provider
 */
export function useCRMInit() {
    const fetchViews = useViewsStore(state => state.fetchViews);
    const fetchStatuses = useStatusesStore(state => state.fetchStatuses);
    const fetchUsers = useUsersStore(state => state.fetchUsers);
    const fetchNotifications = useNotificationsStore(state => state.fetchNotifications);

    useEffect(() => {
        // Initialize all stores in parallel
        Promise.all([
            fetchViews(),
            fetchStatuses(),
            fetchUsers(),
            fetchNotifications()
        ]).catch(console.error);
    }, [fetchViews, fetchStatuses, fetchUsers, fetchNotifications]);
}

/**
 * Hook for managing active tab state with localStorage persistence
 */
export function useActiveTabManager(doctype: 'lead' | 'deal', defaultTab: string = 'activity') {
    const storageKey = doctype === 'lead' ? 'lastLeadTab' : 'lastDealTab';

    const getActiveTab = useCallback(() => {
        if (typeof window === 'undefined') return defaultTab;
        return localStorage.getItem(storageKey) || defaultTab;
    }, [storageKey, defaultTab]);

    const setActiveTab = useCallback((tab: string) => {
        if (typeof window === 'undefined') return;
        localStorage.setItem(storageKey, tab);
        // Also update URL hash
        window.location.hash = tab;
    }, [storageKey]);

    return { getActiveTab, setActiveTab };
}

/**
 * Keyboard shortcuts hook
 * Matches Frappe CRM shortcuts for familiar UX
 */
interface ShortcutConfig {
    key: string;
    ctrl?: boolean;
    shift?: boolean;
    alt?: boolean;
    callback: () => void;
    description: string;
}

export function useKeyboardShortcuts(shortcuts: ShortcutConfig[], enabled: boolean = true) {
    useEffect(() => {
        if (!enabled) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            // Don't trigger shortcuts in input fields
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
                return;
            }

            for (const shortcut of shortcuts) {
                const keyMatch = e.key.toLowerCase() === shortcut.key.toLowerCase();
                const ctrlMatch = shortcut.ctrl ? (e.ctrlKey || e.metaKey) : true;
                const shiftMatch = shortcut.shift ? e.shiftKey : !e.shiftKey;
                const altMatch = shortcut.alt ? e.altKey : !e.altKey;

                if (keyMatch && ctrlMatch && shiftMatch && altMatch) {
                    e.preventDefault();
                    shortcut.callback();
                    break;
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [shortcuts, enabled]);
}

// Default CRM keyboard shortcuts
export function useCRMShortcuts(callbacks: {
    newLead?: () => void;
    newDeal?: () => void;
    newTask?: () => void;
    newNote?: () => void;
    search?: () => void;
    toggleSidebar?: () => void;
}) {
    const shortcuts: ShortcutConfig[] = [
        { key: 'l', shift: true, callback: callbacks.newLead || (() => { }), description: 'New Lead' },
        { key: 'd', shift: true, callback: callbacks.newDeal || (() => { }), description: 'New Deal' },
        { key: 't', shift: true, callback: callbacks.newTask || (() => { }), description: 'New Task' },
        { key: 'n', shift: true, callback: callbacks.newNote || (() => { }), description: 'New Note' },
        { key: '/', callback: callbacks.search || (() => { }), description: 'Search' },
        { key: 'b', ctrl: true, callback: callbacks.toggleSidebar || (() => { }), description: 'Toggle Sidebar' },
    ];

    useKeyboardShortcuts(shortcuts);
}

/**
 * Hook for document operations (like/unlike, assign, etc.)
 */
export function useDocument(doctype: string, docname: string) {
    const currentUser = useUsersStore(state => state.currentUser);

    const likeDoc = useCallback(async () => {
        const { frappe } = await import('@/lib/api/client');
        await frappe.call({
            method: 'frappe.desk.like.toggle_like',
            type: 'GET',
            args: { doctype, name: docname, add: 'Yes' }
        });
    }, [doctype, docname]);

    const unlikeDoc = useCallback(async () => {
        const { frappe } = await import('@/lib/api/client');
        await frappe.call({
            method: 'frappe.desk.like.toggle_like',
            type: 'GET',
            args: { doctype, name: docname, add: 'No' }
        });
    }, [doctype, docname]);

    const assignTo = useCallback(async (users: string[]) => {
        const { frappe } = await import('@/lib/api/client');
        for (const user of users) {
            await frappe.call({
                method: 'frappe.desk.form.assign_to.add',
                type: 'GET',
                args: {
                    doctype,
                    name: docname,
                    assign_to: [user],
                    notify: true
                }
            });
        }
    }, [doctype, docname]);

    const removeAssignment = useCallback(async (user: string) => {
        const { frappe } = await import('@/lib/api/client');
        await frappe.call({
            method: 'frappe.desk.form.assign_to.remove',
            type: 'GET',
            args: { doctype, name: docname, assign_to: user }
        });
    }, [doctype, docname]);

    return {
        likeDoc,
        unlikeDoc,
        assignTo,
        removeAssignment,
        currentUser
    };
}

/**
 * Hook for telephony/call functionality
 */
export function useTelephony() {
    const makeCall = useCallback(async (phoneNumber: string) => {
        const { frappe } = await import('@/lib/api/client');
        try {
            await frappe.call({
                method: 'jcrm.api.telephony.make_call',
                type: 'GET',
                args: { phone_number: phoneNumber }
            });
            return true;
        } catch (error) {
            console.error('Failed to initiate call:', error);
            return false;
        }
    }, []);

    const logCall = useCallback(async (data: {
        type: 'Incoming' | 'Outgoing' | 'Missed';
        from: string;
        to: string;
        duration?: number;
        reference_doctype?: string;
        reference_name?: string;
        note?: string;
    }) => {
        const { frappe } = await import('@/lib/api/client');
        try {
            await frappe.call({
                method: 'jcrm.api.telephony.log_call',
                type: 'GET',
                args: data
            });
            return true;
        } catch (error) {
            console.error('Failed to log call:', error);
            return false;
        }
    }, []);

    return { makeCall, logCall };
}

/**
 * Hook for WhatsApp functionality
 */
export function useWhatsApp() {
    const sendMessage = useCallback(async (
        phoneNumber: string,
        message: string,
        templateName?: string
    ) => {
        const { frappe } = await import('@/lib/api/client');
        try {
            await frappe.call({
                method: 'frappe_whatsapp.frappe_whatsapp.doctype.whatsapp_message.whatsapp_message.send',
                type: 'GET',
                args: {
                    to: phoneNumber,
                    message,
                    template: templateName
                }
            });
            return true;
        } catch (error) {
            console.error('Failed to send WhatsApp message:', error);
            return false;
        }
    }, []);

    const getTemplates = useCallback(async () => {
        const { frappe } = await import('@/lib/api/client');
        try {
            const templates = await frappe.call({
                method: 'frappe.client.get_list',
                type: 'GET',
                args: {
                    doctype: 'WhatsApp Templates',
                    fields: ['name', 'template_name', 'template'],
                    limit_page_length: 0
                }
            });
            return templates || [];
        } catch {
            return [];
        }
    }, []);

    return { sendMessage, getTemplates };
}

/**
 * Hook for Raven chat integration
 */
export function useRaven() {
    const openChannel = useCallback(async (channelName: string) => {
        // Open Raven channel in new window
        window.open(`/raven/channel/${channelName}`, '_blank');
    }, []);

    const mentionInChannel = useCallback(async (
        channelName: string,
        message: string,
        doctype?: string,
        docname?: string
    ) => {
        const { frappe } = await import('@/lib/api/client');
        try {
            await frappe.call({
                method: 'raven.api.messages.send_message',
                type: 'GET',
                args: {
                    channel: channelName,
                    text: message,
                    reference_doctype: doctype,
                    reference_name: docname
                }
            });
            return true;
        } catch {
            return false;
        }
    }, []);

    return { openChannel, mentionInChannel };
}
