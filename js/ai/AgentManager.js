import { eventBus } from '../core/EventBus.js';

export class AgentManager {
    constructor(aiService) {
        this.aiService = aiService;
        this.agents = [];
        this.nextId = 1;
        
        this.initialize();
        this.setupEventListeners();
    }

    initialize() {
        // Load agents from localStorage
        const savedAgents = localStorage.getItem('scribe_agents');
        if (savedAgents) {
            this.agents = JSON.parse(savedAgents);
            this.nextId = Math.max(...this.agents.map(agent => agent.id), 0) + 1;
        }

        // DOM elements
        this.customAgentsList = document.getElementById('custom-agents');
        this.createAgentBtn = document.getElementById('create-agent');
        
        // Agent modal elements
        this.agentModal = document.getElementById('agent-modal');
        this.closeModalBtn = document.getElementById('close-agent-modal');
        this.agentNameInput = document.getElementById('agent-name');
        this.agentPromptInput = document.getElementById('agent-prompt');
        this.saveAgentBtn = document.getElementById('save-agent');
        this.cancelAgentBtn = document.getElementById('cancel-agent');

        this.setupAgentModal();
        this.renderAgents();
    }

    setupEventListeners() {
        // Create agent button
        this.createAgentBtn.addEventListener('click', () => {
            this.openAgentModal();
        });
    }

