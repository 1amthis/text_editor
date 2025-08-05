import { eventBus } from '../core/EventBus.js';

export class AIService {
    constructor() {
        this.isInitialized = false;
        this.currentProvider = 'openai';
        this.models = {
            openai: {
                fast: 'gpt-4o-mini',
                standard: 'gpt-4o',
                reasoning: 'o1-mini'
            },
            anthropic: {
                fast: 'claude-3-5-haiku-20241022',
                standard: 'claude-3-5-sonnet-20241022',
                reasoning: 'claude-3-5-sonnet-20241022'
            }
        };
        this.apiKeys = {
            openai: '',
            anthropic: ''
        };
        
        this.initialize();
        this.setupEventListeners();
    }

    async initialize() {
        this.apiKeys.openai = localStorage.getItem('openai_api_key') || '';
        this.apiKeys.anthropic = localStorage.getItem('anthropic_api_key') || '';
        
        this.isInitialized = true;
        eventBus.emit('ai:status-change', { 
            ready: this.hasValidApiKey(),
            provider: this.currentProvider 
        });
    }

    setupEventListeners() {
        eventBus.on('ai:provider-change', ({ provider }) => {
            this.setProvider(provider);
        });

        eventBus.on('ai:api-key-update', ({ provider, apiKey }) => {
            this.setApiKey(provider, apiKey);
        });
    }

    setApiKey(provider, apiKey) {
        this.apiKeys[provider] = apiKey;
        localStorage.setItem(`${provider}_api_key`, apiKey);
        eventBus.emit('ai:status-change', { 
            ready: this.hasValidApiKey(),
            provider: this.currentProvider 
        });
    }

    setProvider(provider) {
        if (this.models[provider]) {
            this.currentProvider = provider;
            eventBus.emit('ai:status-change', { 
                ready: this.hasValidApiKey(),
                provider: this.currentProvider 
            });
            return true;
        }
        return false;
    }

    hasValidApiKey(provider = this.currentProvider) {
        return this.apiKeys[provider] && this.apiKeys[provider].length > 0;
    }

    async generateText(prompt, options = {}) {
        if (!this.hasValidApiKey()) {
            throw new Error(`No valid API key for ${this.currentProvider}`);
        }

        const {
            model = 'standard',
            maxTokens = 1000,
            temperature = 0.7,
            context = '',
            selectedText = ''
        } = options;

        const modelName = this.models[this.currentProvider][model];
        
        const messages = [
            {
                role: 'system',
                content: `You are an AI writing assistant integrated into a text editor. Be concise and helpful.
                
Context about the document:
${context}

Selected text (if any):
${selectedText}`
            },
            {
                role: 'user',
                content: prompt
            }
        ];

        try {
            const response = await fetch('/api/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    provider: this.currentProvider,
                    model: modelName,
                    apiKey: this.apiKeys[this.currentProvider],
                    messages,
                    maxTokens,
                    temperature
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to generate text');
            }

            const result = await response.json();
            return result.text;
        } catch (error) {
            console.error('AI generation error:', error);
            eventBus.emit('ai:error', { error: error.message });
            throw error;
        }
    }

    async improveText(text, context = '') {
        const prompt = `Improve the following text to make it clearer, more engaging, and better written:

"${text}"

Return only the improved version without any explanation.`;
        
        return this.generateText(prompt, { 
            context, 
            selectedText: text,
            model: 'standard'
        });
    }

    async fixGrammar(text, context = '') {
        const prompt = `Fix any grammar, spelling, and punctuation errors in the following text:

"${text}"

Return only the corrected version without any explanation.`;
        
        return this.generateText(prompt, { 
            context, 
            selectedText: text,
            model: 'fast'
        });
    }

    async summarize(text, context = '') {
        const prompt = `Create a concise summary of the following text:

"${text}"

Return only the summary without any explanation.`;
        
        return this.generateText(prompt, { 
            context, 
            selectedText: text,
            model: 'standard'
        });
    }

    async explain(text, context = '') {
        const prompt = `Explain what the following text/code does in simple terms:

"${text}"

Return only the explanation without any introduction.`;
        
        return this.generateText(prompt, { 
            context, 
            selectedText: text,
            model: 'standard'
        });
    }

    async translate(text, targetLanguage, context = '') {
        const prompt = `Translate the following text to ${targetLanguage}:

"${text}"

Return only the translation without any explanation.`;
        
        return this.generateText(prompt, { 
            context, 
            selectedText: text,
            model: 'fast'
        });
    }

    async customAction(prompt, selectedText, context = '') {
        return this.generateText(prompt, { 
            context, 
            selectedText,
            model: 'standard'
        });
    }
}