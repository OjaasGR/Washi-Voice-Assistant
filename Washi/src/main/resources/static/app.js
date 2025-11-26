// ============================================
// WASHI VOICE ASSISTANT - APP.JS
// Futuristic Voice Assistant System
// ============================================

// ============================================
// STATE MANAGEMENT
// ============================================

const State = {
    IDLE: 'idle',
    WAKE_DETECTING: 'wake_detecting',
    AWAKE: 'awake',
    LISTENING: 'listening',
    PROCESSING: 'processing',
    SPEAKING: 'speaking'
};

let currentState = State.IDLE;
let wakeWordRecognition = null;
let questionRecognition = null;
let isAwake = false;
let speechSynthesis = window.speechSynthesis || null;
let hasUserInteracted = false; // Track if user has interacted with the page
let speechQueue = []; // Queue for speech that needs user interaction
let isSpeakingFromUserGesture = false; // Track if we're in a user gesture context
let isInitialLoad = true; // Track if this is the first page load
let questionListeningTimeout = null; // Timeout for question listening

// ============================================
// DOM ELEMENTS
// ============================================

const elements = {
    statusDot: document.getElementById('statusDot'),
    statusText: document.getElementById('statusText'),
    infoStatus: document.getElementById('infoStatus'),
    infoMode: document.getElementById('infoMode'),
    pulseRing: document.getElementById('pulseRing'),
    avatarContainer: document.getElementById('avatarContainer'),
    avatarCore: document.querySelector('.avatar-core'),
    wakeHint: document.getElementById('wakeHint'),
    greetingMessage: document.getElementById('greetingMessage'),
    greetingText: document.getElementById('greetingText'),
    userMessage: document.getElementById('userMessage'),
    userQuestion: document.getElementById('userQuestion'),
    assistantMessage: document.getElementById('assistantMessage'),
    assistantAnswer: document.getElementById('assistantAnswer'),
    transcriptionBox: document.getElementById('transcriptionBox'),
    transcriptionText: document.getElementById('transcriptionText'),
    micButton: document.getElementById('micButton'),
    micButtonLabel: document.getElementById('micButtonLabel'),
    micPulse: document.getElementById('micPulse'),
    conversationPanel: document.getElementById('conversationPanel')
};

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Washi Voice Assistant Initializing...');
    
    // Ensure button is visible
    if (elements.micButton) {
        elements.micButton.style.display = 'flex';
        elements.micButton.style.visibility = 'visible';
        elements.micButton.style.opacity = '1';
        elements.micButton.style.position = 'relative';
        elements.micButton.style.zIndex = '100';
        console.log('✅ Microphone button found and made visible');
    } else {
        console.error('❌ Microphone button not found!');
    }
    
    // Check browser support
    if (!checkBrowserSupport()) {
        showError('Your browser does not support speech recognition. Please use Chrome, Edge, or Safari.');
        return;
    }

    // Initialize speech recognition
    initializeSpeechRecognition();
    
    // Setup microphone button
    setupMicButton();
    
    // Start wake word detection
    startWakeWordDetection();
    
    // Set initial state
    updateState(State.WAKE_DETECTING);
    
    // Mark that initial load is complete after showing the hint for a few seconds
    // This ensures the hint shows on page load but not after conversations
    setTimeout(() => {
        isInitialLoad = false;
        console.log('ℹ️ Initial load complete - wake hint will be hidden after conversations');
    }, 3000); // After 3 seconds, mark initial load as done
    
    console.log('✅ Washi Voice Assistant Ready');
});

// ============================================
// BROWSER SUPPORT CHECK
// ============================================

function checkBrowserSupport() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const SpeechSynthesis = window.speechSynthesis;
    
    if (!SpeechRecognition) {
        console.error('Speech Recognition not supported');
        return false;
    }
    
    if (!SpeechSynthesis) {
        console.error('Speech Synthesis not supported');
        return false;
    }
    
    return true;
}

// ============================================
// SPEECH RECOGNITION SETUP
// ============================================

function initializeSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    // Wake word recognition (continuous)
    wakeWordRecognition = new SpeechRecognition();
    wakeWordRecognition.continuous = true;
    wakeWordRecognition.interimResults = false;
    wakeWordRecognition.lang = 'en-US';
    
    wakeWordRecognition.onresult = (event) => {
        let transcript = '';
        
        // Get all results
        for (let i = 0; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript + ' ';
        }
        
        transcript = transcript.trim().toLowerCase();
        console.log('🔍 Wake word detection - Full transcript:', transcript);
        console.log('🔍 Last result:', event.results[event.results.length - 1][0].transcript);
        
        // Check for wake word variations (more flexible matching)
        const wakePhrases = [
            'washi o washi',
            'washi oh washi',
            'washi a washi',
            'washi o washi',
            'washy o washy',
            'washi',
            'washi washi'
        ];
        
        const found = wakePhrases.some(phrase => transcript.includes(phrase));
        
        if (found) {
            console.log('✅ Wake word detected! Activating...');
            handleWakeWord();
        } else {
            console.log('⏭️ No wake word found in:', transcript);
        }
    };
    
    wakeWordRecognition.onerror = (event) => {
        // Ignore 'aborted' and 'no-speech' errors - these are normal
        if (event.error === 'aborted') {
            // This is normal when we stop recognition intentionally
            // Suppress log to reduce console noise
            return;
        }
        
        if (event.error === 'no-speech') {
            // This is normal, just restart
            // Suppress log to reduce console noise
            return;
        }
        
        // Log other errors
        console.error('❌ Wake word recognition error:', event.error);
        
        if (event.error === 'not-allowed') {
            showError('Microphone permission denied. Please allow microphone access in browser settings.');
            updateStatus('error', 'Microphone permission required');
        } else         if (event.error === 'audio-capture') {
            showError('No microphone found. Please connect a microphone.');
            updateStatus('error', 'No microphone detected');
        } else if (event.error === 'network') {
            console.warn('⚠️ Network error - will retry automatically');
            updateStatus('warning', 'Network issue - retrying...');
            // Auto-retry after delay for network errors
            setTimeout(() => {
                if (currentState === State.WAKE_DETECTING || currentState === State.IDLE) {
                    try {
                        wakeWordRecognition.start();
                        console.log('🔄 Retried wake word detection after network error');
                    } catch (e) {
                        console.error('Error retrying after network error:', e);
                    }
                }
            }, 2000);
        } else {
            console.error('Unknown error:', event.error);
            // For unknown errors, try to restart recognition after a brief delay
            if (currentState === State.WAKE_DETECTING || currentState === State.IDLE) {
                setTimeout(() => {
                    if (currentState === State.WAKE_DETECTING || currentState === State.IDLE) {
                        try {
                            wakeWordRecognition.start();
                            console.log('🔄 Restarted wake word detection after error recovery');
                        } catch (e) {
                            console.error('Error restarting after recovery:', e);
                        }
                    }
                }, 500);
            }
        }
    };
    
    wakeWordRecognition.onend = () => {
        // Restart immediately if we're still in wake detection mode
        if (currentState === State.WAKE_DETECTING || currentState === State.IDLE) {
            // Use requestAnimationFrame for immediate restart without blocking
            requestAnimationFrame(() => {
                if (currentState === State.WAKE_DETECTING || currentState === State.IDLE) {
                    try {
                        wakeWordRecognition.start();
                    } catch (e) {
                        // If already started, that's fine - retry after brief delay
                        if (e.name === 'InvalidStateError') {
                            setTimeout(() => {
                                if (currentState === State.WAKE_DETECTING || currentState === State.IDLE) {
                                    try {
                                        wakeWordRecognition.start();
                                    } catch (e2) {
                                        console.error('Error restarting wake word detection:', e2);
                                    }
                                }
                            }, 50);
                        } else {
                            console.error('Error restarting wake word detection:', e);
                        }
                    }
                }
            });
        }
    };
    
    // Question recognition (continuous for better responsiveness)
    questionRecognition = new SpeechRecognition();
    questionRecognition.continuous = true; // Changed to continuous for active listening
    questionRecognition.interimResults = true;
    questionRecognition.lang = 'en-US';
    
    questionRecognition.onstart = () => {
        console.log('Question recognition started');
        updateState(State.LISTENING);
        showTranscription('Listening...');
        
        // Set timeout to stop listening after 30 seconds of no speech (prevents infinite listening)
        if (questionListeningTimeout) {
            clearTimeout(questionListeningTimeout);
        }
        questionListeningTimeout = setTimeout(() => {
            if (currentState === State.LISTENING) {
                console.log('⏱️ Question listening timeout - no speech detected');
                resetToWakeMode();
            }
        }, 30000); // 30 seconds timeout
    };
    
    questionRecognition.onresult = async (event) => {
        let transcript = '';
        let isFinal = false;
        let finalTranscript = '';
        
        // Get all results - process only the latest final result
        for (let i = 0; i < event.results.length; i++) {
            const result = event.results[i];
            transcript += result[0].transcript + ' ';
            if (result.isFinal) {
                isFinal = true;
                finalTranscript = result[0].transcript.trim();
            }
        }
        
        transcript = transcript.trim();
        
        // Show interim results for better feedback
        if (!isFinal) {
            console.log('📝 Interim transcript:', transcript);
            showTranscription(transcript);
            return;
        }
        
        // Only process if we have a meaningful final result
        if (finalTranscript && finalTranscript.length > 0) {
            console.log('✅ Final question detected:', finalTranscript);
            
            // Check if wake word was said again
            const lowerTranscript = finalTranscript.toLowerCase();
            if (lowerTranscript.includes('washi o washi') || 
                lowerTranscript.includes('washi oh washi') ||
                lowerTranscript.includes('washi a washi')) {
                console.log('🔄 Wake word detected in question, restarting...');
                handleWakeWord();
                return;
            }
            
            // Stop recognition before processing to avoid conflicts
            try {
                questionRecognition.stop();
            } catch (e) {
                // Ignore
            }
            
            // Hide transcription, show user message
            hideTranscription();
            showUserMessage(finalTranscript);
            
            // Mark user interaction (speaking is user interaction)
            hasUserInteracted = true;
            console.log('✅ User interaction detected via speech recognition');
            
            // Clear timeout since we got a result
            if (questionListeningTimeout) {
                clearTimeout(questionListeningTimeout);
                questionListeningTimeout = null;
            }
            
            // Process question
            await processQuestion(finalTranscript);
        } else {
            // No final result yet, keep listening
            console.log('⏳ Waiting for final result...');
        }
    };
    
    questionRecognition.onerror = (event) => {
        // Ignore 'aborted' errors - these are normal when we stop recognition
        if (event.error === 'aborted') {
            // Suppress log to reduce console noise
            return;
        }
        
        // Log other errors
        console.error('❌ Question recognition error:', event.error);
        
        if (event.error === 'no-speech') {
            // For continuous mode, no-speech is normal - just keep listening
            console.log('ℹ️ No speech detected (continuing to listen)');
            // Don't reset - let it continue listening
            // The onend handler will restart if needed
        } else if (event.error === 'audio-capture') {
            showError('No microphone found. Please connect a microphone.');
            updateStatus('error', 'No microphone');
            resetToWakeMode();
        } else if (event.error === 'not-allowed') {
            showError('Microphone permission denied. Please allow microphone access.');
            updateStatus('error', 'Permission denied');
            resetToWakeMode();
        } else if (event.error === 'network') {
            showError('Network error. Please check your internet connection.');
            updateStatus('error', 'Network error');
            resetToWakeMode();
        } else {
            console.error('Unknown recognition error:', event.error);
            // Don't show error for minor issues, just log
        }
    };
    
    questionRecognition.onend = () => {
        console.log('Question recognition ended');
        
        // Clear any existing timeout
        if (questionListeningTimeout) {
            clearTimeout(questionListeningTimeout);
            questionListeningTimeout = null;
        }
        
        // If we're still listening, restart immediately for continuous listening
        if (currentState === State.LISTENING || currentState === State.AWAKE) {
            // Restart listening immediately if still in active state
            requestAnimationFrame(() => {
                if (currentState === State.LISTENING || currentState === State.AWAKE) {
                    try {
                        questionRecognition.start();
                        console.log('🔄 Restarted question listening');
                    } catch (e) {
                        if (e.name === 'InvalidStateError') {
                            // Already running or starting, that's fine - retry after brief delay
                            setTimeout(() => {
                                if (currentState === State.LISTENING || currentState === State.AWAKE) {
                                    try {
                                        questionRecognition.start();
                                    } catch (e2) {
                                        console.log('ℹ️ Recognition already active');
                                    }
                                }
                            }, 50);
                        } else {
                            console.error('Error restarting question recognition:', e);
                            // If error, reset to wake mode
                            resetToWakeMode();
                        }
                    }
                }
            });
        }
    };
}

