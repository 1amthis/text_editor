# Scribe - Assistant d'Écriture IA

Scribe est un assistant d'écriture intelligent qui intègre l'IA directement dans une interface à trois colonnes. Il permet aux utilisateurs de créer et gérer des documents, d'écrire avec un éditeur de texte riche, et d'exploiter des agents IA personnalisés pour des tâches d'écriture récurrentes.

## Fonctionnalités Principales

### Interface à Trois Colonnes
- **Colonne de Gauche** : Gestion des documents avec recherche et création
- **Colonne Centrale** : Éditeur de texte riche avec barre d'outils de formatage  
- **Colonne de Droite** : Assistant IA avec instructions personnalisées et agents

### Écriture Assistée par IA
- **Actions Standard** : Corriger, améliorer, raccourcir/allonger, puces, format email, simplifier
- **Instructions Personnalisées** : Commandes IA libres pour des opérations de texte spécifiques
- **Agents Personnels** : Créer et sauvegarder des prompts personnalisés pour des tâches récurrentes
- **Aperçu & Application** : Voir les résultats IA avant de les appliquer au document

### Raccourcis Clavier

#### Opérations Document
- `Ctrl+N` : Nouveau document Scribe
- `Ctrl+O` : Ouvrir un document
- `Ctrl+S` : Sauvegarder le document actuel
- `Escape` : Fermer toutes les modales et overlays

#### Opérations IA
- `Ctrl+Space` : Suggestions IA au curseur
- `Ctrl+K` : Overlay d'actions rapides IA
- `Ctrl+E` : Instruction IA personnalisée
- `Ctrl+/` : Commenter la sélection avec IA

#### Opérations Éditeur
- `Ctrl+D` : Sélectionner l'occurrence suivante
- `Ctrl+Shift+L` : Sélectionner toutes les occurrences
- `Ctrl+B` : Formatage gras
- `Ctrl+I` : Formatage italique
- `Ctrl+U` : Formatage souligné

## Installation

1. Installez les dépendances :
```bash
npm install
```

2. Configurez vos clés API dans l'interface (bouton ⚙️ dans la barre supérieure) :
   - Clé API OpenAI
   - Clé API Anthropic

## Utilisation

### Démarrer le Serveur de Développement
```bash
npm run dev
# ou
./start-server.sh
```
Le serveur démarre sur http://localhost:3001

### Démarrer le Serveur de Production
```bash
npm start
```

### Arrêter le Serveur
```bash
npm run stop
```

### Test de Santé
```bash
npm test
```

## Architecture Technique

### Backend (Node.js/Express)
- **server.js** : Serveur Express principal avec intégration d'API LLM
  - `/api/generate` pour la génération de texte unique
  - `/api/stream` pour les réponses de texte en streaming
  - Support des fournisseurs OpenAI et Anthropic
  - Point de santé à `/api/health`

### Frontend (Architecture Modulaire ES6)

#### Modules Core (`js/core/`)
- **EventBus.js** : Système d'événements central pour la communication modulaire
- **DocumentManager.js** : Gestion de documents avec recherche, création et persistance
- **RichEditor.js** : Éditeur WYSIWYG avec barre d'outils de formatage
- **Editor.js** : Fonctionnalités d'éditeur supplémentaires

#### Modules IA (`js/ai/`)
- **AIService.js** : Intégration d'API LLM avec gestion de fournisseurs
- **AIPanel.js** : Assistant IA de colonne droite avec actions standard
- **AgentManager.js** : Système de création, gestion et exécution d'agents personnalisés
- **CommandPalette.js** : Palette de commandes pour actions IA rapides
- **InlineComment.js** : Commentaires inline et suggestions IA
- **QuickActions.js** : Actions IA rapides sur le texte sélectionné
- **SuggestionBubble.js** : Suggestions IA contextuelles et tooltips

#### Modules UI (`js/ui/`)
- **KeyboardShortcuts.js** : Raccourcis clavier globaux
- **DiffViewer.js** : Visualisation de diff côte à côte
- **StatusBar.js** : Barre de statut avec statistiques de document

## Configuration des Modèles IA

### Modèles par Défaut
- **OpenAI** : gpt-4o-mini (rapide), gpt-4o (standard), o1-mini (raisonnement)
- **Anthropic** : claude-3-5-haiku-20241022 (rapide), claude-3-5-sonnet-20241022 (standard/raisonnement)

### Stockage des Clés API
Les clés API sont stockées dans localStorage : `openai_api_key`, `anthropic_api_key`

## Licence

MIT

## Contribution

Les contributions sont les bienvenues ! N'hésitez pas à ouvrir une issue ou soumettre une pull request.