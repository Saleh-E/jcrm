import { getApiUrl } from "@/lib/utils";

interface FrappeCallOptions {
    method: string;
    args?: Record<string, unknown>;
}

interface FrappeListOptions {
    doctype: string;
    fields?: string[];
    filters?: Record<string, unknown>;
    order_by?: string;
    limit_start?: number;
    limit_page_length?: number;
}

/**
 * Frappe API Client for JCRM
 */
class FrappeClient {
    private baseUrl: string;
    private csrfTokenPromise: Promise<string | null> | null = null;
    private cachedCsrfToken: string | null = null;

    constructor() {
        this.baseUrl = getApiUrl();
    }

    /**
     * Get CSRF token via multiple fallback methods
     */
    async getCsrfToken(): Promise<string | null> {
        // 1. Return cached token if available
        if (this.cachedCsrfToken) return this.cachedCsrfToken;

        // 2. Check window context (synchronous)
        const windowToken =
            (typeof window !== "undefined" && (window as any).csrf_token) ||
            (typeof window !== "undefined" && (window as any).frappe?.csrf_token);

        if (windowToken && windowToken !== "{{ csrf_token }}") {
            this.cachedCsrfToken = windowToken;
            return windowToken;
        }

        // 3. Check cookies (synchronous)
        if (typeof document !== "undefined") {
            const value = `; ${document.cookie}`;
            const parts = value.split(`; csrf_token=`);
            if (parts.length === 2) {
                const cookieToken = parts.pop()?.split(';').shift();
                if (cookieToken) {
                    this.cachedCsrfToken = cookieToken;
                    return cookieToken;
                }
            }
        }

        // 4. Fetch from API (asynchronous) - avoid multiple simultaneous fetches
        if (!this.csrfTokenPromise) {
            console.log("[JCRM API] Fetching CSRF token from API...");
            this.csrfTokenPromise = fetch(`${this.baseUrl}/api/method/jcrm.api.auth.get_csrf_token`, {
                method: "GET",
                headers: { Accept: "application/json" },
                credentials: "include"
            })
                .then(async res => {
                    console.log("[JCRM API] CSRF Fetch Status:", res.status);
                    if (!res.ok) {
                        const text = await res.text();
                        console.error("[JCRM API] CSRF Fetch Failed:", res.status, text);
                        throw new Error("CSRF API Failed");
                    }
                    return res.json();
                })
                .then(data => {
                    console.log("[JCRM API] CSRF Fetch Data:", data);
                    const token = data.message?.csrf_token || null;
                    if (token) {
                        console.log("[JCRM API] CSRF Token Acquired:", token);
                        this.cachedCsrfToken = token;
                        // Also update window to prevent future fetches
                        if (typeof window !== "undefined") {
                            (window as any).csrf_token = token;
                        }
                    } else {
                        console.warn("[JCRM API] CSRF Token missing in response message");
                    }
                    return token;
                })
                .catch(err => {
                    console.warn("[JCRM] Failed to fetch CSRF token:", err);
                    return null;
                })
                .finally(() => {
                    this.csrfTokenPromise = null;
                });
        }

        return this.csrfTokenPromise;
    }