// ============================================
// WAKE WORD DETECTION
// ============================================

function startWakeWordDetection() {
    if (!wakeWordRecognition) {
        console.error('❌ Wake word recognition not initialized');
        return;
    }
    
    try {
        wakeWordRecognition.start();
        updateState(State.WAKE_DETECTING);
        console.log('✅ Wake word detection started - listening for "Washi O Washi"');
        updateStatus('ready', 'Listening for wake word...');
    } catch (e) {
        console.error('❌ Error starting wake word detection:', e);
        if (e.name === 'InvalidStateError') {
            console.log('ℹ️ Recognition already running, continuing...');
        } else {
            // Retry after a delay
            console.log('🔄 Retrying wake word detection in 1 second...');
            setTimeout(() => startWakeWordDetection(), 1000);
        }
    }
}

function stopWakeWordDetection() {
    if (wakeWordRecognition) {
        try {
            wakeWordRecognition.stop();
            console.log('Wake word detection stopped');
        } catch (e) {
            console.error('Error stopping wake word detection:', e);
        }
    }
}

async function handleWakeWord() {
    // Mark user interaction (wake word or button click is user interaction)
    hasUserInteracted = true;
    console.log('✅ User interaction detected via wake word/button');
    
    // If already awake and in conversation, restart
    if (isAwake && (currentState === State.LISTENING || currentState === State.PROCESSING || currentState === State.SPEAKING)) {
        console.log('Restarting conversation...');
        resetToWakeMode();
        // Wait a bit then activate again
        setTimeout(() => {
            handleWakeWord();
        }, 500);
        return;
    }
    
    if (isAwake && currentState === State.AWAKE) {
        // Already awake and ready, just start listening
        console.log('Already awake, starting question listening...');
        startQuestionListening();
        return;
    }
    
    console.log('🔔 Activating assistant (wake word or manual button)!');
    
    // Stop wake word detection
    stopWakeWordDetection();
    
    // Set state
    isAwake = true;
    updateState(State.AWAKE);
    
    // Visual feedback
    triggerActivationAnimation();
    
    // Get greeting from backend
    let greeting = "Hello! What would you like to know about the AI, ML & Data Science Department?";
    
    try {
        const response = await fetch('/api/wake', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        
        if (response.ok) {
            const data = await response.json();
            greeting = data.greeting || greeting;
        }
    } catch (error) {
        console.error('Error fetching greeting:', error);
        // Use default greeting
    }
    
    // Show greeting
    showGreeting(greeting);
    
    // Try to speak greeting
    // If triggered from button click, it will work immediately
    // If triggered from wake word, it may need user to click
    try {
        isSpeakingFromUserGesture = true; // Mark that we're in user gesture context
        await speak(greeting);
        isSpeakingFromUserGesture = false;
    } catch (e) {
        console.error('Error speaking greeting:', e);
        isSpeakingFromUserGesture = false;
    }
    
    // Start listening for question immediately for better responsiveness
    requestAnimationFrame(() => {
        if (isAwake && currentState === State.AWAKE) {
            startQuestionListening();
        }
    });
}

// ============================================
// QUESTION PROCESSING
// ============================================

function startQuestionListening() {
    if (!questionRecognition) {
        console.error('❌ Question recognition not initialized');
        showError('Speech recognition not available. Please refresh the page.');
        return;
    }
    
    // Stop any existing recognition first to ensure clean start
    try {
        questionRecognition.stop();
    } catch (e) {
        // Ignore if not running
    }
    
    // Start recognition after brief pause to ensure clean state
    requestAnimationFrame(() => {
        try {
            questionRecognition.start();
            console.log('✅ Started listening for question');
            updateStatus('listening', 'Listening for your question...');
        } catch (e) {
            console.error('❌ Error starting question recognition:', e);
            if (e.name === 'InvalidStateError') {
                // Already running, retry after short delay
                setTimeout(() => {
                    try {
                        questionRecognition.start();
                        console.log('✅ Started listening for question (retry)');
                    } catch (e2) {
                        console.log('ℹ️ Recognition already active');
                    }
                }, 100);
            } else {
                showError('Error starting microphone: ' + e.message + '. Please try clicking the button again.');
                resetToWakeMode();
            }
        }
    });
}

async function processQuestion(question) {
    if (!question || question.trim().length === 0) {
        showNotification('Please ask a question.');
        resetToWakeMode();
        return;
    }
    
    console.log('Processing question:', question);
    updateState(State.PROCESSING);
    
    try {
        // Call backend API
        const response = await fetch('/api/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: question })
        });
        
        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }
        
        const data = await response.json();
        const answer = data.answer || "I'm sorry, I couldn't process that question.";
        
        console.log('Answer received:', answer);
        
        // Show answer with typing animation
        showAssistantMessage(answer);
        
        // Speak answer
        updateState(State.SPEAKING);
        await speak(answer);
        
        // Reset after speaking (reduced delay for faster response)
        setTimeout(() => {
            resetToWakeMode();
        }, 500);
        
    } catch (error) {
        console.error('Error processing question:', error);
        const errorMsg = "I'm sorry, I encountered an error. Please try saying 'Washi O Washi' again.";
        showAssistantMessage(errorMsg);
        await speak(errorMsg);
        resetToWakeMode();
    }
}

