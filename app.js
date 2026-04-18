/**
 * Main Application Logic for EmpathX AI
 * Handles UI interactions and links to the engine
 */

const engine = new EmpathXEngine();

document.addEventListener('DOMContentLoaded', async () => {
    const messageList = document.getElementById('messages-list');
    const userInput = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');
    const activeAgentVal = document.getElementById('active-agent-val');
    const sentimentVal = document.getElementById('sentiment-val');
    const emoStateVal = document.getElementById('emo-state-val');
    const mentalRiskVal = document.getElementById('mental-risk-val');
    const symptomsList = document.getElementById('symptoms-list');
    const physicalRiskVal = document.getElementById('physical-risk-val');
    const triageBox = document.getElementById('triage-suggestion');
    const systemStatus = document.getElementById('system-status');
    
    // UI Elements for Loading & Personalization
    const aiLoader = document.getElementById('ai-loader');
    const progressBar = document.getElementById('progress-bar');
    const loaderStatus = document.getElementById('loader-status');
    const userProfile = document.getElementById('user-profile');
    const userNameDisplay = document.getElementById('user-name-display');

    // SOS Elements
    const sosBtn = document.getElementById('sos-btn');
    const sosModal = document.getElementById('sos-modal');
    const closeSos = document.getElementById('close-sos');

    // Retrieve User Data
    const sessionUser = JSON.parse(sessionStorage.getItem('user'));
    const displayName = sessionUser ? sessionUser.username : "Guest";

    if (sessionUser) {
        userProfile.style.display = 'flex';
        userNameDisplay.textContent = displayName;
        document.querySelector('.user-avatar').textContent = displayName.charAt(0).toUpperCase();
    }

    // Initialize Engine
    async function initAI() {
        try {
            systemStatus.textContent = "Connecting...";
            
            await engine.initialize((progress) => {
                const percent = Math.round(progress.progress * 100);
                systemStatus.textContent = `Linking: ${percent}%`;
            });

            // Set to Ready
            systemStatus.textContent = "System Online";
            const greeting = sessionUser 
                ? `Welcome back, ${displayName}. I am EmpathX. How can I support you today?`
                : "Welcome to EmpathX AI. How can I support you today?";
            
            addMessage(greeting, 'ai', 'System');
        } catch (err) {
            console.error("AI Init Error:", err);
            systemStatus.textContent = "Error";
            addMessage("There was an issue initializing the server connection.", 'ai', 'System');
        }
    }

    // Start initialization
    initAI();

    // SOS Modal Logic
    sosBtn.addEventListener('click', () => {
        sosModal.style.display = 'flex';
    });

    closeSos.addEventListener('click', () => {
        sosModal.style.display = 'none';
    });

    // Close modal on outside click
    window.addEventListener('click', (e) => {
        if (e.target === sosModal) sosModal.style.display = 'none';
    });

    function scrollToBottom() {
        // Use scrollIntoView on the last element for a robust WhatsApp-like snap
        requestAnimationFrame(() => {
            setTimeout(() => {
                if (messageList && messageList.lastElementChild) {
                    messageList.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'end' });
                }
            }, 10);
        });
    }

    function addMessage(text, type, agent = null) {
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message', type);
        let content = text;
        
        // Parse basic markdown correctly
        content = content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>'); // Bold
        content = content.replace(/\*(.*?)\*/g, '<em>$1</em>'); // Italic
        content = content.replace(/\n/g, '<br>'); // Newlines

        if (type === 'ai' && agent) {
            const agentTag = `<span class="agent-tag tag-${agent.toLowerCase()}">${agent}</span>`;
            content = `${agentTag}${content}`;
        }
        
        messageDiv.innerHTML = content;
        messageList.appendChild(messageDiv);
        scrollToBottom();
    }

    function showTyping() {
        const typingDiv = document.createElement('div');
        typingDiv.classList.add('message', 'ai', 'typing-indicator');
        typingDiv.id = 'typing-indicator';
        typingDiv.innerHTML = `
            <div class="typing">
                <div class="dot"></div>
                <div class="dot"></div>
                <div class="dot"></div>
            </div>
        `;
        messageList.appendChild(typingDiv);
        scrollToBottom();
    }

    function removeTyping() {
        const indicator = document.getElementById('typing-indicator');
        if (indicator) indicator.remove();
    }

    function updateSidebar(data) {
        // Active Agent
        activeAgentVal.textContent = data.active_agent.toUpperCase();
        activeAgentVal.className = `stat-value tag-${data.active_agent}`;

        // Sentiment/Mood
        emoStateVal.textContent = data.emotional_state.toUpperCase();
        sentimentVal.textContent = data.emotional_state === 'neutral' ? 'Neutral' : 'Detected';

        // Risk Levels
        mentalRiskVal.textContent = data.mental_risk.toUpperCase();
        mentalRiskVal.className = `severity-pill severity-${data.mental_risk}`;

        physicalRiskVal.textContent = data.physical_risk.toUpperCase();
        physicalRiskVal.className = `severity-pill severity-${data.physical_risk === 'severe' ? 'high' : (data.physical_risk === 'moderate' ? 'mod' : 'low')}`;

        // Auto-trigger SOS Modal on high risk
        if (data.mental_risk === 'high' || data.physical_risk === 'severe') {
            sosModal.style.display = 'flex';
        }

        // Symptoms
        if (data.detected_symptoms && data.detected_symptoms.length > 0) {
            symptomsList.innerHTML = data.detected_symptoms.map(s => `<span class="symptom-tag">${s}</span>`).join('');
        } else {
            symptomsList.textContent = 'None Detected';
        }

        // Triage
        triageBox.innerHTML = `<p>${data.recommendation}</p>`;
        
        // System status
        systemStatus.textContent = `${data.active_agent.toUpperCase()} Active`;
    }

    async function handleSubmission() {
        const text = userInput.value.trim();
        if (!text) return;

        // User Message
        addMessage(text, 'user');
        userInput.value = '';

        if (!engine.isReady) {
            addMessage("Please give me a moment. I'm still downloading the model files to my neural engine...", 'ai', 'System');
            return;
        }

        // Show AI Analysis Progress
        showTyping();

        try {
            const result = await engine.processInput(text);
            removeTyping();
            
            // AI Response
            const agentName = result.active_agent === 'safety' ? 'System' : (result.active_agent === 'emora' ? 'Emora' : (result.active_agent === 'physio' ? 'Physio' : 'Hybrid'));
            addMessage(result.response, 'ai', agentName);
            
            // Update Sidebar Data
            updateSidebar(result);
        } catch (err) {
            console.error("AI Error:", err);
            removeTyping();
            addMessage("I'm sorry, my neural engine is experiencing a momentary blackout. Please try again.", 'ai', 'System');
        }
    }

    sendBtn.addEventListener('click', handleSubmission);
    userInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSubmission();
    });

    // Focus input on load
    userInput.focus();
});
