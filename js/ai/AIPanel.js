import { eventBus } from '../core/EventBus.js';

export class AIPanel {
    constructor(aiService) {
        this.aiService = aiService;
        this.currentResult = null;
        this.isProcessing = false;
        
        this.initialize();
        this.setupEventListeners();
    }

    initialize() {
        // Custom instruction elements
        this.customInstructionInput = document.getElementById('custom-instruction');
        this.executeCustomBtn = document.getElementById('execute-custom');
        
        // New primary action button and dropdown
        this.primaryActionBtn = document.getElementById('primary-ai-btn');
        this.moreActionsBtn = document.getElementById('more-actions-btn');
        this.actionsDropdown = document.getElementById('actions-dropdown');
        this.dropdownItems = document.querySelectorAll('.dropdown-item[data-action]');
        
        // Settings button
        this.aiSettingsBtn = document.getElementById('ai-settings');
        
        // Panel toggle buttons
        this.toggleDocsBtn = document.getElementById('toggle-docs-panel');
        this.toggleAIBtn = document.getElementById('toggle-ai-panel');
        this.focusModeBtn = document.getElementById('focus-mode-btn');
        
        this.setupNewActionButtons();
        this.setupCustomInstructions();
        this.setupSettingsModal();
        this.setupPanelControls();
    }

