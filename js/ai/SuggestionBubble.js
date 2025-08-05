import { eventBus } from '../core/EventBus.js';

export class SuggestionBubble {
    constructor() {
        this.element = document.getElementById('ai-suggestion-bubble');
        this.contentElement = this.element.querySelector('.suggestion-text');
        this.acceptBtn = this.element.querySelector('.accept-btn');
        this.rejectBtn = this.element.querySelector('.reject-btn');
        this.editBtn = this.element.querySelector('.edit-btn');
        
        this.currentSuggestion = null;
        this.currentContext = null;
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        this.acceptBtn.addEventListener('click', () => {
            this.acceptSuggestion();
        });

        this.rejectBtn.addEventListener('click', () => {
            this.rejectSuggestion();
        });

        this.editBtn.addEventListener('click', () => {
            this.editSuggestion();
        });

        // Close on escape or click outside
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isVisible()) {
                this.hide();
            }
        });

        document.addEventListener('click', (e) => {
            if (this.isVisible() && !this.element.contains(e.target)) {
                this.hide();
            }
        });

        // Listen for AI events
        eventBus.on('ai:suggest-at-cursor', () => {
            this.suggestAtCursor();
        });

        eventBus.on('ai:suggestion-ready', ({ suggestion, context }) => {
            this.showSuggestion(suggestion, context);
        });

        eventBus.on('ui:close-all-overlays', () => {
            this.hide();
        });
    }

    async suggestAtCursor() {
        const editor = window.app.editor;
        const aiService = window.app.aiService;
        
        if (!aiService.hasValidApiKey()) {
            eventBus.emit('ai:settings-required');
            return;
        }

        const selection = editor.getSelection();
        const paragraph = editor.getCurrentParagraph();
        
        // Position the bubble near the cursor
        this.positionNearCursor();
        
        try {
            this.showLoading();
            
            let suggestion;
            if (selection.hasSelection) {
                // Improve selected text
                suggestion = await aiService.improveText(selection.text, paragraph.text);
            } else {
                // Continue writing from cursor position
                const beforeCursor = editor.getContent().substring(0, selection.start);
                const lastSentences = this.getLastSentences(beforeCursor, 2);
                
                suggestion = await aiService.generateText(
                    `Continue writing from this point. Write 1-2 sentences that naturally follow:`,
                    {
                        context: paragraph.text,
                        selectedText: lastSentences,
                        model: 'fast'
                    }
                );
            }
            
            this.showSuggestion(suggestion, {
                type: selection.hasSelection ? 'improve' : 'continue',
                selection,
                paragraph
            });
            
        } catch (error) {
            this.showError('Failed to generate suggestion: ' + error.message);
        }
    }

    getLastSentences(text, count = 2) {
        const sentences = text.split(/[.!?]+/).filter(s => s.trim());
        return sentences.slice(-count).join('. ') + '.';
    }

    showSuggestion(suggestion, context) {
        this.currentSuggestion = suggestion;
        this.currentContext = context;
        
        this.contentElement.textContent = suggestion;
        this.element.classList.remove('loading', 'error');
        this.show();
    }

    showLoading() {
        this.contentElement.textContent = 'AI is thinking...';
        this.element.classList.add('loading');
        this.element.classList.remove('error');
        this.show();
    }

    showError(message) {
        this.contentElement.textContent = message;
        this.element.classList.add('error');
        this.element.classList.remove('loading');
        this.show();
    }

    acceptSuggestion() {
        if (!this.currentSuggestion || !this.currentContext) return;
        
        const editor = window.app.editor;
        const context = this.currentContext;
        
        if (context.type === 'improve' && context.selection.hasSelection) {
            // Replace selected text
            editor.replaceSelection(this.currentSuggestion);
        } else if (context.type === 'continue') {
            // Insert at cursor
            editor.insertAtCursor(' ' + this.currentSuggestion);
        }
        
        eventBus.emit('ai:suggestion-accepted', {
            suggestion: this.currentSuggestion,
            context: this.currentContext
        });
        
        this.hide();
    }

    rejectSuggestion() {
        eventBus.emit('ai:suggestion-rejected', {
            suggestion: this.currentSuggestion,
            context: this.currentContext
        });
        
        this.hide();
    }

    editSuggestion() {
        if (!this.currentSuggestion) return;
        
        // Open command palette with current suggestion for editing
        eventBus.emit('ai:command-palette-open', {
            initialText: `Edit this suggestion: "${this.currentSuggestion}"`,
            context: this.currentContext
        });
        
        this.hide();
    }

    positionNearCursor() {
        const editor = window.app.editor;
        const editorRect = editor.element.getBoundingClientRect();
        
        // Simple positioning - could be enhanced to follow actual cursor
        const x = editorRect.left + editorRect.width * 0.7;
        const y = editorRect.top + 100;
        
        this.element.style.left = x + 'px';
        this.element.style.top = y + 'px';
    }

    show() {
        this.element.classList.remove('hidden');
        this.element.classList.add('visible');
    }

    hide() {
        this.element.classList.add('hidden');
        this.element.classList.remove('visible', 'loading', 'error');
        this.currentSuggestion = null;
        this.currentContext = null;
    }

    isVisible() {
        return !this.element.classList.contains('hidden');
    }
}