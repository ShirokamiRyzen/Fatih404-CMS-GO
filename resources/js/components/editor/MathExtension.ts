import { mergeAttributes, Node } from '@tiptap/core';
import katex from 'katex';

export interface MathEditPayload {
    latex: string;
    displayMode: boolean;
    pos: number;
}

export interface MathExtensionOptions {
    onEdit?: (payload: MathEditPayload) => void;
}

declare module '@tiptap/core' {
    interface Commands<ReturnType> {
        inlineMath: {
            insertInlineMath: (latex: string) => ReturnType;
        };
        blockMath: {
            insertBlockMath: (latex: string) => ReturnType;
        };
    }
}

function renderKatexToElement(el: HTMLElement, latex: string, displayMode: boolean) {
    if (!latex.trim()) {
        el.textContent = displayMode ? '$$ … $$' : '$ … $';
        return;
    }

    katex.render(latex, el, {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
    });
}

export const InlineMathExtension = Node.create<MathExtensionOptions>({
    name: 'inlineMath',
    inline: true,
    group: 'inline',
    atom: true,
    selectable: true,

    addOptions() {
        return {
            onEdit: undefined,
        };
    },

    addAttributes() {
        return {
            latex: {
                default: '',
                parseHTML: (el) => el.getAttribute('data-latex') || el.textContent || '',
                renderHTML: (attrs) => ({ 'data-latex': attrs.latex }),
            },
        };
    },

    parseHTML() {
        return [{ tag: 'span[data-type="inline-math"]' }, { tag: 'span[data-latex]' }];
    },

    renderHTML({ HTMLAttributes }) {
        return ['span', mergeAttributes(HTMLAttributes, { 'data-type': 'inline-math' })];
    },

    addNodeView() {
        return ({ node, getPos }) => {
            const dom = document.createElement('span');
            dom.className = 'tiptap-math-inline';
            dom.setAttribute('contenteditable', 'false');
            dom.title = 'Click to edit LaTeX formula';

            const latex = String(node.attrs.latex || '');
            renderKatexToElement(dom, latex, false);

            dom.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (typeof getPos === 'function') {
                    const pos = getPos();
                    if (typeof pos === 'number') {
                        this.options.onEdit?.({
                            latex: String(node.attrs.latex || ''),
                            displayMode: false,
                            pos,
                        });
                    }
                }
            });

            return { dom };
        };
    },

    addCommands() {
        return {
            insertInlineMath:
                (latex: string) =>
                ({ commands }) => {
                    return commands.insertContent({
                        type: this.name,
                        attrs: { latex },
                    });
                },
        };
    },
});

export const BlockMathExtension = Node.create<MathExtensionOptions>({
    name: 'blockMath',
    group: 'block',
    atom: true,
    selectable: true,

    addOptions() {
        return {
            onEdit: undefined,
        };
    },

    addAttributes() {
        return {
            latex: {
                default: '',
                parseHTML: (el) => el.getAttribute('data-latex') || el.textContent || '',
                renderHTML: (attrs) => ({ 'data-latex': attrs.latex }),
            },
        };
    },

    parseHTML() {
        return [{ tag: 'div[data-type="block-math"]' }, { tag: 'div[data-latex]' }];
    },

    renderHTML({ HTMLAttributes }) {
        return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'block-math' })];
    },

    addNodeView() {
        return ({ node, getPos }) => {
            const dom = document.createElement('div');
            dom.className = 'tiptap-math-block';
            dom.setAttribute('contenteditable', 'false');
            dom.title = 'Click to edit LaTeX formula';

            const latex = String(node.attrs.latex || '');
            renderKatexToElement(dom, latex, true);

            dom.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (typeof getPos === 'function') {
                    const pos = getPos();
                    if (typeof pos === 'number') {
                        this.options.onEdit?.({
                            latex: String(node.attrs.latex || ''),
                            displayMode: true,
                            pos,
                        });
                    }
                }
            });

            return { dom };
        };
    },

    addCommands() {
        return {
            insertBlockMath:
                (latex: string) =>
                ({ commands }) => {
                    return commands.insertContent({
                        type: this.name,
                        attrs: { latex },
                    });
                },
        };
    },
});
