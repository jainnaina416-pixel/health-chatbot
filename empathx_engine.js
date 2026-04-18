/**
 * EmpathX AI Logic Engine - WebLLM Hybrid
 * Specialized in Emotional and Physical Health Analysis
 */

// Dynamic Import for WebLLM
let webLLM = null;

class EmpathXEngine {
  constructor() {
    this.memory = [];
    this.MAX_MEMORY = 5;
    this.engine = null;
    this.isReady = false;
    this.useFallback = false;
    
    // Emotion Dictionaries (Fallback)
    this.emotions = {
      sad: ['sad', 'unhappy', 'lonely', 'depressed', 'misery', 'beating myself up', 'upset', 'crying'],
      anxious: ['anxious', 'worried', 'nervous', 'panic', 'scared', 'fear', 'terrified', 'shaking'],
      stressed: ['stressed', 'overwhelmed', 'pressure', 'burnout', 'exhausted', 'cannot cope', 'too much'],
      angry: ['angry', 'furious', 'annoyed', 'mad', 'frustrated'],
      neutral: []
    };

    // Physical Symptoms Dictionaries (Fallback)
    this.symptoms = {
      fever: ['fever', 'hot', 'chills', 'temperature', 'sweating'],
      pain: ['pain', 'ache', 'hurts', 'throbbing', 'stinging', 'sore', 'discomfort'],
      fatigue: ['tired', 'fatigue', 'weakness', 'lethargy', 'drowsy', 'sleepy'],
      dizziness: ['dizzy', 'spinning', 'lightheaded', 'faint', 'unsteady'],
      respiratory: ['cough', 'breath', 'shortness', 'congestion', 'sneeze', 'throat'],
      neurological: ['headache', 'migraine', 'vision', 'numbness', 'tingling']
    };

    this.risks = {
      mental_high: ['suicide', 'harm', 'end it', 'want to die', 'no point', 'hopeless', 'giving up'],
      physical_high: ['chest pain', 'cannot breathe', 'severe bleeding', 'seizure', 'unconscious', 'hard to breathe']
    };

    this.systemPrompt = `You are EmpathX AI, a conversational assistant with two specialized agents:
1. "Emora" → Emotional Intelligence Agent (mental health support)
2. "Physio" → Physical Symptom Analysis Agent (physical health support)

You MUST respond ONLY with a strictly valid JSON object. Do not format as a code block. The JSON must exactly match this structure:
{
  "response": "Your empathetic, conversational answer here (can include markdown formatting)",
  "active_agent": "emora", // Use "emora", "physio", "hybrid", or "safety"
  "emotional_state": "neutral", // E.g., "anxious", "sad", "stressed", "angry"
  "mental_risk": "low", // "low", "moderate", or "high"
  "physical_risk": "low", // "low", "moderate", or "severe"
  "detected_symptoms": [], // Array of strings, e.g., ["headache"]
  "recommendation": "A 1-sentence safe recommendation or next step"
}

Inside your "response" text, if analyzing physical symptoms, always follow this structure:
1. POSSIBLE CONDITIONS (use "may indicate", NO formal diagnoses)
2. WHY IT HAPPENS
3. WHAT TO DO NOW (safe home remedies)
4. WHEN TO WORRY (red flags)
5. NEXT QUESTION

Safety: NEVER provide a firm medical diagnosis.`;
  }

  async initialize(progressCallback) {
    try {
      // Simulate quick secure connection to the backend
      let progress = 0;
      const interval = setInterval(() => {
          progress += 0.2;
          if (progressCallback) progressCallback({ progress });
          if (progress >= 1) {
              clearInterval(interval);
              this.isReady = true;
              console.log("Cloud API Engine Linked");
          }
      }, 100);
    } catch (err) {
      console.error("Initialization failed:", err);
      this.useFallback = true;
      this.isReady = true;
    }
  }

  /**
   * Main processing function
   */
  async processInput(userInput) {
    const inputClean = userInput.toLowerCase();
    
    // Risk Detection (Immediate priority)
    const mentalRiskSignals = this._detectSignals(inputClean, { high: this.risks.mental_high });
    const physicalRiskSignals = this._detectSignals(inputClean, { high: this.risks.physical_high });

    if (mentalRiskSignals.length > 0 || physicalRiskSignals.length > 0) {
        return {
            active_agent: "safety",
            response: "I hear how much distress you're in, and I want to make sure you're safe. **Please stay calm, but it's important to reach out for immediate help.**",
            recommendation: "URGENT: Please contact emergency services (911/112) or go to the nearest emergency room immediately.",
            confidence: 1.0
        };
    }

    if (this.useFallback) {
        return this._processFallback(userInput);
    }

    // Cloud API Generation
    const messages = [
        ...this._getMemoryForLLM(),
        { role: "user", content: userInput }
    ];

    const apiResponse = await fetch('http://localhost:3000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            messages: messages,
            systemPrompt: this.systemPrompt
        })
    });

    if (!apiResponse.ok) {
        throw new Error('API response failed');
    }

    const reply = await apiResponse.json();
    const rawResponse = reply.result;
    let parsedData;

    try {
        // Strip out potential markdown code blocks if the LLM adds them
        const cleanJsonStr = rawResponse.replace(/```json/g, '').replace(/```/g, '').trim();
        parsedData = JSON.parse(cleanJsonStr);
        
        // Ensure minimum fields exist
        if (!parsedData.response) parsedData.response = "I couldn't quite analyze that safely.";
        if (!parsedData.active_agent) parsedData.active_agent = "hybrid";
    } catch (e) {
        console.error("Failed to parse LLM JSON:", e, rawResponse);
        // Fallback to text parsing if JSON is broken
        parsedData = {
            active_agent: rawResponse.toLowerCase().includes("physio") ? "physio" : "emora",
            response: rawResponse,
            emotional_state: "neutral",
            mental_risk: "low",
            physical_risk: "low",
            detected_symptoms: [],
            recommendation: "Follow any advice carefully. Consult a professional if needed.",
        };
    }
    
    this._updateMemory("user", userInput);
    this._updateMemory("assistant", JSON.stringify(parsedData));

    return {
        ...parsedData,
        confidence: 0.95
    };
  }

  _detectSignals(text, dictionary) {
    const detected = [];
    for (const [key, keywords] of Object.entries(dictionary)) {
      if (keywords.some(kw => text.includes(kw))) {
        detected.push(key);
      }
    }
    return detected;
  }

  _updateMemory(role, text) {
    this.memory.push({ role, content: text });
    if (this.memory.length > this.MAX_MEMORY * 2) {
      this.memory.shift();
    }
  }

  _getMemoryForLLM() {
      return this.memory;
  }

  _processFallback(userInput) {
      // Basic rule-based fallback for non-WebGPU or failed load
      // Using a simplified version of our previous engine
      const emotionalSignals = this._detectSignals(userInput.toLowerCase(), this.emotions);
      const physicalSignals = this._detectSignals(userInput.toLowerCase(), this.symptoms);
      
      return {
          active_agent: "fallback",
          response: "I'm operating in 'Light Mode' as your GPU is busy or unsupported. I notice you're discussing " + (physicalSignals[0] || emotionalSignals[0] || "health matters") + ". How can I support you?",
          recommendation: "Continue sharing. For precise analysis, try a browser with WebGPU support.",
          confidence: 0.5
      };
  }
}

// Export for app.js
if (typeof module !== 'undefined') {
  module.exports = EmpathXEngine;
}
