/**
 * JCRM Constants
 * Application-wide constants
 */

// Status Colors
export const STATUS_COLORS = {
    'New': 'blue',
    'Contacted': 'orange',
    'Qualified': 'yellow',
    'Converted': 'green',
    'Closed': 'gray',
    'Lost': 'red',
} as const;

// Lead Sources
export const LEAD_SOURCES = [
    'Website',
    'Referral',
    'Cold Call',
    'Advertisement',
    'Social Media',
    'Trade Show',
    'Email Campaign',
    'Partner',
    'Other',
] as const;

// Activity Types
export const ACTIVITY_TYPES = [
    'email',
    'call',
    'note',
    'task',
    'event',
    'whatsapp',
    'comment',
    'attachment',
    'status_change',
] as const;

// View Types
export const VIEW_TYPES = ['list', 'kanban', 'calendar'] as const;

// Pagination
export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

// Date Formats
export const DATE_FORMAT = 'YYYY-MM-DD';
export const DATETIME_FORMAT = 'YYYY-MM-DD HH:mm:ss';
export const DISPLAY_DATE_FORMAT = 'MMM D, YYYY';
export const DISPLAY_DATETIME_FORMAT = 'MMM D, YYYY h:mm A';

// API Endpoints
export const API_BASE = '/api/method';

// Keyboard Shortcuts
export const SHORTCUTS = {
    NEW_LEAD: { key: 'l', shift: true },
    NEW_DEAL: { key: 'd', shift: true },
    NEW_TASK: { key: 't', shift: true },
    NEW_NOTE: { key: 'n', shift: true },
    SEARCH: { key: '/' },
    TOGGLE_SIDEBAR: { key: 'b', ctrl: true },
} as const;
