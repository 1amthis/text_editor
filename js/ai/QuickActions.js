import { eventBus } from '../core/EventBus.js';

export class QuickActions {
    constructor() {
        this.element = document.getElementById('ai-quick-actions');
        this.actions = [
            { id: 'improve', label: '✨ Improve', description: 'Make text better' },
            { id: 'fix-grammar', label: '📝 Fix Grammar', description: 'Fix spelling & grammar' },
            { id: 'summarize', label: '📋 Summarize', description: 'Create summary' },
            { id: 'explain', label: '💡 Explain', description: 'Explain what this means' },
            { id: 'translate', label: '🌍 Translate', description: 'Translate to another language' },
            { id: 'professional', label: '👔 Make Professional', description: 'More formal tone' },
            { id: 'casual', label: '😊 Make Casual', description: 'More friendly tone' },
            { id: 'shorter', label: '✂️ Make Shorter', description: 'Reduce length' },
            { id: 'longer', label: '📝 Make Longer', description: 'Add more detail' }
        ];
        
        this.isOpen = false;
        this.selectedIndex = 0;
        
        this.initializeEventListeners();
        this.createQuickActionsUI();
    }

    createQuickActionsUI() {
        // Create the quick actions overlay if it doesn't exist
        if (!this.element) {
            this.element = document.createElement('div');
            this.element.id = 'ai-quick-actions';
            this.element.className = 'quick-actions-overlay hidden';
            document.body.appendChild(this.element);
        }

        this.element.innerHTML = `
            <div class="quick-actions-content">
                <div class="quick-actions-header">
                    <h3>Quick AI Actions</h3>
                    <div class="selection-info"></div>
                </div>
                <div class="actions-grid">
                    ${this.actions.map((action, index) => `
                        <button class="quick-action-btn" data-action="${action.id}" data-index="${index}">
                            <span class="action-label">${action.label}</span>
                            <span class="action-description">${action.description}</span>
                        </button>
                    `).join('')}
                </div>
                <div class="quick-actions-footer">
                    <span class="hint">Press Ctrl+E for custom instructions</span>
                </div>
            </div>
        `;

        this.actionButtons = this.element.querySelectorAll('.quick-action-btn');
        this.selectionInfo = this.element.querySelector('.selection-info');
    }

    initializeEventListeners() {
        // Main trigger
        eventBus.on('ai:quick-actions', () => {
            this.open();
        });

        // Close overlays
        eventBus.on('ui:close-all-overlays', () => {
            this.close();
        });

        // Handle clicks when element exists
        document.addEventListener('click', (e) => {
            if (!this.isOpen) return;
            
            const actionBtn = e.target.closest('.quick-action-btn');
            if (actionBtn) {
                const action = actionBtn.getAttribute('data-action');
                this.executeAction(action);
                return;
            }
            
            // Close if clicking outside
            if (!this.element.contains(e.target)) {
                this.close();
            }
        });

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (!this.isOpen) return;
            
            switch (e.key) {
                case 'Escape':
                    this.close();
                    break;
                case 'ArrowRight':
                case 'ArrowDown':
                    e.preventDefault();
                    this.moveSelection(1);
                    break;
                case 'ArrowLeft':
                case 'ArrowUp':
                    e.preventDefault();
                    this.moveSelection(-1);
                    break;
                case 'Enter':
                    e.preventDefault();
                    this.executeSelectedAction();
                    break;
            }
        });
    }

    open() {
        const editor = window.app.editor;
        const selection = editor.getSelection();
        
        // Update selection info
        if (selection.hasSelection) {
            const wordCount = selection.text.split(/\s+/).length;
            this.selectionInfo.textContent = `${wordCount} words selected`;
        } else {
            const paragraph = editor.getCurrentParagraph();
            if (paragraph.text.trim()) {
                this.selectionInfo.textContent = 'Current paragraph selected';
                // Auto-select paragraph
                editor.setSelection(paragraph.start, paragraph.end);
            } else {
                this.selectionInfo.textContent = 'No text to work with';
                return;
            }
        }
        
        this.selectedIndex = 0;
        this.updateSelection();
        this.element.classList.remove('hidden');
        this.element.classList.add('visible');
        this.isOpen = true;
    }

    close() {
        this.element.classList.add('hidden');
        this.element.classList.remove('visible');
        this.isOpen = false;
    }

    moveSelection(direction) {
        this.selectedIndex = (this.selectedIndex + direction + this.actions.length) % this.actions.length;
        this.updateSelection();
    }

    updateSelection() {
        this.actionButtons.forEach((btn, index) => {
            btn.classList.toggle('selected', index === this.selectedIndex);
        });
    }

    executeSelectedAction() {
        const action = this.actions[this.selectedIndex];
        this.executeAction(action.id);
    }

    async executeAction(actionId) {
        const editor = window.app.editor;
        const aiService = window.app.aiService;
        
        if (!aiService.hasValidApiKey()) {
            eventBus.emit('ai:settings-required');
            return;
        }

        const selection = editor.getSelection();
        if (!selection.hasSelection) {
            this.close();
            return;
        }

        try {
            this.showLoading(actionId);
            
            let result;
            switch (actionId) {
                case 'improve':
                    result = await aiService.improveText(selection.text);
                    break;
                case 'fix-grammar':
                    result = await aiService.fixGrammar(selection.text);
                    break;
                case 'summarize':
                    result = await aiService.summarize(selection.text);
                    break;
                case 'explain':
                    result = await aiService.explain(selection.text);
                    break;
                case 'translate':
                    const language = prompt('Translate to which language?', 'Spanish');
                    if (!language) return;
                    result = await aiService.translate(selection.text, language);
                    break;
                case 'professional':
                    result = await aiService.customAction('Rewrite this in a more professional, formal tone', selection.text);
                    break;
                case 'casual':
                    result = await aiService.customAction('Rewrite this in a more casual, friendly tone', selection.text);
                    break;
                case 'shorter':
                    result = await aiService.customAction('Make this text shorter while keeping the main points', selection.text);
                    break;
                case 'longer':
                    result = await aiService.customAction('Expand this text with more details and examples', selection.text);
                    break;
                default:
                    throw new Error(`Unknown action: ${actionId}`);
            }
            
            editor.replaceSelection(result);
            this.close();
            
        } catch (error) {
            this.showError('Failed to execute action: ' + error.message);
        }
    }

    showLoading(actionId) {
        const action = this.actions.find(a => a.id === actionId);
        this.selectionInfo.textContent = `${action.label} - AI is working...`;
        this.actionButtons.forEach(btn => btn.disabled = true);
    }

    showError(message) {
        this.selectionInfo.textContent = message;
        this.actionButtons.forEach(btn => btn.disabled = false);
        
        setTimeout(() => {
            if (this.isOpen) {
                this.selectionInfo.textContent = 'Select an action';
            }
        }, 3000);
    }
}