    setupAgentModal() {
        if (!this.agentModal) return;

        // Open modal events
        this.createAgentBtn.addEventListener('click', () => {
            this.openAgentModal();
        });

        // Close modal events
        this.closeModalBtn.addEventListener('click', () => {
            this.closeAgentModal();
        });

        this.cancelAgentBtn.addEventListener('click', () => {
            this.closeAgentModal();
        });

        // Save agent
        this.saveAgentBtn.addEventListener('click', () => {
            this.saveCurrentAgent();
        });

        // Close on click outside
        this.agentModal.addEventListener('click', (e) => {
            if (e.target === this.agentModal) {
                this.closeAgentModal();
            }
        });

        // Close on Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !this.agentModal.classList.contains('hidden')) {
                this.closeAgentModal();
            }
        });

        // Enter to save in name field
        this.agentNameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.agentPromptInput.focus();
            }
        });

        // Ctrl+Enter to save in prompt field
        this.agentPromptInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                this.saveCurrentAgent();
            }
        });
    }

    openAgentModal(agent = null) {
        if (agent) {
            // Edit existing agent
            this.agentNameInput.value = agent.name;
            this.agentPromptInput.value = agent.prompt;
            this.agentModal.dataset.editId = agent.id;
        } else {
            // Create new agent
            this.agentNameInput.value = '';
            this.agentPromptInput.value = '';
            delete this.agentModal.dataset.editId;
        }

        this.agentModal.classList.remove('hidden');
        this.agentNameInput.focus();
    }

    closeAgentModal() {
        this.agentModal.classList.add('hidden');
        this.agentNameInput.value = '';
        this.agentPromptInput.value = '';
        delete this.agentModal.dataset.editId;
    }

    saveCurrentAgent() {
        const name = this.agentNameInput.value.trim();
        const prompt = this.agentPromptInput.value.trim();

        if (!name || !prompt) {
            this.showNotification('Veuillez remplir tous les champs', 'error');
            return;
        }

        const editId = this.agentModal.dataset.editId;
        
        if (editId) {
            // Update existing agent
            this.updateAgent(parseInt(editId), name, prompt);
        } else {
            // Create new agent
            this.createAgent(name, prompt);
        }

        this.closeAgentModal();
    }

    createAgent(name, prompt) {
        const agent = {
            id: this.nextId++,
            name,
            prompt,
            createdAt: new Date().toISOString(),
            usageCount: 0
        };

        this.agents.push(agent);
        this.saveToStorage();
        this.renderAgents();
        
        this.showNotification('Agent créé avec succès', 'success');
        eventBus.emit('agent:created', { agent });
    }

    updateAgent(id, name, prompt) {
        const agent = this.agents.find(a => a.id === id);
        if (!agent) return;

        agent.name = name;
        agent.prompt = prompt;
        
        this.saveToStorage();
        this.renderAgents();
        
        this.showNotification('Agent mis à jour', 'success');
        eventBus.emit('agent:updated', { agent });
    }

    deleteAgent(id) {
        const index = this.agents.findIndex(a => a.id === id);
        if (index === -1) return;

        const agent = this.agents[index];
        this.agents.splice(index, 1);
        
        this.saveToStorage();
        this.renderAgents();
        
        this.showNotification('Agent supprimé', 'success');
        eventBus.emit('agent:deleted', { agentId: id });
    }

    async executeAgent(id) {
        const agent = this.agents.find(a => a.id === id);
        if (!agent) return;

        // Increment usage count
        agent.usageCount++;
        this.saveToStorage();

        try {
            const selectedText = await this.getSelectedText();
            const context = await this.getDocumentContext();
            
            // Show loading state
            eventBus.emit('ai:loading-start');

            const result = await this.aiService.generateText(agent.prompt, {
                context,
                selectedText,
                model: 'standard'
            });

            eventBus.emit('ai:agent-executed', { 
                agent, 
                result 
            });

        } catch (error) {
            console.error('Agent execution error:', error);
            this.showNotification(`Erreur lors de l'exécution: ${error.message}`, 'error');
            eventBus.emit('ai:loading-end');
        }
    }

    renderAgents() {
        if (!this.customAgentsList) return;

        this.customAgentsList.innerHTML = '';

        if (this.agents.length === 0) {
            this.customAgentsList.innerHTML = `
                <div class="no-agents">
                    <p>Aucun agent personnalisé</p>
                    <p class="hint">Créez des agents pour automatiser vos tâches d'écriture récurrentes</p>
                </div>
            `;
            return;
        }

        // Sort agents by usage count (most used first)
        const sortedAgents = [...this.agents].sort((a, b) => b.usageCount - a.usageCount);

        sortedAgents.forEach(agent => {
            const agentElement = document.createElement('div');
            agentElement.className = 'agent-item';
            
            agentElement.innerHTML = `
                <button class="agent-btn" data-id="${agent.id}">
                    <span class="agent-name">${this.escapeHtml(agent.name)}</span>
                    <span class="agent-usage">${agent.usageCount} utilisations</span>
                </button>
                <div class="agent-actions">
                    <button class="agent-edit" data-id="${agent.id}" title="Modifier">✏️</button>
                    <button class="agent-delete" data-id="${agent.id}" title="Supprimer">🗑️</button>
                </div>
            `;

            // Execute agent
            const agentBtn = agentElement.querySelector('.agent-btn');
            agentBtn.addEventListener('click', () => {
                this.executeAgent(agent.id);
            });

            // Edit agent
            const editBtn = agentElement.querySelector('.agent-edit');
            editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.openAgentModal(agent);
            });

            // Delete agent
            const deleteBtn = agentElement.querySelector('.agent-delete');
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm(`Êtes-vous sûr de vouloir supprimer l'agent "${agent.name}" ?`)) {
                    this.deleteAgent(agent.id);
                }
            });

            this.customAgentsList.appendChild(agentElement);
        });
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

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    saveToStorage() {
        localStorage.setItem('scribe_agents', JSON.stringify(this.agents));
    }

    showNotification(message, type = 'info') {
        // Simple notification system
        console.log(`${type.toUpperCase()}: ${message}`);
        
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            border-radius: 6px;
            color: white;
            font-size: 14px;
            z-index: 10000;
            animation: slideIn 0.3s ease;
        `;

        // Set background color based on type
        const colors = {
            success: '#4CAF50',
            error: '#f44336',
            warning: '#ff9800',
            info: '#2196F3'
        };
        notification.style.backgroundColor = colors[type] || colors.info;

        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    getAllAgents() {
        return [...this.agents];
    }

    getAgent(id) {
        return this.agents.find(a => a.id === id);
    }

    // Export agents to JSON
    exportAgents() {
        const dataStr = JSON.stringify(this.agents, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = 'scribe-agents.json';
        link.click();
        
        this.showNotification('Agents exportés', 'success');
    }

    // Import agents from JSON
    importAgents(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedAgents = JSON.parse(e.target.result);
                
                if (!Array.isArray(importedAgents)) {
                    throw new Error('Format invalide');
                }

                // Validate agents structure
                importedAgents.forEach(agent => {
                    if (!agent.name || !agent.prompt) {
                        throw new Error('Agent invalide détecté');
                    }
                });

                // Merge with existing agents (avoiding duplicates)
                importedAgents.forEach(importedAgent => {
                    const exists = this.agents.some(agent => 
                        agent.name === importedAgent.name && 
                        agent.prompt === importedAgent.prompt
                    );

                    if (!exists) {
                        importedAgent.id = this.nextId++;
                        importedAgent.usageCount = importedAgent.usageCount || 0;
                        importedAgent.createdAt = importedAgent.createdAt || new Date().toISOString();
                        this.agents.push(importedAgent);
                    }
                });

                this.saveToStorage();
                this.renderAgents();
                this.showNotification(`${importedAgents.length} agents importés`, 'success');

            } catch (error) {
                console.error('Import error:', error);
                this.showNotification('Erreur lors de l\'importation', 'error');
            }
        };
        reader.readAsText(file);
    }
}