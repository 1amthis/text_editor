import { eventBus } from './core/EventBus.js';
import { Editor } from './core/Editor.js';
import { AIService } from './ai/AIService.js';
import { SuggestionBubble } from './ai/SuggestionBubble.js';
import { CommandPalette } from './ai/CommandPalette.js';
import { QuickActions } from './ai/QuickActions.js';
import { InlineComment } from './ai/InlineComment.js';
import { KeyboardShortcuts } from './ui/KeyboardShortcuts.js';
import { StatusBar } from './ui/StatusBar.js';
import { FileManager } from './file/FileManager.js';

class App {
    constructor() {
        this.editor = null;
        this.aiService = null;
        this.suggestionBubble = null;
        this.commandPalette = null;
        this.quickActions = null;
        this.inlineComment = null;
        this.keyboardShortcuts = null;
        this.statusBar = null;
        this.fileManager = null;
        
        this.initialize();
    }

    async initialize() {
        try {
            // Initialize core components
            this.editor = new Editor();
            this.aiService = new AIService();
            
            // Initialize UI components
            this.statusBar = new StatusBar();
            this.fileManager = new FileManager();
            this.keyboardShortcuts = new KeyboardShortcuts();
            
            // Initialize AI components
            this.suggestionBubble = new SuggestionBubble();
            this.commandPalette = new CommandPalette();
            this.quickActions = new QuickActions();
            this.inlineComment = new InlineComment();
            
            // Setup global event listeners
            this.setupGlobalEventListeners();
            
            // Initialize AI service
            await this.aiService.initialize();
            
            // Setup AI settings modal
            this.setupAISettingsModal();
            
            console.log('LLM Text Editor initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize app:', error);
            this.showError('Failed to initialize the application');
        }
    }

    setupGlobalEventListeners() {
        // AI settings events
        eventBus.on('ai:settings-required', () => {
            this.openAISettings();
        });

        // Global UI events
        eventBus.on('ui:close-all-overlays', () => {
            this.closeAllOverlays();
        });

        // Error handling
        eventBus.on('ai:error', ({ error }) => {
            this.showError('AI Error: ' + error);
        });

        // Success notifications
        eventBus.on('ai:suggestion-accepted', () => {
            this.showSuccess('AI suggestion applied');
        });
    }

    setupAISettingsModal() {
        const modal = document.getElementById('ai-settings-modal');
        const settingsBtn = document.getElementById('ai-settings');
        const closeBtn = document.getElementById('close-settings');
        const saveBtn = document.getElementById('save-api-key');
        const providerSelect = document.getElementById('llm-provider');
        const apiKeyInput = document.getElementById('api-key');

        // Open settings
        settingsBtn.addEventListener('click', () => {
            this.openAISettings();
        });

        // Close settings
        closeBtn.addEventListener('click', () => {
            this.closeAISettings();
        });

        // Save API key
        saveBtn.addEventListener('click', () => {
            const provider = providerSelect.value;
            const apiKey = apiKeyInput.value.trim();
            
            if (apiKey) {
                this.aiService.setApiKey(provider, apiKey);
                apiKeyInput.value = '';
                this.showSuccess('API key saved');
                this.closeAISettings();
            } else {
                this.showError('Please enter a valid API key');
            }
        });

        // Provider change
        providerSelect.addEventListener('change', () => {
            const provider = providerSelect.value;
            this.aiService.setProvider(provider);
            apiKeyInput.placeholder = `Enter your ${provider === 'openai' ? 'OpenAI' : 'Anthropic'} API key`;
        });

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

    openAISettings() {
        const modal = document.getElementById('ai-settings-modal');
        const providerSelect = document.getElementById('llm-provider');
        
        providerSelect.value = this.aiService.currentProvider;
        modal.classList.remove('hidden');
        modal.classList.add('visible');
    }

    closeAISettings() {
        const modal = document.getElementById('ai-settings-modal');
        modal.classList.add('hidden');
        modal.classList.remove('visible');
    }

    closeAllOverlays() {
        this.suggestionBubble.hide();
        this.commandPalette.close();
        this.quickActions.close();
        this.inlineComment.hide();
        this.closeAISettings();
    }

    showError(message) {
        // Simple error notification - could be enhanced with a proper notification system
        console.error(message);
        
        // Temporary status update
        const statusElement = document.getElementById('ai-status-indicator');
        const originalText = statusElement.textContent;
        statusElement.textContent = message;
        statusElement.className = 'ai-status ai-error';
        
        setTimeout(() => {
            statusElement.textContent = originalText;
            statusElement.className = 'ai-status ai-ready';
        }, 3000);
    }

    showSuccess(message) {
        console.log('Success:', message);
        
        // Temporary status update
        const statusElement = document.getElementById('ai-status-indicator');
        const originalText = statusElement.textContent;
        statusElement.textContent = message;
        statusElement.className = 'ai-status ai-success';
        
        setTimeout(() => {
            statusElement.textContent = originalText;
            statusElement.className = 'ai-status ai-ready';
        }, 2000);
    }

    // Utility methods for other modules to access core components
    getEditor() {
        return this.editor;
    }

    getAIService() {
        return this.aiService;
    }
}

// Initialize the app and make it globally available
const app = new App();
window.app = app;

export default app;