// ============================================
// TEXT-TO-SPEECH
// ============================================

function speak(text) {
    return new Promise((resolve) => {
        if (!speechSynthesis) {
            console.warn('⚠️ Speech synthesis not available');
            resolve();
            return;
        }
        
        // If we're not in a user gesture context and user hasn't interacted, queue the speech
        if (!isSpeakingFromUserGesture && !hasUserInteracted) {
            console.log('📝 Queuing speech (waiting for user interaction):', text.substring(0, 50) + '...');
            speechQueue.push(text);
            showNotification('Click the microphone button to enable voice responses.');
            resolve();
            return;
        }
        
        // If we're not in a user gesture context, try to speak but queue if it fails
        if (!isSpeakingFromUserGesture) {
            console.log('⚠️ Attempting speech outside user gesture context');
        }
        
        try {
            // Cancel any ongoing speech
            speechSynthesis.cancel();
            
            // Wait a bit to ensure cancel is processed
            setTimeout(() => {
                try {
                    const utterance = new SpeechSynthesisUtterance(text);
                    utterance.lang = 'en-US';
                    utterance.rate = 1.0;
                    utterance.pitch = 1.0;
                    utterance.volume = 1.0;
                    
                    // Try to use a natural voice
                    const voices = speechSynthesis.getVoices();
                    if (voices.length > 0) {
                        const preferredVoices = voices.filter(v => 
                            v.name.includes('Google') || 
                            v.name.includes('Microsoft') || 
                            v.name.includes('Samantha') ||
                            v.name.includes('Zira') ||
                            v.name.includes('Natural') ||
                            v.lang.startsWith('en')
                        );
                        
                        if (preferredVoices.length > 0) {
                            utterance.voice = preferredVoices[0];
                        } else {
                            // Use first English voice
                            const englishVoices = voices.filter(v => v.lang.startsWith('en'));
                            if (englishVoices.length > 0) {
                                utterance.voice = englishVoices[0];
                            }
                        }
                    }
                    
                    utterance.onstart = () => {
                        console.log('✅ Speech started');
                    };
                    
                    utterance.onend = () => {
                        console.log('✅ Speech ended');
                        resolve();
                    };
                    
                    utterance.onerror = (event) => {
                        // Handle 'interrupted' as normal (happens when speech is cancelled)
                        if (event.error === 'interrupted') {
                            console.log('ℹ️ Speech was interrupted (normal)');
                            resolve();
                            return;
                        }
                        
                        // Log other errors
                        console.error('❌ Speech synthesis error:', event.error);
                        
                        if (event.error === 'not-allowed') {
                            console.warn('⚠️ Speech synthesis blocked. Queuing for next user interaction.');
                            // Queue the speech for when user clicks
                            if (!speechQueue.includes(text)) {
                                speechQueue.push(text);
                            }
                            showNotification('Voice output blocked. Click the microphone button to enable it.');
                        } else if (event.error === 'synthesis-failed') {
                            console.warn('⚠️ Speech synthesis failed');
                        } else {
                            console.error('Speech error details:', event);
                        }
                        resolve();
                    };
                    
                    // Speak the utterance
                    speechSynthesis.speak(utterance);
                    
                    // Fallback timeout in case onend doesn't fire
                    const timeout = Math.max(text.length * 100, 3000) + 2000; // At least 3s + 2s buffer
                    setTimeout(() => {
                        if (speechSynthesis.speaking) {
                            console.log('⚠️ Speech timeout, forcing resolve');
                            speechSynthesis.cancel();
                            resolve();
                        }
                    }, timeout);
                    
                } catch (e) {
                    console.error('❌ Error creating speech utterance:', e);
                    // Queue for retry
                    if (!speechQueue.includes(text)) {
                        speechQueue.push(text);
                    }
                    resolve();
                }
            }, 100);
            
        } catch (e) {
            console.error('❌ Error in speak function:', e);
            // Queue for retry
            if (!speechQueue.includes(text)) {
                speechQueue.push(text);
            }
            resolve();
        }
    });
}

