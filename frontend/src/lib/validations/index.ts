/**
 * JCRM Validations
 * Form validation utilities
 */

// Email validation
export function isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Phone validation
export function isValidPhone(phone: string): boolean {
    const phoneRegex = /^[\d\s\-\+\(\)]{7,20}$/;
    return phoneRegex.test(phone);
}

// URL validation
export function isValidUrl(url: string): boolean {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
}

// Required field
export function isRequired(value: unknown): boolean {
    if (value === null || value === undefined) return false;
    if (typeof value === 'string') return value.trim().length > 0;
    if (Array.isArray(value)) return value.length > 0;
    return true;
}

// Min length
export function minLength(value: string, min: number): boolean {
    return value.length >= min;
}

// Max length
export function maxLength(value: string, max: number): boolean {
    return value.length <= max;
}

// Number range
export function inRange(value: number, min: number, max: number): boolean {
    return value >= min && value <= max;
}

// Currency format
export function formatCurrency(value: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
    }).format(value);
}

// Date validation
export function isValidDate(date: string): boolean {
    const parsed = Date.parse(date);
    return !isNaN(parsed);
}

// Future date
export function isFutureDate(date: string): boolean {
    return new Date(date) > new Date();
}

// Past date
export function isPastDate(date: string): boolean {
    return new Date(date) < new Date();
}

// Form field validation result
export interface ValidationResult {
    valid: boolean;
    message?: string;
}

// Validate lead form
export function validateLead(data: {
    first_name?: string;
    email?: string;
    mobile_no?: string;
}): ValidationResult[] {
    const results: ValidationResult[] = [];

    if (!isRequired(data.first_name)) {
        results.push({ valid: false, message: 'First name is required' });
    }

    if (data.email && !isValidEmail(data.email)) {
        results.push({ valid: false, message: 'Invalid email format' });
    }

    if (data.mobile_no && !isValidPhone(data.mobile_no)) {
        results.push({ valid: false, message: 'Invalid phone format' });
    }

    return results;
}
