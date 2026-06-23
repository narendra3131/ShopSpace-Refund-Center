import { useState, useEffect, useRef } from 'react';
import { 
  User, 
  Bot, 
  Send, 
  Mic, 
  MicOff, 
  RefreshCw, 
  Database, 
  FileText, 
  Settings as SettingsIcon, 
  Terminal as TerminalIcon,
  ShieldCheck,
  Package,
  Truck,
  Volume2,
  VolumeX
} from 'lucide-react';
import { Waveform } from './components/Waveform';
import { LogsTerminal } from './components/LogsTerminal';

const CUSTOMER_SCENARIOS = {
  'CUST-001': 'Standard Return (Eligible)',
  'CUST-002': 'Late Return 30-45d (Store Credit Only)',
  'CUST-003': 'Late Return >45d (Denied)',
  'CUST-004': 'VIP Late Return 35d (Courtesy Exception)',
  'CUST-005': 'Final Sale Item (Denied)',
  'CUST-006': 'High Refund Count (Fraud Prevention Deny)',
  'CUST-007': 'Package Lost in Transit (Approved)',
  'CUST-008': 'Delivered Package Stolen (No Insurance - Denied)',
  'CUST-009': 'Delivered Package Stolen (Insured - Approved)',
  'CUST-010': 'Intimate Wear Item (Denied)',
  'CUST-011': 'Electronics Opened (Denied)',
  'CUST-012': 'Electronics Defective (Approved)',
  'CUST-013': 'Cancel Unshipped Order (Approved)',
  'CUST-014': 'Returned but not Carrier Scanned (On Hold)',
  'CUST-015': 'Promo Item Return (Partial Refund Option)'
};