// Load voices when available
if (speechSynthesis) {
    speechSynthesis.onvoiceschanged = () => {
        console.log('Voices loaded:', speechSynthesis.getVoices().length);
    };
}

// ============================================
// STATE MANAGEMENT
// ============================================

function updateState(newState) {
    currentState = newState;
    
    // Update status dot
    elements.statusDot.className = 'status-dot';
    elements.statusText.textContent = getStateText(newState);
    elements.infoStatus.textContent = getStateText(newState);
    elements.infoMode.textContent = getModeText(newState);
    
    // Update avatar core
    elements.avatarCore.className = 'avatar-core';
    
    // Update mic button
    elements.micButton.className = 'mic-button';
    
    switch (newState) {
        case State.IDLE:
        case State.WAKE_DETECTING:
            elements.statusDot.classList.add('active');
            elements.avatarCore.classList.add('active');
            // Only show wake hint on initial page load
            if (isInitialLoad) {
                elements.wakeHint.classList.remove('hidden');
            } else {
                elements.wakeHint.classList.add('hidden');
            }
            break;
            
        case State.AWAKE:
            elements.statusDot.classList.add('active');
            elements.avatarCore.classList.add('active');
            elements.wakeHint.classList.add('hidden');
            break;
            
        case State.LISTENING:
            elements.statusDot.classList.add('listening');
            elements.avatarCore.classList.add('listening');
            elements.micButton.classList.add('listening');
            elements.pulseRing.classList.add('active');
            break;
            
        case State.PROCESSING:
            elements.statusDot.classList.add('active');
            elements.avatarCore.classList.add('active');
            break;
            
        case State.SPEAKING:
            elements.statusDot.classList.add('speaking');
            elements.avatarCore.classList.add('speaking');
            break;
    }
    
    // Update button label
    updateMicButtonLabel();
}