    /**
     * Make a Frappe API call
     */
    async call<T = unknown>(options: FrappeCallOptions & { type?: "GET" | "POST" | "PUT" | "DELETE" }): Promise<T> {
        const { method, args, type = "POST" } = options;
        const csrfToken = await this.getCsrfToken();

        let url = `${this.baseUrl}/api/method/${method}`;

        console.log("[JCRM API]", type, method, "| CSRF Found:", !!csrfToken, "Token:", csrfToken);

        if (type === "GET") {
            // For GET, use query params
            const headers: Record<string, string> = { Accept: "application/json" };
            if (csrfToken) headers["X-Frappe-CSRF-Token"] = csrfToken;

            if (args) {
                const params = new URLSearchParams();
                Object.entries(args).forEach(([key, value]) => {
                    if (value !== undefined && value !== null) {
                        params.append(key, typeof value === "object" ? JSON.stringify(value) : String(value));
                    }
                });
                url += `?${params.toString()}`;
            }

            const response = await fetch(url, { method: "GET", headers, credentials: "include" });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`API call failed: ${errorText || response.statusText}`);
            }
            const data = await response.json();
            return data.message as T;
        } else {
            // For POST/PUT/DELETE, use JSON body
            const headers: Record<string, string> = {
                "Accept": "application/json",
                "Content-Type": "application/json; charset=utf-8",
                "X-Frappe-Site-Name": typeof window !== 'undefined' ? window.location.hostname : '',
            };

            if (csrfToken) {
                headers["X-Frappe-CSRF-Token"] = csrfToken;
            }

            const response = await fetch(url, {
                method: type, // "POST" | "PUT" | "DELETE"
                headers,
                credentials: "include",
                body: JSON.stringify(args || {}),
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error("[JCRM API] Call Failed. Status:", response.status, "Body:", errorText);
                let errorMessage = response.statusText;
                try {
                    const errorJson = JSON.parse(errorText);
                    errorMessage = errorJson.exception || errorJson.message || errorText;
                } catch {
                    errorMessage = errorText || response.statusText;
                }
                throw new Error(`API call failed: ${errorMessage}`);
            }

            const data = await response.json();
            return data.message as T;
        }
    }

    /**
     * Get a list of documents
     */
    async getList<T = unknown>(options: FrappeListOptions): Promise<T[]> {
        const csrfToken = await this.getCsrfToken();
        const headers: Record<string, string> = { Accept: "application/json" };
        if (csrfToken) headers["X-Frappe-CSRF-Token"] = csrfToken;

        const response = await fetch(
            `${this.baseUrl}/api/resource/${options.doctype}?${new URLSearchParams({
                fields: JSON.stringify(options.fields || ["*"]),
                filters: JSON.stringify(options.filters || []),
                order_by: options.order_by || "modified desc",
                limit_start: String(options.limit_start || 0),
                limit_page_length: String(options.limit_page_length || 20),
            })}`,
            {
                method: "GET",
                headers,
                credentials: "include",
            }
        );

        if (!response.ok) {
            throw new Error(`Failed to fetch ${options.doctype}: ${response.statusText}`);
        }

        const data = await response.json();
        return data.data as T[];
    }

    /**
     * Get a single document
     */
    async getDoc<T = unknown>(doctype: string, name: string): Promise<T> {
        const csrfToken = await this.getCsrfToken();
        const headers: Record<string, string> = { Accept: "application/json" };
        if (csrfToken) headers["X-Frappe-CSRF-Token"] = csrfToken;

        const response = await fetch(`${this.baseUrl}/api/resource/${doctype}/${name}`, {
            method: "GET",
            headers,
            credentials: "include",
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch ${doctype}/${name}: ${response.statusText}`);
        }

        const data = await response.json();
        return data.data as T;
    }

    /**
     * Create a new document
     */
    async createDoc<T = unknown>(
        doctype: string,
        doc: Record<string, unknown>
    ): Promise<T> {
        const csrfToken = await this.getCsrfToken();
        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            Accept: "application/json",
        };
        if (csrfToken) headers["X-Frappe-CSRF-Token"] = csrfToken;

        const response = await fetch(`${this.baseUrl}/api/resource/${doctype}`, {
            method: "POST",
            headers,
            credentials: "include",
            body: JSON.stringify(doc),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Failed to create ${doctype}: ${errorText || response.statusText}`);
        }

        const data = await response.json();
        return data.data as T;
    }

    /**
     * Update a document
     */
    async updateDoc<T = unknown>(
        doctype: string,
        name: string,
        doc: Record<string, unknown>
    ): Promise<T> {
        const csrfToken = await this.getCsrfToken();
        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            Accept: "application/json",
        };
        if (csrfToken) headers["X-Frappe-CSRF-Token"] = csrfToken;

        const response = await fetch(`${this.baseUrl}/api/resource/${doctype}/${name}`, {
            method: "PUT",
            headers,
            credentials: "include",
            body: JSON.stringify(doc),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Failed to update ${doctype}/${name}: ${errorText || response.statusText}`);
        }

        const data = await response.json();
        return data.data as T;
    }

    /**
     * Delete a document
     */
    async deleteDoc(doctype: string, name: string): Promise<void> {
        const csrfToken = await this.getCsrfToken();
        const headers: Record<string, string> = {
            Accept: "application/json",
        };
        if (csrfToken) headers["X-Frappe-CSRF-Token"] = csrfToken;

        const response = await fetch(`${this.baseUrl}/api/resource/${doctype}/${name}`, {
            method: "DELETE",
            headers,
            credentials: "include",
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Failed to delete ${doctype}/${name}: ${errorText || response.statusText}`);
        }
    }

    /**
     * Get current user session
     */
    async getSession(): Promise<{ user: string; full_name: string }> {
        return this.call({ method: "frappe.auth.get_logged_user" }).then(
            (user) => ({ user: user as string, full_name: user as string })
        );
    }
}

export const frappe = new FrappeClient();
