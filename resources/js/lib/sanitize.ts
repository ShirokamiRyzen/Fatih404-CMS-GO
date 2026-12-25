import DOMPurify from 'dompurify';

export function sanitizeArticleHtml(html: string): string {
    if (typeof window === 'undefined') return html;

    return DOMPurify.sanitize(html, {
        ADD_TAGS: [
            'iframe',
            'video',
            'source',
            'figure',
            'figcaption',
            'details',
            'summary',
            'mark',
            'kbd',
        ],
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
}
