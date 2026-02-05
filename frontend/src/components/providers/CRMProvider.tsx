"use client";

import React, { useEffect, createContext, useContext, useState } from 'react';
import {
    useViewsStore,
    useStatusesStore,
    useUsersStore,
    useNotificationsStore
} from '@/stores';

interface CRMContextType {
    initialized: boolean;
    loading: boolean;
    error: string | null;
}

const CRMContext = createContext<CRMContextType>({
    initialized: false,
    loading: true,
    error: null
});

export function useCRM() {
    return useContext(CRMContext);
}

interface CRMProviderProps {
    children: React.ReactNode;
}

/**
 * CRMProvider - Initializes all CRM stores and provides context
 * Should wrap the entire app or CRM section
 */
export function CRMProvider({ children }: CRMProviderProps) {
    const [initialized, setInitialized] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Get fetch functions from stores
    const fetchViews = useViewsStore(state => state.fetchViews);
    const fetchStatuses = useStatusesStore(state => state.fetchStatuses);
    const fetchUsers = useUsersStore(state => state.fetchUsers);
    const fetchNotifications = useNotificationsStore(state => state.fetchNotifications);

    useEffect(() => {
        async function initializeStores() {
            try {
                setLoading(true);
                setError(null);

                // Initialize all stores in parallel
                await Promise.all([
                    fetchStatuses(),  // Critical - needed for status colors
                    fetchUsers(),     // Critical - needed for user info
                    fetchViews(),     // Important - for saved views
                    fetchNotifications() // Nice to have
                ]);

                setInitialized(true);
            } catch (err) {
                console.error('Failed to initialize CRM stores:', err);
                setError((err as Error).message);
            } finally {
                setLoading(false);
            }
        }

        initializeStores();
    }, [fetchViews, fetchStatuses, fetchUsers, fetchNotifications]);

    // Periodic refresh of notifications (every 30s)
    useEffect(() => {
        if (!initialized) return;

        const interval = setInterval(() => {
            fetchNotifications().catch(console.error);
        }, 30000);

        return () => clearInterval(interval);
    }, [initialized, fetchNotifications]);

    return (
        <CRMContext.Provider value={{ initialized, loading, error }}>
            {children}
        </CRMContext.Provider>
    );
}

export default CRMProvider;
