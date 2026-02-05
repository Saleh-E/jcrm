export const typeString = ['Data', 'Long Text', 'Small Text', 'Text Editor', 'Text', 'Code'];
export const typeNumber = ['Float', 'Int', 'Currency', 'Percent'];
export const typeSelect = ['Select'];
export const typeLink = ['Link', 'Dynamic Link'];
export const typeCheck = ['Check'];
export const typeDate = ['Date', 'Datetime'];

export function getOperators(fieldtype: string) {
    let options: { label: string; value: string }[] = [];

    if (typeString.includes(fieldtype)) {
        options.push(
            { label: 'Equals', value: 'equals' },
            { label: 'Not Equals', value: 'not equals' },
            { label: 'Like', value: 'like' },
            { label: 'Not Like', value: 'not like' },
            { label: 'In', value: 'in' },
            { label: 'Not In', value: 'not in' },
            { label: 'Is', value: 'is' }
        );
    }

    if (typeNumber.includes(fieldtype)) {
        options.push(
            { label: 'Equals', value: 'equals' },
            { label: 'Not Equals', value: 'not equals' },
            { label: '>', value: '>' },
            { label: '<', value: '<' },
            { label: '>=', value: '>=' },
            { label: '<=', value: '<=' }
        );
    }

    if (typeSelect.includes(fieldtype)) {
        options.push(
            { label: 'Equals', value: 'equals' },
            { label: 'Not Equals', value: 'not equals' },
            { label: 'In', value: 'in' },
            { label: 'Not In', value: 'not in' },
            { label: 'Is', value: 'is' }
        );
    }

    if (typeLink.includes(fieldtype)) {
        options.push(
            { label: 'Equals', value: 'equals' },
            { label: 'Not Equals', value: 'not equals' },
            { label: 'Like', value: 'like' },
            { label: 'Not Like', value: 'not like' },
            { label: 'In', value: 'in' }
        );
    }

    if (typeCheck.includes(fieldtype)) {
        options.push({ label: 'Equals', value: 'equals' });
    }

    if (typeDate.includes(fieldtype)) {
        options.push(
            { label: 'Equals', value: 'equals' },
            { label: 'Not Equals', value: 'not equals' },
            { label: '>', value: '>' },
            { label: '<', value: '<' },
            { label: '>=', value: '>=' },
            { label: '<=', value: '<=' },
            { label: 'Between', value: 'between' }
        );
    }

    return options;
}

export function getDefaultOperator(fieldtype: string) {
    if (typeString.includes(fieldtype)) return 'like';
    if (typeDate.includes(fieldtype)) return 'between';
    return 'equals';
}
