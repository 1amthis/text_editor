import { eventBus } from '../core/EventBus.js';

export class CommandPalette {
    constructor() {
        this.element = document.getElementById('ai-command-palette');
        this.input = document.getElementById('command-input');
        this.selectionInfo = this.element.querySelector('.selection-info');
        
        this.isOpen = false;
        this.currentContext = null;
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        // Input handling
        this.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.executeCustomCommand();
            } else if (e.key === 'Escape') {
                this.close();
            }
        });

        // No quick action buttons anymore - they're in QuickActions component

        // Close on click outside
        document.addEventListener('click', (e) => {
            if (this.isOpen && !this.element.contains(e.target)) {
                this.close();
            }
        });

        // Event bus listeners
        eventBus.on('ai:command-palette-open', (data = {}) => {
            this.open(data);
        });

        eventBus.on('ai:custom-instruction', () => {
            this.openForCustomInstruction();
        });

        eventBus.on('ui:close-all-overlays', () => {
            this.close();
        });
    }

    open(options = {}) {
        const { initialText = '', context = null } = options;
        
        this.currentContext = context;
        this.input.value = initialText;
        this.input.placeholder = this.getPlaceholderText();
        
        // Update selection info
        if (context && context.selection) {
            const wordCount = context.selection.text.split(/\s+/).length;
            this.selectionInfo.textContent = `${wordCount} words selected`;
        }
        
        this.element.classList.remove('hidden');
        this.element.classList.add('visible');
        this.isOpen = true;
        
        // Focus and select all text if there's initial text
        setTimeout(() => {
            this.input.focus();
            if (initialText) {
                this.input.select();
            }
        }, 100);
    }

    close() {
        this.element.classList.add('hidden');
        this.element.classList.remove('visible');
        this.isOpen = false;
        this.currentContext = null;
        this.input.value = '';
    }

    openForCustomInstruction() {
        const editor = window.app.editor;
        const selection = editor.getSelection();
        
        if (!selection.hasSelection) {
            // If no selection, select current paragraph
            const paragraph = editor.getCurrentParagraph();
            if (paragraph.text.trim()) {
                editor.setSelection(paragraph.start, paragraph.end);
            } else {
                // No text to work with
                return;
            }
        }
        
        const context = {
            type: 'custom',
            selection: editor.getSelection(),
            paragraph: editor.getCurrentParagraph()
        };
        
        this.open({ initialText: '', context });
    }

    getPlaceholderText() {
        const editor = window.app.editor;
        const selection = editor.getSelection();
        
        if (selection.hasSelection) {
            return 'Tell AI what to do with the selected text...';
        } else {
            return 'Ask AI to do something...';
        }
    }

    async executeCustomCommand() {
        const command = this.input.value.trim();
        if (!command) return;
        
        const editor = window.app.editor;
        const aiService = window.app.aiService;
        
        if (!aiService.hasValidApiKey()) {
            eventBus.emit('ai:settings-required');
            return;
        }

        const selection = editor.getSelection();
        const paragraph = editor.getCurrentParagraph();
        
        try {
            this.showLoading();
            
            const result = await aiService.customAction(
                command,
                selection.text || paragraph.text,
                editor.getContent()
            );
            
            // Apply the result
            if (selection.hasSelection) {
                editor.replaceSelection(result);
            } else {
                // Show as suggestion
                eventBus.emit('ai:suggestion-ready', {
                    suggestion: result,
                    context: {
                        type: 'custom',
                        command,
                        selection,
                        paragraph
                    }
                });
            }
            
            this.close();
            
        } catch (error) {
            this.showError('Failed to execute command: ' + error.message);
        }
    }

    // Quick actions moved to separate QuickActions component

    showLoading() {
        this.input.placeholder = 'AI is working...';
        this.input.disabled = true;
        this.selectionInfo.textContent = 'AI is processing...';
    }

    showError(message) {
        this.input.placeholder = message;
        this.input.disabled = false;
        this.selectionInfo.textContent = 'Error occurred';
        
        // Reset after a few seconds
        setTimeout(() => {
            if (this.isOpen) {
                this.input.placeholder = this.getPlaceholderText();
                if (this.currentContext && this.currentContext.selection) {
                    const wordCount = this.currentContext.selection.text.split(/\s+/).length;
                    this.selectionInfo.textContent = `${wordCount} words selected`;
                }
            }
        }, 3000);
    }
}