function getStateText(state) {
    const states = {
        [State.IDLE]: 'Standby',
        [State.WAKE_DETECTING]: 'Listening for Wake Word',
        [State.AWAKE]: 'Ready',
        [State.LISTENING]: 'Listening',
        [State.PROCESSING]: 'Processing',
        [State.SPEAKING]: 'Speaking'
    };
    return states[state] || 'Unknown';
}

function getModeText(state) {
    const modes = {
        [State.IDLE]: 'Standby',
        [State.WAKE_DETECTING]: 'Wake Word',
        [State.AWAKE]: 'Active',
        [State.LISTENING]: 'Listening',
        [State.PROCESSING]: 'Processing',
        [State.SPEAKING]: 'Speaking'
    };
    return modes[state] || 'Unknown';
}

// ============================================
// UI UPDATES
// ============================================

function triggerActivationAnimation() {
    // Add activation effect
    elements.avatarContainer.style.animation = 'none';
    setTimeout(() => {
        elements.avatarContainer.style.animation = 'fadeIn 0.5s ease-out';
    }, 10);
    
    // Pulse ring animation
    elements.pulseRing.classList.add('active');
    setTimeout(() => {
        elements.pulseRing.classList.remove('active');
    }, 2000);
}

function showGreeting(text) {
    elements.greetingText.textContent = text;
    elements.greetingMessage.style.display = 'block';
    elements.greetingMessage.classList.add('fade-in');
    
    // Scroll to show greeting
    scrollToBottom();
}

function showUserMessage(text) {
    elements.userQuestion.textContent = text;
    elements.userMessage.style.display = 'block';
    elements.userMessage.classList.add('slide-up');
    
    // Scroll to bottom smoothly
    scrollToBottom();
}