    setupNewActionButtons() {
        // Primary action button
        if (this.primaryActionBtn) {
            this.primaryActionBtn.addEventListener('click', () => {
                const action = this.primaryActionBtn.dataset.action;
                this.executeStandardAction(action);
            });
        }
        
        // Dropdown toggle
        if (this.moreActionsBtn) {
            this.moreActionsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleDropdown();
            });
        }
        
        // Dropdown items
        this.dropdownItems.forEach(item => {
            item.addEventListener('click', () => {
                const action = item.dataset.action;
                this.executeStandardAction(action);
                this.hideDropdown();
            });
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', () => {
            this.hideDropdown();
        });
    }

    setupPanelControls() {
        // Focus mode toggle
        if (this.focusModeBtn) {
            this.focusModeBtn.addEventListener('click', () => {
                this.toggleFocusMode();
            });
        }
        
        // Panel toggles
        if (this.toggleDocsBtn) {
            this.toggleDocsBtn.addEventListener('click', () => {
                this.togglePanel('documents');
            });
        }
        
        if (this.toggleAIBtn) {
            this.toggleAIBtn.addEventListener('click', () => {
                this.togglePanel('ai');
            });
        }
    }

    toggleDropdown() {
        if (this.actionsDropdown) {
            this.actionsDropdown.classList.toggle('hidden');
        }
    }

    hideDropdown() {
        if (this.actionsDropdown) {
            this.actionsDropdown.classList.add('hidden');
        }
    }

    toggleFocusMode() {
        const layout = document.querySelector('.scribe-layout');
        const isActive = layout.classList.contains('focus-mode');
        
        if (isActive) {
            layout.classList.remove('focus-mode');
            this.focusModeBtn.classList.remove('active');
        } else {
            layout.classList.add('focus-mode');
            this.focusModeBtn.classList.add('active');
        }
        
        eventBus.emit('ui:focus-mode-changed', { active: !isActive });
    }

    togglePanel(panelType) {
        const panel = document.querySelector(`.${panelType}-panel`);
        if (panel) {
            panel.classList.toggle('collapsed');
            eventBus.emit('ui:panel-toggled', { panel: panelType, collapsed: panel.classList.contains('collapsed') });
        }
    }

    setupCustomInstructions() {
        this.executeCustomBtn.addEventListener('click', () => {
            const instruction = this.customInstructionInput.value.trim();
            if (instruction) {
                this.executeCustomInstruction(instruction);
            }
        });

        // Execute on Enter key
        this.customInstructionInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.executeCustomBtn.click();
            }
        });
    }


    setupSettingsModal() {
        const modal = document.getElementById('ai-settings-modal');
        const closeBtn = document.getElementById('close-settings');
        const saveBtn = document.getElementById('save-api-key');
        const providerSelect = document.getElementById('llm-provider');
        const apiKeyInput = document.getElementById('api-key');

        if (!this.aiSettingsBtn) return;

        // Open settings
        this.aiSettingsBtn.addEventListener('click', () => {
            this.openAISettings();
        });

        if (!modal) return;

        // Close settings
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.closeAISettings();
            });
        }

        // Save API key
        if (saveBtn) {
            saveBtn.addEventListener('click', () => {
                const provider = providerSelect.value;
                const apiKey = apiKeyInput.value.trim();
                
                if (apiKey) {
                    this.aiService.setApiKey(provider, apiKey);
                    apiKeyInput.value = '';
                    this.showNotification('Clé API sauvegardée', 'success');
                    this.closeAISettings();
                } else {
                    this.showNotification('Veuillez entrer une clé API valide', 'error');
                }
            });
        }

        // Provider change
        if (providerSelect) {
            providerSelect.addEventListener('change', () => {
                const provider = providerSelect.value;
                this.aiService.setProvider(provider);
                if (apiKeyInput) {
                    apiKeyInput.placeholder = `Entrez votre clé API ${provider === 'openai' ? 'OpenAI' : 'Anthropic'}`;
                }
            });
        }

        // Close on click outside
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeAISettings();
            }
        });

        // Escape key to close
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
                this.closeAISettings();
            }
        });
    }

    setupEventListeners() {
        eventBus.on('editor:selection-changed', ({ selectedText, hasSelection }) => {
            this.updateUIForSelection(hasSelection);
        });
    }

    async executeStandardAction(action) {
        const selectedText = await this.getSelectedText();
        console.log('Selected text:', selectedText, 'Length:', selectedText.length);
        if (!selectedText) {
            this.showNotification('Veuillez sélectionner du texte', 'warning');
            return;
        }

        const actions = {
            correct: {
                prompt: 'Corrigez toutes les erreurs de grammaire, d\'orthographe et de ponctuation dans ce texte :',
                name: 'Correction'
            },
            improve: {
                prompt: 'Améliorez la rédaction de ce texte pour le rendre plus clair et engageant :',
                name: 'Amélioration'
            },
            concise: {
                prompt: 'Rendez ce texte plus concis tout en gardant les idées principales :',
                name: 'Rendre concis'
            },
            expand: {
                prompt: 'Développez et étoffez ce texte avec plus de détails :',
                name: 'Développement'
            },
            bullets: {
                prompt: 'Transformez ce texte en une liste à puces structurée :',
                name: 'Liste à puces'
            },
            email: {
                prompt: 'Formatez ce texte comme un email professionnel :',
                name: 'Format email'
            },
            simplify: {
                prompt: 'Simplifiez ce texte pour le rendre plus accessible au grand public :',
                name: 'Simplification'
            }
        };

        const actionConfig = actions[action];
        if (!actionConfig) return;

        await this.executeAIAction(actionConfig.prompt, selectedText, actionConfig.name);
    }

    async executeCustomInstruction(instruction) {
        const selectedText = await this.getSelectedText();
        const context = selectedText || await this.getDocumentContext();
        
        if (!context) {
            this.showNotification('Aucun contenu à traiter', 'warning');
            return;
        }

        await this.executeAIAction(instruction, selectedText, 'Instruction personnalisée');
    }

    async executeAIAction(prompt, selectedText, actionName = 'Amélioration') {
        if (this.isProcessing) return;
        
        this.isProcessing = true;
        this.showLoading();

        try {
            const context = await this.getDocumentContext();
            const result = await this.aiService.generateText(prompt, {
                context,
                selectedText,
                model: 'standard'
            });

            // Instead of showing in panel, show as diff in editor
            eventBus.emit('ai:show-diff', {
                originalText: selectedText || context,
                newText: result,
                action: actionName
            });

            this.customInstructionInput.value = '';
            this.hideLoading();
            
        } catch (error) {
            console.error('AI execution error:', error);
            this.showNotification(`Erreur IA: ${error.message}`, 'error');
            this.hideLoading();
        } finally {
            this.isProcessing = false;
        }
    }

    showLoading() {
        // Show loading indicator in the AI panel header
        const aiHeader = document.querySelector('.ai-header h3');
        if (aiHeader) {
            aiHeader.innerHTML = '<span class="ai-thinking">🤔 Cosmos réfléchit...</span>';
        }
        
        // Disable all AI buttons
        this.setAIButtonsState(true);
    }

    hideLoading() {
        // Restore normal header
        const aiHeader = document.querySelector('.ai-header h3');
        if (aiHeader) {
            aiHeader.textContent = 'Assistant IA';
        }
        
        // Re-enable AI buttons
        this.setAIButtonsState(false);
    }

    setAIButtonsState(disabled) {
        const aiButtons = document.querySelectorAll('.ai-action-btn, .agent-btn, #execute-custom');
        aiButtons.forEach(btn => {
            btn.disabled = disabled;
            btn.classList.toggle('loading', disabled);
        });
    }


    updateUIForSelection(hasSelection) {
        // Enable/disable primary action button based on selection
        if (this.primaryActionBtn) {
            this.primaryActionBtn.disabled = !hasSelection;
            this.primaryActionBtn.classList.toggle('disabled', !hasSelection);
        }

        // Enable/disable dropdown items based on selection
        if (this.dropdownItems) {
            this.dropdownItems.forEach(item => {
                item.disabled = !hasSelection;
                item.classList.toggle('disabled', !hasSelection);
            });
        }

        // Update custom instruction placeholder
        if (this.customInstructionInput) {
            if (hasSelection) {
                this.customInstructionInput.placeholder = 'Instruction pour le texte sélectionné...';
            } else {
                this.customInstructionInput.placeholder = 'Instruction pour tout le document...';
            }
        }
    }

    async getSelectedText() {
        return new Promise(resolve => {
            eventBus.emit('editor:get-selection', { callback: resolve });
        });
    }

    async getDocumentContext() {
        return new Promise(resolve => {
            eventBus.emit('editor:get-content', { callback: resolve });
        });
    }

    openAISettings() {
        const modal = document.getElementById('ai-settings-modal');
        const providerSelect = document.getElementById('llm-provider');
        
        if (modal) {
            if (providerSelect) {
                providerSelect.value = this.aiService.currentProvider;
            }
            modal.classList.remove('hidden');
            modal.classList.add('visible');
        }
    }

    closeAISettings() {
        const modal = document.getElementById('ai-settings-modal');
        if (modal) {
            modal.classList.add('hidden');
            modal.classList.remove('visible');
        }
    }

    showNotification(message, type = 'info') {
        // Simple notification system - could be enhanced
        console.log(`${type.toUpperCase()}: ${message}`);
        
        // You could implement a toast notification system here
        // For now, we'll use a simple approach
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }
}