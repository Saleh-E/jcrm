import { useQuery } from '@tanstack/react-query';
import { frappe } from '@/lib/api/client';

export interface DocField {
    fieldname: string;
    label: string;
    fieldtype: string;
    options?: string;
    reqd?: number;
    hidden?: number;
    read_only?: number;
    in_list_view?: number;
    in_standard_filter?: number;
    in_global_search?: number;
}

export interface DocTypeMeta {
    name: string;
    module: string;
    fields: DocField[];
    permissions?: any[]; // Allow any for now
    is_submittable?: number;
    [key: string]: any;
}

export interface DocTypeResponse {
    docs: DocTypeMeta[];
    user_settings: string;
    // ... potentially other fields
}

export interface UseDocTypeResult {
    meta: DocTypeMeta | null;
    fields: DocField[];
    userSettings: any;
    loading: boolean;
    error: unknown;
    getField: (fieldname: string) => DocField | undefined;
}

export function useDocType(doctype: string): UseDocTypeResult {
    const { data, isLoading, error } = useQuery<DocTypeResponse>({
        queryKey: ['doctype', doctype],
        queryFn: async () => {
            const response = await frappe.call<DocTypeResponse>({
                method: 'jcrm.api.doc.get_doctype_meta',
                type: 'GET',
                args: {
                    doctype: doctype
                }
            });
            return response;
        },
        staleTime: 0, // Disable cache for debugging
        enabled: !!doctype
    });

    const meta = data?.docs?.[0] || null;

    // Filter out structural fields for column selection
    const fields = meta?.fields.filter((f: DocField) =>
        !['Section Break', 'Column Break', 'Tab Break', 'HTML', 'Button', 'Table'].includes(f.fieldtype)
        && !f.hidden
    ) || [];

    const getField = (fieldname: string) => fields.find((f: DocField) => f.fieldname === fieldname);

    return {
        meta,
        fields,
        userSettings: data?.user_settings ? JSON.parse(data.user_settings) : null,
        loading: isLoading,
        error,
        getField
    };
}