function showAssistantMessage(text) {
    // Hide greeting if visible
    elements.greetingMessage.style.display = 'none';
    
    // Clear previous answer
    elements.assistantAnswer.textContent = '';
    elements.assistantMessage.style.display = 'block';
    elements.assistantMessage.classList.add('slide-up');
    
    // Scroll to bottom immediately
    scrollToBottom();
    
    // Type out the answer
    typeText(elements.assistantAnswer, text, () => {
        // Scroll to bottom after typing completes
        scrollToBottom();
    });
}

function typeText(element, text, callback) {
    let index = 0;
    element.textContent = '';
    
    const typeInterval = setInterval(() => {
        if (index < text.length) {
            element.textContent += text[index];
            index++;
            
            // Scroll as we type (every 5 characters to avoid too many scrolls)
            if (index % 5 === 0 || index === text.length) {
                scrollToBottom();
            }
        } else {
            clearInterval(typeInterval);
            if (callback) callback();
        }
    }, 20); // Typing speed
}

// ============================================
// SCROLLING UTILITY
// ============================================

function scrollToBottom() {
    if (!elements.conversationPanel) return;
    
    // Use requestAnimationFrame for smooth scrolling
    requestAnimationFrame(() => {
        try {
            const panel = elements.conversationPanel;
            const scrollHeight = panel.scrollHeight;
            const clientHeight = panel.clientHeight;
            
            // Smooth scroll to bottom
            panel.scrollTo({
                top: scrollHeight,
                behavior: 'smooth'
            });
            
            // Fallback: immediate scroll if smooth doesn't work
            setTimeout(() => {
                panel.scrollTop = scrollHeight;
            }, 100);
        } catch (e) {
            console.error('Error scrolling:', e);
            // Fallback: simple scroll
            try {
                elements.conversationPanel.scrollTop = elements.conversationPanel.scrollHeight;
            } catch (e2) {
                console.error('Fallback scroll failed:', e2);
            }
        }
    });
}

function showTranscription(text) {
    elements.transcriptionText.textContent = text;
    elements.transcriptionBox.style.display = 'block';
    
    // Scroll to show transcription
    scrollToBottom();
}

function hideTranscription() {
    elements.transcriptionBox.style.display = 'none';
    elements.transcriptionText.textContent = '';
}

function resetToWakeMode() {
    console.log('Resetting to wake word mode');
    
    // Clear any listening timeout
    if (questionListeningTimeout) {
        clearTimeout(questionListeningTimeout);
        questionListeningTimeout = null;
    }
    
    // Stop question recognition
    if (questionRecognition) {
        try {
            questionRecognition.stop();
        } catch (e) {
            // Ignore
        }
    }
    
    // Reset state
    isAwake = false;
    updateState(State.WAKE_DETECTING);
    
    // Hide transcription
    hideTranscription();
    
    // Only show wake hint on initial page load, not after conversations
    // After conversations, silently return to wake word detection
    if (isInitialLoad) {
        elements.wakeHint.classList.remove('hidden');
        // Don't reset isInitialLoad here - let it reset after timeout in DOMContentLoaded
    } else {
        // Don't show hint after conversations - just silently listen
        elements.wakeHint.classList.add('hidden');
    }
    
    // Start wake word detection immediately
    requestAnimationFrame(() => {
        startWakeWordDetection();
    });
}

function updateStatus(type, message) {
    if (elements.statusText) {
        elements.statusText.textContent = message;
    }
    if (elements.infoStatus) {
        elements.infoStatus.textContent = message;
    }
    console.log(`📊 Status [${type}]:`, message);
}

function showNotification(message) {
    console.log('ℹ️ Notification:', message);
    updateStatus('ready', message);
    
    // Show in conversation panel temporarily
    if (elements.conversationPanel) {
        const notification = document.createElement('div');
        notification.className = 'message system-message';
        notification.style.cssText = 'padding: 1rem; background: rgba(255, 193, 7, 0.2); border: 1px solid rgba(255, 193, 7, 0.5); border-radius: 10px; margin: 1rem 0; text-align: center; color: #ffc107;';
        notification.textContent = 'ℹ️ ' + message;
        elements.conversationPanel.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 5000);
    }
}

