import DOMPurify from 'dompurify';
import katex from 'katex';

const MATH_DELIMITER_REGEX = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\((.+?)\\\)|(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)\$/g;

function renderKatexHtml(latex: string, displayMode: boolean): string {
    return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
    });
}

function shouldSkipMathAncestor(node: Node): boolean {
    let parent = node.parentElement;
    while (parent) {
        const tag = parent.tagName;
        if (tag === 'CODE' || tag === 'PRE' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA') {
            return true;
        }
        if (
            parent.classList.contains('katex') ||
            parent.classList.contains('math-block') ||
            parent.classList.contains('math-inline')
        ) {
            return true;
        }
        parent = parent.parentElement;
    }
    return false;
}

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
            'data-type',
            'data-latex',
        ],
    });

    const template = document.createElement('template');
    template.innerHTML = clean;

    template.content.querySelectorAll('[data-latex]').forEach((el) => {
        const latex = (el.getAttribute('data-latex') || el.textContent || '').trim();
        const displayMode = el.getAttribute('data-type') === 'block-math' || el.tagName === 'DIV';
        const wrapper = document.createElement(displayMode ? 'div' : 'span');
        wrapper.className = displayMode ? 'math-block' : 'math-inline';
        wrapper.innerHTML = latex ? renderKatexHtml(latex, displayMode) : '';
        el.replaceWith(wrapper);
    });

    const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];
    let current = walker.nextNode();
    while (current) {
        if (!shouldSkipMathAncestor(current) && current.nodeValue && /[$\\]/.test(current.nodeValue)) {
            textNodes.push(current as Text);
        }
        current = walker.nextNode();
    }

    for (const textNode of textNodes) {
        const text = textNode.nodeValue || '';
        MATH_DELIMITER_REGEX.lastIndex = 0;
        let lastIndex = 0;
        let match: RegExpExecArray | null;
        let hasMatch = false;
        const fragment = document.createDocumentFragment();

        while ((match = MATH_DELIMITER_REGEX.exec(text)) !== null) {
            hasMatch = true;
            if (match.index > lastIndex) {
                fragment.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
            }

            const blockExpr = match[1] ?? match[2];
            const inlineExpr = match[3] ?? match[4];
            const displayMode = blockExpr !== undefined;
            const expr = (blockExpr ?? inlineExpr ?? '').trim();

            const span = document.createElement('span');
            span.className = displayMode ? 'math-block' : 'math-inline';
            span.innerHTML = renderKatexHtml(expr, displayMode);
            fragment.appendChild(span);

            lastIndex = match.index + match[0].length;
        }

        if (hasMatch) {
            if (lastIndex < text.length) {
                fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
            }
            textNode.parentNode?.replaceChild(fragment, textNode);
        }
    }

    template.content.querySelectorAll('table').forEach((table) => {
        if (table.parentElement?.classList.contains('prose-table-wrap')) return;
        const wrapper = document.createElement('div');
        wrapper.className = 'prose-table-wrap';
        table.parentNode?.insertBefore(wrapper, table);
        wrapper.appendChild(table);
    });

    return template.innerHTML;
}
