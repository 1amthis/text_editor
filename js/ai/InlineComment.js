import { eventBus } from '../core/EventBus.js';

export class InlineComment {
    constructor() {
        this.element = document.getElementById('ai-inline-comment');
        this.contentElement = this.element.querySelector('.comment-text');
        this.applyBtn = this.element.querySelector('.apply-btn');
        this.dismissBtn = this.element.querySelector('.dismiss-btn');
        
        this.currentComment = null;
        this.currentContext = null;
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        this.applyBtn.addEventListener('click', () => {
            this.applyComment();
        });

        this.dismissBtn.addEventListener('click', () => {
            this.dismiss();
        });

        // Event bus listeners
        eventBus.on('ai:comment-selection', () => {
            this.commentSelection();
        });

        eventBus.on('ui:close-all-overlays', () => {
            this.hide();
        });

        // Auto-position on scroll
        eventBus.on('editor:scroll', () => {
            if (this.isVisible()) {
                this.updatePosition();
            }
        });
    }

    async commentSelection() {
        const editor = window.app.editor;
        const aiService = window.app.aiService;
        
        if (!aiService.hasValidApiKey()) {
            eventBus.emit('ai:settings-required');
            return;
        }

        const selection = editor.getSelection();
        
        if (!selection.hasSelection) {
            // Select current paragraph if nothing is selected
            const paragraph = editor.getCurrentParagraph();
            if (paragraph.text.trim()) {
                editor.setSelection(paragraph.start, paragraph.end);
            } else {
                return;
            }
        }
        
        const updatedSelection = editor.getSelection();
        const paragraph = editor.getCurrentParagraph();
        
        try {
            this.showLoading(updatedSelection);
            
            // Generate a helpful comment/suggestion about the selected text
            const comment = await aiService.generateText(
                `Analyze this text and provide a helpful comment, suggestion, or insight. Be concise but valuable:

"${updatedSelection.text}"

Provide constructive feedback, potential improvements, or explanations that would help the writer.`,
                {
                    context: paragraph.text,
                    selectedText: updatedSelection.text,
                    model: 'standard'
                }
            );
            
            this.showComment(comment, {
                type: 'analysis',
                selection: updatedSelection,
                paragraph
            });
            
        } catch (error) {
            this.showError('Failed to generate comment: ' + error.message, updatedSelection);
        }
    }

    showComment(comment, context) {
        this.currentComment = comment;
        this.currentContext = context;
        
        this.contentElement.textContent = comment;
        this.element.classList.remove('loading', 'error');
        
        this.positionNearSelection(context.selection);
        this.show();
    }

    showLoading(selection) {
        this.contentElement.textContent = 'AI is analyzing...';
        this.element.classList.add('loading');
        this.element.classList.remove('error');
        
        this.positionNearSelection(selection);
        this.show();
    }

    showError(message, selection) {
        this.contentElement.textContent = message;
        this.element.classList.add('error');
        this.element.classList.remove('loading');
        
        this.positionNearSelection(selection);
        this.show();
    }

    positionNearSelection(selection) {
        const editor = window.app.editor;
        const editorRect = editor.element.getBoundingClientRect();
        
        // Calculate approximate position based on selection
        const textLines = editor.getContent().substring(0, selection.start).split('\n');
        const lineNumber = textLines.length;
        const lineHeight = 20; // Approximate line height
        
        const x = editorRect.right - 300; // Position on the right side
        const y = editorRect.top + (lineNumber * lineHeight) + 10;
        
        // Ensure it stays within viewport
        const viewportHeight = window.innerHeight;
        const commentHeight = 100; // Approximate comment height
        
        const finalY = Math.min(y, viewportHeight - commentHeight - 20);
        const finalX = Math.max(x, editorRect.left + 20);
        
        this.element.style.left = finalX + 'px';
        this.element.style.top = finalY + 'px';
    }

    updatePosition() {
        if (this.currentContext && this.currentContext.selection) {
            this.positionNearSelection(this.currentContext.selection);
        }
    }

    applyComment() {
        if (!this.currentComment || !this.currentContext) return;
        
        // For comments, we can offer to incorporate the feedback
        const editor = window.app.editor;
        const selection = this.currentContext.selection;
        
        // Open command palette with suggestion to improve based on the comment
        eventBus.emit('ai:command-palette-open', {
            initialText: `Improve this text based on this feedback: "${this.currentComment}"`,
            context: this.currentContext
        });
        
        this.hide();
    }

    dismiss() {
        eventBus.emit('ai:comment-dismissed', {
            comment: this.currentComment,
            context: this.currentContext
        });
        
        this.hide();
    }

    show() {
        this.element.classList.remove('hidden');
        this.element.classList.add('visible');
    }

    hide() {
        this.element.classList.add('hidden');
        this.element.classList.remove('visible', 'loading', 'error');
        this.currentComment = null;
        this.currentContext = null;
    }

    isVisible() {
        return !this.element.classList.contains('hidden');
    }
}