function showError(message) {
    console.error('❌ Error:', message);
    updateState(State.IDLE);
    updateStatus('error', message);
    
    // Show error in conversation panel
    if (elements.conversationPanel) {
        const error = document.createElement('div');
        error.className = 'message error-message';
        error.style.cssText = 'padding: 1rem; background: rgba(244, 67, 54, 0.2); border: 1px solid rgba(244, 67, 54, 0.5); border-radius: 10px; margin: 1rem 0; text-align: center; color: #f44336;';
        error.textContent = '❌ ' + message;
        elements.conversationPanel.appendChild(error);
        
        setTimeout(() => {
            error.remove();
        }, 8000);
    }
}

// ============================================
// MICROPHONE BUTTON
// ============================================

function setupMicButton() {
    // Make button clickable for manual activation
    elements.micButton.addEventListener('click', (event) => {
        console.log('Microphone button clicked, current state:', currentState, 'isAwake:', isAwake);
        
        // Mark user interaction (clicking is user interaction)
        hasUserInteracted = true;
        isSpeakingFromUserGesture = true; // This is a direct user gesture
        console.log('✅ User interaction detected via button click');
        
        // Process any queued speech now that we have user interaction
        processSpeechQueue();
        
        // Add visual feedback
        elements.micButton.style.transform = 'scale(0.95)';
        setTimeout(() => {
            elements.micButton.style.transform = '';
        }, 150);
        
        // Reset gesture flag after a short delay
        setTimeout(() => {
            isSpeakingFromUserGesture = false;
        }, 1000);
        
        if (isAwake) {
            // If awake, manually trigger question listening
            if (currentState === State.AWAKE) {
                console.log('Already awake, starting question listening...');
                startQuestionListening();
            } else if (currentState === State.LISTENING) {
                // If already listening, do nothing or reset
                console.log('Already listening...');
            } else {
                // Reset and start fresh
                console.log('Resetting to wake mode...');
                resetToWakeMode();
            }
        } else {
            // Manually trigger wake - this is the main fallback
            console.log('Manually activating assistant...');
            handleWakeWord();
        }
    });
    
    // Also make the label clickable
    if (elements.micButtonLabel) {
        elements.micButtonLabel.style.cursor = 'pointer';
        elements.micButtonLabel.addEventListener('click', () => {
            elements.micButton.click();
        });
    }
    
    // Update button label based on state
    updateMicButtonLabel();
}

// Process queued speech when user interacts
function processSpeechQueue() {
    if (speechQueue.length > 0 && hasUserInteracted) {
        console.log('📢 Processing', speechQueue.length, 'queued speech items');
        const queue = [...speechQueue];
        speechQueue = [];
        
        queue.forEach((text, index) => {
            setTimeout(() => {
                isSpeakingFromUserGesture = true;
                speak(text).then(() => {
                    isSpeakingFromUserGesture = false;
                }).catch(e => {
                    console.error('Error speaking queued text:', e);
                    isSpeakingFromUserGesture = false;
                });
            }, index * 500); // Stagger the speech with delay
        });
    }
}

function updateMicButtonLabel() {
    if (!elements.micButtonLabel) return;
    
    const labelText = elements.micButtonLabel.querySelector('.label-text');
    const labelSubtitle = elements.micButtonLabel.querySelector('.label-subtitle');
    
    if (!labelText || !labelSubtitle) return;
    
    if (isAwake) {
        if (currentState === State.LISTENING) {
            labelText.textContent = 'Listening...';
            labelSubtitle.textContent = 'Speak your question';
        } else if (currentState === State.SPEAKING) {
            labelText.textContent = 'Speaking...';
            labelSubtitle.textContent = 'Please wait';
        } else {
            labelText.textContent = 'Click to Ask';
            labelSubtitle.textContent = 'or speak your question';
        }
    } else {
        labelText.textContent = 'Click to Activate';
        labelSubtitle.textContent = 'or say "Washi O Washi"';
    }
}

// ============================================
// CLEANUP
// ============================================

window.addEventListener('beforeunload', () => {
    stopWakeWordDetection();
    if (questionRecognition) {
        try {
            questionRecognition.stop();
        } catch (e) {
            // Ignore
        }
    }
    if (speechSynthesis) {
        speechSynthesis.cancel();
    }
});

// ============================================
// ERROR HANDLING
// ============================================

window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
});

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
});

// ============================================
// EXPORT (for debugging)
// ============================================

window.WashiAssistant = {
    State,
    currentState: () => currentState,
    isAwake: () => isAwake,
    reset: resetToWakeMode,
    speak: (text) => speak(text)
};

console.log('🎉 Washi Voice Assistant JavaScript Loaded');

