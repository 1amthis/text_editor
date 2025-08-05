import { eventBus } from '../core/EventBus.js';

export class InlineSuggestions {
    constructor() {
        this.container = document.getElementById('inline-suggestions');
        this.currentSuggestion = null;
        this.suggestions = [];
        
        this.initialize();
        this.setupEventListeners();
    }

    initialize() {
        if (!this.container) {
            console.warn('Inline suggestions container not found');
            return;
        }
    }

    setupEventListeners() {
        // Listen for AI results
        eventBus.on('ai:result-ready', (data) => {
            this.showSuggestion(data);
        });

        // Listen for suggestion actions
        eventBus.on('suggestion:accept', () => {
            this.acceptCurrentSuggestion();
        });

        eventBus.on('suggestion:reject', () => {
            this.rejectCurrentSuggestion();
        });
    }

    showSuggestion(data) {
        const { original, result, action } = data;
        
        this.currentSuggestion = {
            id: Date.now().toString(),
            original,
            result,
            action,
            timestamp: new Date()
        };

        this.renderSuggestion(this.currentSuggestion);
        this.container.classList.remove('hidden');
    }

    renderSuggestion(suggestion) {
        const suggestionElement = document.createElement('div');
        suggestionElement.className = 'inline-suggestion';
        suggestionElement.dataset.suggestionId = suggestion.id;

        suggestionElement.innerHTML = `
            <div class="suggestion-header">
                <span class="suggestion-label">${this.getActionLabel(suggestion.action)}</span>
                <div class="suggestion-actions">
                    <button class="suggestion-btn accept" data-action="accept">✓ Accepter</button>
                    <button class="suggestion-btn edit" data-action="edit">✎ Modifier</button>
                    <button class="suggestion-btn reject" data-action="reject">✗ Rejeter</button>
                </div>
            </div>
            <div class="suggestion-content">${suggestion.result}</div>
        `;

        // Add event listeners to buttons
        const acceptBtn = suggestionElement.querySelector('[data-action="accept"]');
        const editBtn = suggestionElement.querySelector('[data-action="edit"]');
        const rejectBtn = suggestionElement.querySelector('[data-action="reject"]');

        acceptBtn.addEventListener('click', () => this.acceptSuggestion(suggestion.id));
        editBtn.addEventListener('click', () => this.editSuggestion(suggestion.id));
        rejectBtn.addEventListener('click', () => this.rejectSuggestion(suggestion.id));

        // Clear previous suggestions and add new one
        this.container.innerHTML = '';
        this.container.appendChild(suggestionElement);
    }

    getActionLabel(action) {
        const labels = {
            'improve': 'Amélioration',
            'correct': 'Correction',
            'concise': 'Version concise',
            'expand': 'Version développée',
            'bullets': 'Liste à puces',
            'email': 'Format email',
            'simplify': 'Vulgarisation',
            'custom': 'Instruction personnalisée'
        };
        return labels[action] || 'Suggestion IA';
    }

    acceptSuggestion(suggestionId) {
        const suggestion = this.currentSuggestion;
        if (suggestion && suggestion.id === suggestionId) {
            // Apply the suggestion to the editor
            eventBus.emit('editor:replace-selection', {
                newText: suggestion.result
            });
            
            this.hideSuggestion();
            this.showNotification('Suggestion appliquée', 'success');
        }
    }

    editSuggestion(suggestionId) {
        const suggestion = this.currentSuggestion;
        if (suggestion && suggestion.id === suggestionId) {
            const contentElement = this.container.querySelector('.suggestion-content');
            if (contentElement) {
                contentElement.contentEditable = true;
                contentElement.focus();
                contentElement.style.border = '1px dashed #4fd1c7';
                contentElement.style.borderRadius = '4px';
                contentElement.style.padding = '8px';
                
                // Update suggestion when editing is done
                contentElement.addEventListener('blur', () => {
                    suggestion.result = contentElement.textContent;
                    contentElement.contentEditable = false;
                    contentElement.style.border = 'none';
                    contentElement.style.padding = '0';
                }, { once: true });
            }
        }
    }

    rejectSuggestion(suggestionId) {
        this.hideSuggestion();
        this.showNotification('Suggestion rejetée', 'info');
    }

    acceptCurrentSuggestion() {
        if (this.currentSuggestion) {
            this.acceptSuggestion(this.currentSuggestion.id);
        }
    }

    rejectCurrentSuggestion() {
        if (this.currentSuggestion) {
            this.rejectSuggestion(this.currentSuggestion.id);
        }
    }

    hideSuggestion() {
        this.container.classList.add('hidden');
        this.container.innerHTML = '';
        this.currentSuggestion = null;
    }

    showNotification(message, type = 'info') {
        eventBus.emit('ui:show-notification', { message, type });
    }
}