import DOMPurify from 'dompurify';

export function sanitizeArticleHtml(html: string): string {
    if (typeof window === 'undefined') return html;

    const clean = DOMPurify.sanitize(html, {
        ADD_TAGS: ['iframe', 'video', 'source', 'figure', 'figcaption', 'details', 'summary', 'mark', 'kbd'],
        ADD_ATTR: [
            'allow',
            'allowfullscreen',
            'controls',
            'playsinline',
            'frameborder',
            'target',
            'rel',
            'loading',
            'open',
            'colspan',
            'rowspan',
            'class',
            'style',
        ],
    });

    const template = document.createElement('template');
    template.innerHTML = clean;

    template.content.querySelectorAll('table').forEach((table) => {
        if (table.parentElement?.classList.contains('prose-table-wrap')) return;
        const wrapper = document.createElement('div');
        wrapper.className = 'prose-table-wrap';
        table.parentNode?.insertBefore(wrapper, table);
        wrapper.appendChild(table);
    });

    return template.innerHTML;
}