export default function App() {
  // Database & Selected states
  const [customers, setCustomers] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('CUST-001');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  
  // Chat state segregated by customer
  const [chatHistories, setChatHistories] = useState({});
  const [input, setInput] = useState('');
  const [isAgentThinking, setIsAgentThinking] = useState(false);
  
  // Voice states
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [useVoiceOutput, setUseVoiceOutput] = useState(true);
  const recognitionRef = useRef(null);
  
  // Logs & Admin Dashboard states
  const [logs, setLogs] = useState([]);
  const [activeTab, setActiveTab] = useState('logs');
  const [openaiKey, setOpenaiKey] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  // New configuration states
  const [hasOpenaiEnv, setHasOpenaiEnv] = useState(false);
  const [selectedLLM, setSelectedLLM] = useState('simulated');

  const chatContainerRef = useRef(null);

  // Load API keys from localStorage on mount
  useEffect(() => {
    const savedOpenai = localStorage.getItem('key_openai') || '';
    setOpenaiKey(savedOpenai);
    fetchCustomers();
    fetchConfig(savedOpenai);
  }, []);

  const fetchConfig = async (localOpenai) => {
    try {
      const res = await fetch('/api/config');
      const data = await res.json();
      setHasOpenaiEnv(data.hasOpenaiEnv);
      
      // Determine default active mode based on key availability
      if (localOpenai || data.hasOpenaiEnv) {
        setSelectedLLM('openai');
      } else {
        setSelectedLLM('simulated');
      }
    } catch (e) {
      console.error("Failed to load key configurations:", e);
    }
  };

  // Fetch all customers from backend
  const fetchCustomers = async () => {
    try {
      const res = await fetch('/api/customers');
      const data = await res.json();
      setCustomers(data);
      
      // Update currently selected customer
      const current = data.find((c) => c.id === selectedCustomerId);
      if (current) {
        setSelectedCustomer(current);
      }
    } catch (e) {
      console.error("Failed to fetch customers:", e);
    }
  };

  // Synchronize active customer details when selection changes
  useEffect(() => {
    if (customers.length > 0) {
      const current = customers.find(c => c.id === selectedCustomerId);
      if (current) {
        setSelectedCustomer(current);
      }
    }
  }, [selectedCustomerId, customers]);

  // Connect to the SSE stream of agent logs
  useEffect(() => {
    const eventSource = new EventSource('/api/logs');
    
    eventSource.onmessage = (event) => {
      try {
        const logData = JSON.parse(event.data);
        setLogs(prev => [...prev, logData]);
      } catch (err) {
        console.error("Error parsing log stream event:", err);
      }
    };

    eventSource.onerror = (err) => {
      console.error("Log stream EventSource encountered an error:", err);
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, []);

  // Scroll to bottom of chat
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatHistories, selectedCustomerId, isAgentThinking]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      window.speechSynthesis.cancel();
    };
  }, []);

  // Toggle Browser Speech Recognition Session (Web Speech API)
  const toggleRecording = () => {
    // Stop TTS if currently speaking
    window.speechSynthesis.cancel();
    setIsSpeaking(false);

    if (isRecording) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Browser speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.");
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';

    rec.onstart = () => {
      setIsRecording(true);
      setLogs(prev => [...prev, {
        type: 'thought',
        message: 'Voice recognition active. Speak into your microphone...',
        timestamp: new Date().toISOString()
      }]);
    };

    rec.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setLogs(prev => [...prev, {
        type: 'thought',
        message: `Speech recognized: "${transcript}"`,
        timestamp: new Date().toISOString()
      }]);
      setIsRecording(false);
      handleSendMessage(transcript);
    };

    rec.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      if (event.error !== 'no-speech') {
        setLogs(prev => [...prev, {
          type: 'error',
          message: `Voice input error: ${event.error}`,
          timestamp: new Date().toISOString()
        }]);
      }
      setIsRecording(false);
    };

    rec.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = rec;
    rec.start();
  };

  // Trigger browser TTS to speak agent responses
  const speakResponse = (text) => {
    if (!useVoiceOutput) return;
    window.speechSynthesis.cancel();

    // Clean up text of markdown markers to speak cleanly
    const cleanedText = text.replace(/[*#`_\-]/g, '').trim();

    const utterance = new SpeechSynthesisUtterance(cleanedText);
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    // Pick a nice natural English voice
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Google')) ||
                  voices.find(v => v.lang.startsWith('en') && v.name.includes('Natural')) ||
                  voices.find(v => v.lang.startsWith('en'));
    
    if (voice) {
      utterance.voice = voice;
    }

    window.speechSynthesis.speak(utterance);
  };

  // Send message to the agent backend
  const handleSendMessage = async (textToSend) => {
    const text = (textToSend || input).trim();
    if (!text) return;

    if (!textToSend) {
      setInput('');
    }

    const currentHistory = chatHistories[selectedCustomerId] || [];
    const userMsg = {
      sender: 'user',
      content: text,
      timestamp: new Date().toISOString()
    };

    const updatedHistory = [...currentHistory, userMsg];
    
    // Add user message and the intermediate agent intro message immediately
    const introMsg = {
      sender: 'agent',
      content: "To assist you with your refund request, I'll need to verify your account and the details of your order. Please hold on for a moment while I fetch your profile and order details.",
      timestamp: new Date().toISOString()
    };
    
    const historyWithIntro = [...updatedHistory, introMsg];
    setChatHistories(prev => ({
      ...prev,
      [selectedCustomerId]: historyWithIntro
    }));

    setIsAgentThinking(true);
    
    // Speak intro message immediately if TTS is active
    speakResponse(introMsg.content);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: selectedCustomerId,
          messages: updatedHistory, // Send the thread ending with user message
          apiKeys: {
            openai: openaiKey || undefined,
            provider: selectedLLM
          }
        })
      });

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      const agentMsg = {
        sender: 'agent',
        content: data.response,
        timestamp: new Date().toISOString()
      };

      setChatHistories(prev => ({
        ...prev,
        [selectedCustomerId]: [...historyWithIntro, agentMsg]
      }));

      // Proactively refresh CRM to reflect any refund state changes in the UI
      fetchCustomers();

      // Synthesize output voice
      speakResponse(data.response);

    } catch (e) {
      console.error("Chat error:", e);
      const errMsg = {
        sender: 'agent',
        content: `Error: Could not reach the AI Agent. Reason: ${e.message}`,
        timestamp: new Date().toISOString()
      };
      setChatHistories(prev => ({
        ...prev,
        [selectedCustomerId]: [...historyWithIntro, errMsg]
      }));
    } finally {
      setIsAgentThinking(false);
    }
  };

  // Clear current customer chat history
  const clearChatHistory = () => {
    setChatHistories(prev => ({
      ...prev,
      [selectedCustomerId]: []
    }));
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  // Save developer keys to localStorage
  const saveKeys = (openai) => {
    setOpenaiKey(openai);
    localStorage.setItem('key_openai', openai);
  };

  // Reset CRM database
  const handleResetCRM = async () => {
    setIsResetting(true);
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      const data = await res.json();
      alert(data.message);
      fetchCustomers();
      setLogs(prev => [...prev, {
        type: 'thought',
        message: 'CRM Database has been reset to default mock records.',
        timestamp: new Date().toISOString()
      }]);
    } catch (e) {
      console.error(e);
      alert("Failed to reset CRM Database.");
    } finally {
      setIsResetting(false);
    }
  };

  const currentMessages = chatHistories[selectedCustomerId] || [];

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Top Banner Navigation */}
      <header 
        style={{ 
          background: 'rgba(9, 13, 22, 0.9)', 
          backdropFilter: 'var(--backdrop-blur)', 
          borderBottom: '1px solid var(--border-color)', 
          padding: '12px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 50
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" style={{ width: '38px', height: '38px' }} fill="none">
            <defs>
              <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#3b82f6"/>
                <stop offset="50%" stopColor="#8b5cf6"/>
                <stop offset="100%" stopColor="#ec4899"/>
              </linearGradient>
              <filter id="logoShadow" x="-10%" y="-10%" width="120%" height="120%">
                <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#3b82f6" floodOpacity="0.5"/>
              </filter>
            </defs>
            <circle cx="50" cy="50" r="48" fill="rgba(59, 130, 246, 0.05)" />
            <path d="M 50,15 A 35,35 0 1,1 25,28 M 20,18 L 26,29 L 15,31" 
                  stroke="url(#logoGrad)" 
                  strokeWidth="8" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                  filter="url(#logoShadow)" />
            <path d="M 38,42 L 62,42 L 65,70 C 65,74 61,78 57,78 L 43,78 C 39,78 35,74 35,70 Z" 
                  fill="#090d16" 
                  stroke="url(#logoGrad)" 
                  strokeWidth="6" 
                  strokeLinejoin="round" />
            <path d="M 44,42 C 44,35 56,35 56,42" 
                  stroke="url(#logoGrad)" 
                  strokeWidth="5" 
                  strokeLinecap="round" />
            <path d="M 44,61 L 48,65 L 56,56" 
                  stroke="#10b981" 
                  strokeWidth="5" 
                  strokeLinecap="round" 
                  strokeLinejoin="round" />
          </svg>
          <div>
            <h1 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, letterSpacing: '-0.02em', background: 'none', WebkitTextFillColor: 'initial', color: 'white' }}>
              ShopSpace Refund Center
            </h1>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>AI E-Commerce Customer Support Vertical Slice</span>
          </div>
        </div>

        {/* Dynamic Agent Engine Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Agent Engine:</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <select 
              value={selectedLLM} 
              onChange={(e) => setSelectedLLM(e.target.value)}
              className="custom-select"
              style={{ 
                border: selectedLLM === 'simulated' ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(139, 92, 246, 0.3)', 
                background: selectedLLM === 'simulated' ? 'rgba(16, 185, 129, 0.06)' : 'rgba(139, 92, 246, 0.06)', 
                fontWeight: 600,
                color: selectedLLM === 'simulated' ? '#10b981' : '#a78bfa'
              }}
            >
              <option value="simulated" style={{ color: '#10b981' }}>🤖 Simulated Engine</option>
              <option value="openai" style={{ color: '#a78bfa' }}>🧠 OpenAI AI Mode</option>
            </select>
            <span style={{ 
              width: '8px', 
              height: '8px', 
              borderRadius: '50%', 
              backgroundColor: selectedLLM === 'simulated' ? '#10b981' : '#a78bfa',
              boxShadow: `0 0 8px ${selectedLLM === 'simulated' ? '#10b981' : '#a78bfa'}`,
              display: 'inline-block',
              animation: 'blink 1.5s infinite'
            }}></span>
          </div>
        </div>

        {/* Impersonator selector on top for easy accessibility */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Impersonate Customer:</span>
          <select 
            value={selectedCustomerId} 
            onChange={(e) => {
              setSelectedCustomerId(e.target.value);
              // Cancel speaking on customer switch
              window.speechSynthesis.cancel();
              setIsSpeaking(false);
            }}
            className="custom-select"
            style={{ border: '1px solid rgba(59, 130, 246, 0.3)', background: 'rgba(59, 130, 246, 0.08)', fontWeight: 600 }}
          >
            {customers.map(c => (
              <option key={c.id} value={c.id}>
                {c.id} - {c.name} ({CUSTOMER_SCENARIOS[c.id]})
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="app-container">
        
        {/* ==================================================== */}
        {/* LEFT COLUMN: CUSTOMER PORTAL & CHAT UI */}
        {/* ==================================================== */}
        <section className="panel-section">
          <div className="section-header">
            <h2 className="section-title">
              <User size={20} className="text-blue" />
              <span>Customer Portal Mockup</span>
            </h2>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={clearChatHistory} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: '6px' }}>
                Clear Chat
              </button>
            </div>
          </div>

          {/* Selected Customer Order Widget */}
          {selectedCustomer && (
            <div className="glass-panel" style={{ padding: '14px', background: 'rgba(30, 41, 59, 0.25)', borderLeft: '3px solid var(--accent-blue)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Package size={15} className="text-secondary" />
                  <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>Active Order: {selectedCustomer.orders[0]?.id || 'None'}</span>
                </div>
                <div style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '99px', backgroundColor: 
                  selectedCustomer.orders[0]?.status === 'Refunded' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                  color: selectedCustomer.orders[0]?.status === 'Refunded' ? 'var(--accent-green)' : 'var(--accent-blue)',
                  fontWeight: 600
                }}>
                  {selectedCustomer.orders[0]?.status || 'N/A'}
                </div>
              </div>

              {selectedCustomer.orders[0] && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <div>
                    <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.7rem' }}>Purchase Date</span>
                    <span style={{ color: 'white' }}>{selectedCustomer.orders[0].purchaseDate}</span>
                  </div>
                  <div>
                    <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.7rem' }}>Delivered Date</span>
                    <span style={{ color: 'white' }}>{selectedCustomer.orders[0].deliveredDate || 'N/A (Shipped/In-Transit)'}</span>
                  </div>
                  <div style={{ gridColumn: 'span 2', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '8px', marginTop: '4px' }}>
                    <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.7rem', marginBottom: '3px' }}>Items to Refund</span>
                    {selectedCustomer.orders[0].items.map((item, idx) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', color: 'white', fontWeight: 500 }}>
                        <span>• {item.name} <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>({item.category} / {item.condition})</span></span>
                        <span className="text-green">${item.price}</span>
                      </div>
                    ))}
                  </div>
                  {selectedCustomer.orders[0].tracking && (
                    <div style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(255,255,255,0.02)', padding: '6px', borderRadius: '6px', marginTop: '4px' }}>
                      <Truck size={14} className="text-secondary" />
                      <span style={{ fontSize: '0.75rem' }}>
                        Tracking: <strong style={{ color: 'white' }}>{selectedCustomer.orders[0].tracking.status}</strong> via {selectedCustomer.orders[0].tracking.carrier}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Interactive Chat Window */}
          <div 
            className="glass-panel" 
            style={{ 
              flex: 1, 
              display: 'flex', 
              flexDirection: 'column', 
              overflow: 'hidden', 
              background: 'rgba(10, 15, 30, 0.4)' 
            }}
          >
            {/* Scrollable messages container */}
            <div 
              ref={chatContainerRef}
              style={{ 
                flex: 1, 
                padding: '20px', 
                overflowY: 'auto', 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '14px' 
              }}
            >
              {/* Default Welcome Message */}
              <div style={{ display: 'flex', gap: '10px', maxWidth: '85%' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', color: 'var(--accent-blue)', flexShrink: 0, justifyContent: 'center' }}>
                  <Bot size={16} />
                </div>
                <div style={{ backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', padding: '12px 16px', borderRadius: '0 16px 16px 16px', fontSize: '0.9rem', lineHeight: '1.4' }}>
                  Hello {selectedCustomer?.name || 'Customer'}, I am the ShopSpace AI refund assistant. I can help process your return or check your refund status. What item would you like to return today?
                </div>
              </div>

              {/* Chat Thread */}
              {currentMessages.map((msg, index) => (
                <div 
                  key={index} 
                  className="fade-in"
                  style={{ 
                    display: 'flex', 
                    gap: '10px', 
                    maxWidth: '85%', 
                    alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                    flexDirection: msg.sender === 'user' ? 'row-reverse' : 'row'
                  }}
                >
                  <div 
                    style={{ 
                      width: '32px', 
                      height: '32px', 
                      borderRadius: '50%', 
                      backgroundColor: msg.sender === 'user' ? 'rgba(139, 92, 246, 0.15)' : 'rgba(59, 130, 246, 0.15)', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      color: msg.sender === 'user' ? 'var(--accent-purple)' : 'var(--accent-blue)', 
                      flexShrink: 0
                    }}
                  >
                    {msg.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
                  </div>
                  <div 
                    style={{ 
                      background: msg.sender === 'user' 
                        ? 'linear-gradient(135deg, rgba(139, 92, 246, 0.2) 0%, rgba(236, 72, 153, 0.15) 100%)' 
                        : 'rgba(255,255,255,0.03)', 
                      border: msg.sender === 'user' ? '1px solid rgba(139, 92, 246, 0.3)' : '1px solid var(--border-color)', 
                      padding: '12px 16px', 
                      borderRadius: msg.sender === 'user' ? '16px 0 16px 16px' : '0 16px 16px 16px', 
                      fontSize: '0.9rem', 
                      lineHeight: '1.4' 
                    }}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {/* Typing/Thinking Indicator */}
              {isAgentThinking && (
                <div style={{ display: 'flex', gap: '10px', alignSelf: 'flex-start' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-blue)', flexShrink: 0 }}>
                    <Bot size={16} />
                  </div>
                  <div style={{ backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', padding: '12px 16px', borderRadius: '0 16px 16px 16px', display: 'flex', gap: '4px', alignItems: 'center' }}>
                    <span style={{ width: '6px', height: '6px', backgroundColor: 'var(--text-secondary)', borderRadius: '50%', display: 'inline-block', animation: 'blink 1.4s infinite 0.2s' }}></span>
                    <span style={{ width: '6px', height: '6px', backgroundColor: 'var(--text-secondary)', borderRadius: '50%', display: 'inline-block', animation: 'blink 1.4s infinite 0.4s' }}></span>
                    <span style={{ width: '6px', height: '6px', backgroundColor: 'var(--text-secondary)', borderRadius: '50%', display: 'inline-block', animation: 'blink 1.4s infinite 0.6s' }}></span>
                  </div>
                </div>
              )}
            </div>

            {/* Waveform Visualization Box */}
            {(isRecording || isSpeaking) && (
              <div style={{ borderTop: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '0.75rem', color: isSpeaking ? 'var(--accent-purple)' : 'var(--accent-green)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
                  <span style={{ 
                    width: '6px', 
                    height: '6px', 
                    borderRadius: '50%', 
                    backgroundColor: isSpeaking ? '#a78bfa' : '#10b981', 
                    display: 'inline-block', 
                    animation: 'blink 1s infinite' 
                  }}></span>
                  {isSpeaking ? 'Agent Speaking...' : 'Mic Active (Listening)...'}
                </span>
                <div style={{ flex: 1 }}>
                  <Waveform isActive={isRecording && !isSpeaking} isSpeaking={isSpeaking} />
                </div>
              </div>
            )}

            {/* Chat Input Bar */}
            <div 
              style={{ 
                padding: '16px', 
                borderTop: '1px solid var(--border-color)', 
                background: 'rgba(9, 13, 22, 0.8)',
                display: 'flex',
                gap: '10px',
                alignItems: 'center'
              }}
            >
              <button 
                onClick={toggleRecording}
                className={`mic-btn ${isRecording ? 'active' : ''}`}
                title={isRecording ? 'Stop Recording' : 'Start Voice Chat'}
                style={{ flexShrink: 0 }}
              >
                {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
              </button>

              <input 
                type="text" 
                placeholder="Type your refund request (e.g., 'I want a refund for my order')..." 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                className="custom-input"
                style={{ flex: 1, height: '44px', borderRadius: '12px' }}
                disabled={isAgentThinking}
              />

              <button 
                onClick={() => handleSendMessage()}
                className="btn btn-primary"
                style={{ 
                  width: '44px', 
                  height: '44px', 
                  borderRadius: '12px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  padding: 0,
                  flexShrink: 0
                }}
                disabled={isAgentThinking}
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </section>

        {/* ==================================================== */}
        {/* RIGHT COLUMN: ADMIN AGENT CONSOLE */}
        {/* ==================================================== */}
        <section className="panel-section">
          <div className="section-header">
            <h2 className="section-title">
              <Database size={20} className="text-purple" />
              <span>Admin Developer Panel</span>
            </h2>
          </div>

          <div className="glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {/* Tabs Navigation */}
            <div className="tab-container" style={{ padding: '0 8px' }}>
              <button 
                onClick={() => setActiveTab('logs')} 
                className={`tab-btn ${activeTab === 'logs' ? 'active' : ''}`}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <TerminalIcon size={14} />
                <span>Reasoning Logs</span>
              </button>
              <button 
                onClick={() => setActiveTab('crm')} 
                className={`tab-btn ${activeTab === 'crm' ? 'active' : ''}`}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Database size={14} />
                <span>CRM Database ({customers.length})</span>
              </button>
              <button 
                onClick={() => setActiveTab('policy')} 
                className={`tab-btn ${activeTab === 'policy' ? 'active' : ''}`}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <FileText size={14} />
                <span>Refund Policy</span>
              </button>
              <button 
                onClick={() => setActiveTab('settings')} 
                className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <SettingsIcon size={14} />
                <span>Settings</span>
              </button>
            </div>

            {/* Tab Contents */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: activeTab === 'logs' ? 0 : '16px' }}>
              
              {/* TAB 1: REASONING LOGS TERMINAL */}
              {activeTab === 'logs' && (
                <LogsTerminal logs={logs} onClear={() => setLogs([])} />
              )}

              {/* TAB 2: CRM DATABASE EXPLORER */}
              {activeTab === 'crm' && (
                <div style={{ display: 'flex', gap: '16px', height: '100%', overflow: 'hidden' }}>
                  {/* Left List */}
                  <div style={{ width: '40%', borderRight: '1px solid var(--border-color)', overflowY: 'auto', paddingRight: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {customers.map(c => {
                      const refundRate = c.totalOrders > 0 ? (c.refundedOrdersCount / c.totalOrders) : 0;
                      return (
                        <div 
                          key={c.id} 
                          onClick={() => setSelectedCustomerId(c.id)}
                          style={{
                            padding: '10px',
                            borderRadius: '8px',
                            background: c.id === selectedCustomerId ? 'rgba(59, 130, 246, 0.1)' : 'rgba(255, 255, 255, 0.02)',
                            border: c.id === selectedCustomerId ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid var(--border-color)',
                            cursor: 'pointer',
                            transition: 'var(--transition-smooth)'
                          }}
                        >
                          <div style={{ fontWeight: 600, fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span>{c.name}</span>
                            {c.isVIP && <span className="text-amber" style={{ fontSize: '0.7rem', fontWeight: 700 }}>VIP</span>}
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                            <span>ID: {c.id}</span>
                            <span className={refundRate > 0.4 ? 'text-red' : ''}>Refunds: {c.refundedOrdersCount}/{c.totalOrders}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Right Detail Card */}
                  <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {selectedCustomer ? (
                      <div>
                        <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', marginBottom: '12px' }}>
                          <h3 style={{ fontSize: '1.2rem', color: 'white', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {selectedCustomer.name}
                            {selectedCustomer.isVIP && <ShieldCheck size={18} className="text-amber" />}
                          </h3>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{selectedCustomer.email}</span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px', fontSize: '0.8rem' }}>
                          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '6px' }}>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem', display: 'block' }}>Lifetime Value (LTV)</span>
                            <strong className="text-green" style={{ fontSize: '1.1rem' }}>${selectedCustomer.lifetimeValue}</strong>
                          </div>
                          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '6px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem', display: 'block' }}>Refund Rate</span>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                              <strong className={selectedCustomer.refundedOrdersCount / selectedCustomer.totalOrders > 0.4 ? 'text-red' : 'text-blue'} style={{ fontSize: '1.1rem' }}>
                                {selectedCustomer.totalOrders > 0 
                                  ? ((selectedCustomer.refundedOrdersCount / selectedCustomer.totalOrders) * 100).toFixed(0) + '%'
                                  : '0%'
                                }
                              </strong>
                              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                                ({selectedCustomer.refundedOrdersCount}/{selectedCustomer.totalOrders} orders)
                              </span>
                            </div>
                            <div style={{ height: '4px', width: '100%', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden', marginTop: '2px' }}>
                              <div style={{ 
                                height: '100%', 
                                width: `${selectedCustomer.totalOrders > 0 ? (selectedCustomer.refundedOrdersCount / selectedCustomer.totalOrders) * 100 : 0}%`, 
                                backgroundColor: selectedCustomer.refundedOrdersCount / selectedCustomer.totalOrders > 0.4 ? 'var(--accent-red)' : 'var(--accent-blue)',
                                borderRadius: '2px'
                              }}></div>
                            </div>
                          </div>
                        </div>

                        <h4 style={{ fontSize: '0.9rem', marginBottom: '6px', color: 'var(--text-secondary)' }}>Customer Orders:</h4>
                        {selectedCustomer.orders.map(order => (
                          <div key={order.id} style={{ background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color)', marginBottom: '8px', fontSize: '0.8rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontWeight: 600 }}>
                              <span>Order: {order.id}</span>
                              <span className="text-blue">{order.status}</span>
                            </div>
                            <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginBottom: '6px' }}>
                              Date: {order.purchaseDate} | Insurance: {order.shippingInsurance ? 'Yes' : 'No'}
                            </div>
                            <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '6px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                              {order.items.map(item => (
                                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                                  <span>{item.name} <span style={{ color: 'var(--text-muted)' }}>({item.category} / {item.condition})</span></span>
                                  <strong className="text-green">${item.price}</strong>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '40px' }}>
                        Select a customer to view complete database profile.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: REFUND POLICY VIEWER */}
              {activeTab === 'policy' && (
                <div style={{ height: '100%', overflowY: 'auto', paddingRight: '8px', fontSize: '0.88rem', lineHeight: '1.6', color: '#e2e8f0' }}>
                  <h3 style={{ fontSize: '1.2rem', color: 'white', marginBottom: '10px', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px' }}>
                    ShopSpace Store Return Policy Summary
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <h4 className="text-blue" style={{ fontSize: '0.95rem' }}>1. Return Window</h4>
                      <p>Standard items can be returned within <strong>30 days of delivery</strong> for a full refund to the original payment method.</p>
                    </div>
                    <div>
                      <h4 className="text-blue" style={{ fontSize: '0.95rem' }}>2. Late Returns</h4>
                      <p>Returns requested between <strong>30 and 45 days</strong> are eligible for **store credit** only. Returns requested after <strong>45 days</strong> are strictly **denied**.</p>
                    </div>
                    <div>
                      <h4 className="text-blue" style={{ fontSize: '0.95rem' }}>3. Category Guidelines</h4>
                      <p><strong>Electronics</strong>: Must be **unopened** in original seal. *Exception*: Defective electronics are eligible for refund/replacement within 90 days in any condition.<br />
                      <strong>Intimate Wear</strong>: Underwear, swimwear, bralettes are strictly **excluded** from returns for hygiene reasons.</p>
                    </div>
                    <div>
                      <h4 className="text-blue" style={{ fontSize: '0.95rem' }}>4. Shipping Policy</h4>
                      <p>If package is marked "Delivered" with proof, the company is not responsible for porch theft unless **shipping insurance** was purchased. Packages in transit with no scans for <strong>&gt;10 days</strong> are deemed lost and refunded.</p>
                    </div>
                    <div>
                      <h4 className="text-blue" style={{ fontSize: '0.95rem' }}>5. Return Fraud Prevention</h4>
                      <p>Customers with a **refund rate exceeding 40%** or more than **3 refunds** in 12 months are flagged. Automatic refunds are disabled, and requests must be escalated to a human supervisor.</p>
                    </div>
                    <div>
                      <h4 className="text-blue" style={{ fontSize: '0.95rem' }}>6. VIP Exception</h4>
                      <p>VIP customers (LTV &gt; $1000 and return rate &lt; 10%) are granted a **one-time courtesy extension** allowing a full refund for returns up to 45 days.</p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: SYSTEM SETTINGS */}
              {activeTab === 'settings' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', height: '100%', overflowY: 'auto' }}>
                  <h3 style={{ fontSize: '1.2rem', color: 'white', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px', margin: 0 }}>
                    Developer LLM Configurations
                  </h3>
                  
                  <div style={{ backgroundColor: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.15)', padding: '12px', borderRadius: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    💡 <strong>Default Execution (Simulated Agent Mode)</strong>: If no OpenAI API key is provided below, the app runs in a logical mock simulation which generates realistic reasoning logs and tool calls. Fill in the key to test real OpenAI completions!
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>OpenAI API Key</label>
                      {hasOpenaiEnv && (
                        <span style={{ fontSize: '0.7rem', color: '#10b981', background: 'rgba(16, 185, 129, 0.12)', padding: '2px 8px', borderRadius: '99px', fontWeight: 600 }}>
                          ✓ Loaded from Server (.env)
                        </span>
                      )}
                    </div>
                    <input 
                      type="password" 
                      placeholder={hasOpenaiEnv ? "••••••••••••••••" : "sk-proj-..."} 
                      value={openaiKey} 
                      onChange={(e) => saveKeys(e.target.value)}
                      className="custom-input"
                    />
                  </div>

                  <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <h3 style={{ fontSize: '1.1rem', color: 'white', margin: 0 }}>System Audio Controls</h3>
                    
                    <button 
                      onClick={() => setUseVoiceOutput(!useVoiceOutput)}
                      className="btn btn-secondary"
                      style={{ display: 'flex', alignItems: 'center', gap: '8px', width: 'fit-content' }}
                    >
                      {useVoiceOutput ? <Volume2 size={16} className="text-blue" /> : <VolumeX size={16} className="text-red" />}
                      <span>Text-to-Speech Output: {useVoiceOutput ? 'ENABLED' : 'DISABLED'}</span>
                    </button>
                  </div>

                  <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <h3 style={{ fontSize: '1.1rem', color: 'white', margin: 0 }}>Reset State</h3>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Restore all order logs, refunded counts, and customer databases back to initial mockup data. This is useful for re-running refund scenarios.</p>
                    <button 
                      onClick={handleResetCRM} 
                      disabled={isResetting}
                      className="btn btn-secondary"
                      style={{ border: '1px solid rgba(239,68,68,0.2)', color: 'var(--accent-red)', background: 'rgba(239,68,68,0.02)', width: 'fit-content', display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                      <RefreshCw size={14} className={isResetting ? 'spin' : ''} />
                      <span>{isResetting ? 'Resetting...' : 'Reset CRM Database'}</span>
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
