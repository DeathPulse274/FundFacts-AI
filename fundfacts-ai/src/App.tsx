import { useState, useEffect, useRef, MouseEvent } from 'react';
import { 
  CandlestickChart,
  Trash2, 
  HelpCircle, 
  AlertTriangle, 
  Send, 
  Menu, 
  X, 
  GraduationCap,
  ShieldCheck,
  Search,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Sun,
  Moon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Types
import { ChatMessage, ChatAPIResponse } from './types';

// Components
import DisclaimerBanner from './components/DisclaimerBanner';
import WelcomeModal from './components/WelcomeModal';
import SchemeList from './components/SchemeList';
import ChatMessageBubble from './components/ChatMessageBubble';
import Interactive3DCard from './components/Interactive3DCard';
import StockVisualizer from './components/StockVisualizer';

export default function App() {
  // Modal toggler: displays on startup if not dismissed previously
  const [isWelcomeModalOpen, setIsWelcomeModalOpen] = useState(false);
  const [isSidebarMobileOpen, setIsSidebarMobileOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [piiCategory, setPiiCategory] = useState<string | null>(null);

  // Theme control state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('theme') as 'light' | 'dark') || 'dark';
  });

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Sync theme to root classList and localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light');
    } else {
      root.classList.remove('light');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Messages list state (initialized from localStorage if present)
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem('chat_messages');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved chat messages:", e);
      }
    }
    return [
      {
        id: 'system-greeting',
        sender: 'assistant',
        text: 'Hello! I can answer factual questions about SBI Mutual Fund schemes based exclusively on official factsheets and regulatory Scheme Information Documents.\n\nWhat would you like to check today?',
        footerText: 'Compliance Verified Engine',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ];
  });

  // Persist messages list updates in localStorage
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('chat_messages', JSON.stringify(messages));
    }
  }, [messages]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Horizontal scroll suggestions control & states
  const suggestionsRowRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeftState, setScrollLeftState] = useState(0);
  const dragDistance = useRef(0);

  const updateScrollArrows = () => {
    if (suggestionsRowRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = suggestionsRowRef.current;
      setShowLeftArrow(scrollLeft > 2);
      setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 2);
    }
  };

  useEffect(() => {
    const el = suggestionsRowRef.current;
    if (!el) return;

    updateScrollArrows();
    el.addEventListener('scroll', updateScrollArrows);
    window.addEventListener('resize', updateScrollArrows);

    // Initial delay to allow rendering and layout to settle
    const timer = setTimeout(updateScrollArrows, 600);

    return () => {
      el.removeEventListener('scroll', updateScrollArrows);
      window.removeEventListener('resize', updateScrollArrows);
      clearTimeout(timer);
    };
  }, []);

  const handleMouseDown = (e: MouseEvent) => {
    if (!suggestionsRowRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - suggestionsRowRef.current.offsetLeft);
    setScrollLeftState(suggestionsRowRef.current.scrollLeft);
    dragDistance.current = 0;
  };

  const handleMouseLeaveOrUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging || !suggestionsRowRef.current) return;
    e.preventDefault();
    const x = e.pageX - suggestionsRowRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    dragDistance.current = Math.abs(x - startX);
    suggestionsRowRef.current.scrollLeft = scrollLeftState - walk;
  };

  const scrollSuggestions = (direction: 'left' | 'right') => {
    if (suggestionsRowRef.current) {
      const scrollAmount = direction === 'left' ? -220 : 220;
      suggestionsRowRef.current.scrollBy({
        left: scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  // Initialize welcome state
  useEffect(() => {
    const modalDismissed = sessionStorage.getItem('modalDismissed');
    if (!modalDismissed) {
      setIsWelcomeModalOpen(true);
    }
  }, []);


  // Force scroll window to layout base upon message lists updates
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Client-Side PII Validation RegEx filter checks
  const checkPII = (text: string): string | null => {
    const patterns = {
      'PAN Card': /\b[a-zA-Z]{5}[0-9]{4}[a-zA-Z]{1}\b/,
      'Aadhaar Number': /\b\d{4}\s\d{4}\s\d{4}\b|\b\d{12}\b/,
      'Phone Number': /\b\d{10}\b|\+91\s?\d{10}/,
      'Email Address': /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/
    };

    for (const [key, regex] of Object.entries(patterns)) {
      if (regex.test(text)) {
        return key;
      }
    }
    return null;
  };

  // Capture typing changes and validate PII warnings
  const handleInputChange = (text: string) => {
    setInputText(text);
    const piiDetected = checkPII(text);
    setPiiCategory(piiDetected);
  };

  // Submit question function
  const submitQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || checkPII(trimmed)) return;

    // Clear input state
    setInputText('');
    setPiiCategory(null);

    // Create user message
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      footerText: 'Investor Query',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ query: trimmed })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Server returned an endpoint error.');
      }

      const data: ChatAPIResponse = await response.json();

      setIsTyping(false);
      setMessages(prev => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: 'assistant',
          text: data.answer,
          isRefusal: data.is_refusal,
          sourceUrl: data.source_url,
          footerText: `Last updated from sources: ${data.last_updated}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);

    } catch (error: any) {
      console.error('Chat error:', error);
      setIsTyping(false);
      setMessages(prev => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          sender: 'assistant',
          text: `Compliance Alert: ${error.message || 'I encountered an unexpected connection timeout.'}`,
          footerText: 'System Notice',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  };

  // Clear chat action
  const handleClearChat = () => {
    if (window.confirm('Are you sure you want to clear the conversation?')) {
      setMessages([
        {
          id: 'system-greeting-restart',
          sender: 'assistant',
          text: 'Hello! I can answer factual questions about SBI Mutual Fund schemes based exclusively on official factsheets and regulatory Scheme Information Documents.\n\nWhat would you like to check today?',
          footerText: 'Compliance Verified Engine',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  };

  // Action presets click submission
  const handlePresetClick = (query: string) => {
    if (dragDistance.current > 12) return;
    submitQuery(query);
  };

  // When clicking on left side schemes, set up preset input
  const handleSchemeSelect = (schemeName: string) => {
    const question = `What is the exit load for ${schemeName}?`;
    setInputText(question);
    setPiiCategory(checkPII(question));
    setIsSidebarMobileOpen(false); // Close mobile drawer if clicked
  };

  // Dismiss modal
  const handleDismissModal = () => {
    setIsWelcomeModalOpen(false);
    sessionStorage.setItem('modalDismissed', 'true');
  };

  return (
    <div className={`h-screen flex flex-col bg-bg-dark ${theme === 'light' ? 'bg-gradient-to-b from-[#f8fafc] via-[#f1f5f9] to-[#edf2f7]' : 'bg-gradient-to-b from-[#080a0f] via-[#0b0e14] to-[#040507]'} font-sans text-text-primary overflow-hidden relative`}>
      {/* Dynamic Luminous Color Auras representing the facts metadata processing */}
      <div className="absolute top-[-5%] left-[-10%] w-[50%] h-[50%] rounded-full glow-spot-1 pointer-events-none blur-[120px] z-0 opacity-80" />
      <div className="absolute bottom-[10%] right-[-10%] w-[60%] h-[60%] rounded-full glow-spot-2 pointer-events-none blur-[140px] z-0 opacity-75" />
      <div className="absolute top-[30%] left-[25%] w-[40%] h-[40%] rounded-full glow-spot-3 pointer-events-none blur-[110px] z-0 opacity-40" />

      {/* Main Structural Grid Container */}
      <div className="flex-1 flex relative overflow-hidden z-10">
        
        {/* Left Side Navigation & Info Sidebar (Desktop always, Mobile drawer) */}
        <aside 
          className={`shrink-0 w-[290px] border-r border-border-color bg-bg-sidebar/90 backdrop-blur-2xl p-6 flex flex-col justify-between transition-all duration-300 z-50 overflow-y-auto
            md:static md:translate-x-0 absolute inset-y-0 left-0
            ${isSidebarMobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'}
          `}
        >
          <div className="flex flex-col gap-6 animate-fade-in">
            {/* User Agent Logo Header */}
            <div className="flex items-center justify-between pb-3 border-b border-border-color/60 gap-1">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-groww-green to-apple-blue flex items-center justify-center shadow-md shadow-groww-green/10 shrink-0">
                  <CandlestickChart className="w-5 h-5 text-white stroke-[2.2]" />
                </div>
                <div className="flex flex-col">
                  <span className="font-display font-light text-base tracking-wide text-text-primary uppercase">
                    FundFacts <span className="text-groww-green font-semibold">AI</span>
                  </span>
                  <span className="text-[9px] text-text-secondary font-semibold font-sans uppercase tracking-widest mt-0.5">
                    SBI Corpus Retrieval
                  </span>
                </div>
              </div>
              {/* Mobile Close Icon */}
              <button 
                onClick={() => setIsSidebarMobileOpen(false)}
                className="md:hidden text-text-secondary hover:text-text-primary p-1.5 border border-border-color/80 rounded-xl cursor-pointer hover:bg-white/5 transition-all"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Whitelisted Schemes Segment */}
            <div className="flex flex-col gap-2">
              <div className="text-[10px] uppercase text-text-secondary font-semibold tracking-wider mb-2 flex items-center gap-1.5 font-sans">
                <ShieldCheck className="w-3.5 h-3.5 text-groww-green" />
                <span>Whitelisted Schemes</span>
              </div>
              <div className="h-auto max-h-[310px] overflow-y-auto px-2 -mx-2 overflow-x-hidden">
                <SchemeList onSchemeSelect={handleSchemeSelect} theme={theme} />
              </div>
            </div>

            {/* Compliance Rules Box */}
            <div className={`flex flex-col gap-2 border rounded-2xl p-4 text-[12px] leading-relaxed font-sans shadow-lg transition-all ${
              theme === 'light'
                ? 'bg-bg-card border-border-color text-text-secondary shadow-sm'
                : 'bg-bg-card/45 backdrop-blur-md border border-border-color/70 text-text-secondary shadow-black/10'
            }`}>
              <div className="text-[10px] uppercase text-text-primary font-bold tracking-wider flex items-center gap-1.5 mb-2.5">
                <AlertTriangle className="w-3.5 h-3.5 text-warning-amber" />
                <span>Compliance Directives</span>
              </div>
              <p className="mb-2 font-semibold">
                All replies are restricted strictly to official corporate documentation dated up to May 2026.
              </p>
              <p className="font-semibold text-[11px] opacity-80">
                Calculations, advisor comparisons, and financial advice are blocked by local guardrails.
              </p>
            </div>
          </div>

          {/* Sidebar Footer AMFI Link */}
          <div className="pt-4 border-t border-border-color/60 mt-6 shrink-0">
            <a 
              href="https://www.amfiindia.com" 
              target="_blank" 
              rel="noopener noreferrer" 
              className={`flex items-center justify-center gap-2 border text-[11px] font-bold py-2.5 px-3 rounded-xl transition-all duration-200 shadow-md ${
                theme === 'light'
                  ? 'bg-bg-card border-border-color text-text-secondary hover:text-groww-green hover:border-groww-green/60 hover:bg-bg-card-hover shadow-sm'
                  : 'bg-bg-card/70 border-border-color/80 hover:border-groww-green/50 hover:bg-bg-card-hover/90 text-text-primary shadow-black/10'
              }`}
            >
              <GraduationCap className="w-4 h-4 text-text-secondary" />
              <span>Investor Education (AMFI)</span>
            </a>
          </div>
        </aside>

        {/* Sidebar Overlay on Mobile */}
        {isSidebarMobileOpen && (
          <div 
            onClick={() => setIsSidebarMobileOpen(false)}
            className="md:hidden fixed inset-0 bg-[#000000]/60 z-40 transition-opacity duration-300"
          />
        )}

        {/* Main Content Pane (FAQ Assistant Interface) */}
        <main className="flex-1 flex flex-col bg-transparent min-h-0 relative overflow-hidden">
          
          {/* Main Chat Header */}
          <header className="h-[70px] bg-bg-sidebar/90 backdrop-blur-xl border-b border-border-color flex items-center justify-between px-4 sm:px-6 shrink-0 z-10">
            <div className="flex items-center gap-3">
              {/* Navigation toggle drawer trigger for mobile screens */}
              <button 
                onClick={() => setIsSidebarMobileOpen(true)}
                className={`md:hidden p-2 border rounded-xl cursor-pointer shrink-0 transition-all ${
                  theme === 'light'
                    ? 'text-text-secondary border-border-color bg-bg-card hover:bg-bg-card-hover hover:border-groww-green'
                    : 'text-text-secondary hover:text-text-primary border-border-color bg-bg-card/40 hover:border-groww-green/40'
                }`}
              >
                <Menu className="w-4.5 h-4.5" />
              </button>

              <div className="flex items-center gap-2.5">
                <div className="status-indicator relative w-2 h-2 rounded-full bg-groww-green shadow-[0_0_8px_rgba(16,185,129,0.7)] shrink-0">
                  <span className="absolute inset-0 rounded-full border border-groww-green animate-pulse-ring" />
                </div>
                <div className="flex flex-col leading-tight">
                  <h1 className="font-display font-light text-sm sm:text-base text-text-primary tracking-wide">
                    SBI Mutual Fund <span className="text-groww-green font-medium">FAQ Agent</span>
                  </h1>
                  <span className="text-[10px] sm:text-xs text-text-secondary font-medium tracking-wide">
                    Verified facts-only retrieval engine
                  </span>
                </div>
              </div>
            </div>

            {/* Dynamic Compliance Badge replacing top bar */}
            <div className="hidden lg:flex items-center gap-2 bg-warning-amber/10 border border-warning-amber/25 px-3 py-1.5 rounded-full select-none text-[11px] font-sans font-medium transition-all shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-warning-amber animate-pulse shadow-[0_0_6px_#f59e0b]" />
              <span className="text-text-primary font-bold">Facts-Only Compliance</span>
              <span className="text-text-muted opacity-50 select-none">|</span>
              <span className="text-text-secondary font-semibold">Regulatory Corpus Verified</span>
            </div>

            {/* Quick Actions (Theme Switcher, Help, Clear Trash) */}
            <div className="flex items-center gap-2.5">
              <button 
                onClick={toggleTheme}
                className={`w-8.5 h-8.5 border rounded-xl flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95 shadow-sm ${
                  theme === 'light'
                    ? 'border-border-color bg-bg-card text-text-secondary hover:text-text-primary hover:border-groww-green hover:bg-bg-card-hover'
                    : 'border-border-color bg-bg-card/60 text-text-secondary hover:text-text-primary hover:border-groww-green/30 hover:bg-bg-card-hover'
                }`}
                title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              >
                {theme === 'light' ? <Moon className="w-4 h-4 text-groww-green" /> : <Sun className="w-4 h-4 text-warning-amber" />}
              </button>
              <button 
                onClick={() => setIsWelcomeModalOpen(true)}
                className={`w-8.5 h-8.5 border rounded-xl flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95 shadow-sm ${
                  theme === 'light'
                    ? 'border-border-color bg-bg-card text-text-secondary hover:text-text-primary hover:border-apple-blue hover:bg-bg-card-hover'
                    : 'border-border-color bg-bg-card/60 text-text-secondary hover:text-text-primary hover:border-apple-blue/30 hover:bg-bg-card-hover'
                }`}
                title="Help guidelines"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
              <button 
                onClick={handleClearChat}
                className={`w-8.5 h-8.5 border rounded-xl flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95 shadow-sm ${
                  theme === 'light'
                    ? 'border-border-color bg-bg-card text-text-secondary hover:text-warning-red hover:border-warning-red hover:bg-bg-card-hover'
                    : 'border-border-color bg-bg-card/60 text-text-secondary hover:text-warning-red hover:border-warning-red/30 hover:bg-bg-card-hover'
                }`}
                title="Clear chat history"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Static background & scrollable content container */}
          <div className="flex-1 relative z-0 min-h-0">
            {/* Dynamic generative stock candles and curves as interactive asset design */}
            <StockVisualizer theme={theme} />

            {/* Chat Messages Frame list */}
            <div className={`absolute inset-0 overflow-y-auto px-4 sm:px-6 py-6 flex flex-col gap-4 z-10 [perspective:1400px] [transform-style:preserve-3d] ${
              theme === 'light' ? 'bg-transparent border-x border-border-color/15' : 'bg-transparent'
            }`}>
              {messages.map((message) => (
                <div key={message.id} className="relative z-10 w-full flex flex-col">
                  <ChatMessageBubble message={message} theme={theme} />
                </div>
              ))}

              {/* Bouncing Dots Chatbot Typing Indication bubble */}
              {isTyping && (
                <div className="flex gap-3 max-w-[75%] my-2 self-start animate-fade-in relative z-10">
                  <div className={`w-8.5 h-8.5 rounded-full flex items-center justify-center border shrink-0 shadow-md ${
                    theme === 'light' ? 'bg-bg-card border-border-color/80 text-text-secondary' : 'bg-bg-card/85 border-border-color text-text-secondary'
                  }`}>
                    <CandlestickChart className="w-4 h-4 animate-pulse text-groww-green" />
                  </div>
                  <div className={`rounded-2xl px-5 py-3.5 border rounded-tl-[4px] flex items-center justify-center shadow-lg ${
                    theme === 'light' 
                      ? 'bg-bg-card border-border-color text-text-primary shadow-sm' 
                      : 'bg-bg-card/90 border-border-color text-text-primary shadow-black/25'
                  }`}>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-groww-green dot-bounce-1" />
                      <span className="w-1.5 h-1.5 rounded-full bg-groww-green dot-bounce-2" />
                      <span className="w-1.5 h-1.5 rounded-full bg-groww-green dot-bounce-3" />
                    </div>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} className="relative z-10" />
            </div>
          </div>

          {/* PII Block Warning Alert Banner overlay over footers */}
          {piiCategory && (
            <div className="bg-[#ff9f0a]/10 text-[#ff9f0a] border-y border-[#ff9f0a]/25 px-4 sm:px-6 py-2.5 flex items-center gap-2.5 text-xs font-semibold font-sans select-none tracking-tight">
              <AlertTriangle className="w-4 h-4 text-[#ff9f0a] shrink-0 animate-pulse" />
              <span>Personally Identifiable Information ({piiCategory}) detected. Filter blocked submission.</span>
            </div>
          )}

          {/* Chat Input Console area footer */}
          <footer className="border-t border-border-color/80 bg-bg-sidebar/95 backdrop-blur-xl px-4 sm:px-6 py-4 flex flex-col gap-3.5 shrink-0 font-sans z-15 shadow-2xl">
            
            {/* Action suggestions pre-clickable Chips wrapper */}
            <div className="flex items-center gap-2 py-1.5 px-0.5 animate-fade-in w-full select-none relative">
              <span className="text-[9px] uppercase font-bold tracking-widest text-text-secondary flex items-center gap-1 shrink-0 mr-1">
                <Sparkles className="w-3.5 h-3.5 text-groww-green animate-pulse" />
                <span className="hidden xs:inline">Suggestions:</span>
              </span>
              
              <div className="relative flex-1 flex items-center min-w-0">
                {/* Left Arrow Button */}
                {showLeftArrow && (
                  <button
                    type="button"
                    onClick={() => scrollSuggestions('left')}
                    className={`absolute left-0 z-10 p-1.5 rounded-full shadow-lg backdrop-blur-md border border-border-color transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer flex items-center justify-center ${
                      theme === 'light' 
                        ? 'bg-white/90 text-text-secondary hover:text-groww-green hover:border-groww-green' 
                        : 'bg-bg-card/90 text-text-primary hover:text-groww-green hover:border-groww-green'
                    }`}
                    style={{ left: '2px' }}
                    aria-label="Scroll Left"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                )}

                {/* Scrollable Container with drag-to-scroll */}
                <div 
                  ref={suggestionsRowRef}
                  onMouseDown={handleMouseDown}
                  onMouseLeave={handleMouseLeaveOrUp}
                  onMouseUp={handleMouseLeaveOrUp}
                  onMouseMove={handleMouseMove}
                  className={`flex items-center gap-2 overflow-x-auto scrollbar-none py-1 flex-1 min-w-0 transition-transform ${isDragging ? 'cursor-grabbing select-none' : 'cursor-grab'}`}
                >
                  <button
                    type="button"
                    onClick={() => handlePresetClick('What is the exit load for SBI Small Cap Fund?')}
                    className={`border px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all duration-300 shadow-sm outline-none shrink-0 whitespace-nowrap hover:scale-[1.02] active:scale-95 ${
                      theme === 'light'
                        ? 'bg-bg-card border-border-color text-text-secondary hover:text-groww-green hover:border-groww-green/60 hover:bg-bg-card-hover'
                        : 'bg-bg-card/77 border border-border-color hover:border-groww-green/50 hover:bg-bg-card-hover text-text-secondary hover:text-text-primary hover:shadow-[0_4px_12px_rgba(16,185,129,0.15)]'
                    }`}
                  >
                    What is the exit load for SBI Small & Midcap?
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePresetClick('What is the minimum SIP amount for SBI Nifty Next 50 Index Fund?')}
                    className={`border px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all duration-300 shadow-sm outline-none shrink-0 whitespace-nowrap hover:scale-[1.02] active:scale-95 ${
                      theme === 'light'
                        ? 'bg-bg-card border-border-color text-text-secondary hover:text-groww-green hover:border-groww-green/60 hover:bg-bg-card-hover'
                        : 'bg-bg-card/77 border border-border-color/85 hover:border-groww-green/50 hover:bg-bg-card-hover text-text-secondary hover:text-text-primary hover:shadow-[0_4px_12px_rgba(16,185,129,0.15)]'
                    }`}
                  >
                    What is the minimum SIP amount for SBI Nifty Next 50?
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePresetClick('Is there a lock-in period for SBI Children\'s Benefit Fund Investment plan?')}
                    className={`border px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all duration-300 shadow-sm outline-none shrink-0 whitespace-nowrap hover:scale-[1.02] active:scale-95 ${
                      theme === 'light'
                        ? 'bg-bg-card border-border-color text-text-secondary hover:text-groww-green hover:border-groww-green/60 hover:bg-bg-card-hover'
                        : 'bg-bg-card/77 border border-border-color/85 hover:border-groww-green/50 hover:bg-bg-card-hover text-text-secondary hover:text-text-primary hover:shadow-[0_4px_12px_rgba(16,185,129,0.15)]'
                    }`}
                  >
                    Is there a lock-in period for SBI Children's Benefit?
                  </button>
                </div>

                {/* Right Arrow Button */}
                {showRightArrow && (
                  <button
                    type="button"
                    onClick={() => scrollSuggestions('right')}
                    className={`absolute right-0 z-10 p-1.5 rounded-full shadow-lg backdrop-blur-md border border-border-color transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer flex items-center justify-center ${
                      theme === 'light' 
                        ? 'bg-white/90 text-text-secondary hover:text-groww-green hover:border-groww-green' 
                        : 'bg-bg-card/90 text-text-primary hover:text-groww-green hover:border-groww-green'
                    }`}
                    style={{ right: '2px' }}
                    aria-label="Scroll Right"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Messaging Input form console */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                submitQuery(inputText);
              }}
              className="w-full relative"
            >
              <div className={`flex items-center backdrop-blur-md border rounded-full overflow-hidden px-4 py-1.5 gap-2.5 transition-all
                ${theme === 'light' ? 'bg-white shadow-sm shadow-slate-100' : 'bg-bg-card/95 shadow-md shadow-black/10'}
                ${piiCategory 
                  ? 'border-warning-amber focus-within:shadow-[0_0_12px_rgba(255,159,10,0.15)]' 
                  : theme === 'light'
                    ? 'border-border-color/85 focus-within:border-groww-green focus-within:shadow-[0_0_10px_rgba(16,185,129,0.12)]'
                    : 'border-border-color focus-within:border-groww-green focus-within:shadow-[0_0_12px_rgba(16,185,129,0.18)]'
                }`}
              >
                <Search className="w-4 h-4 text-text-muted shrink-0" />
                <input 
                  type="text"
                  maxLength={300}
                  placeholder="Query exit loads, expense ratios, lock-ins..."
                  value={inputText}
                  onChange={(e) => handleInputChange(e.target.value)}
                  className="flex-1 bg-transparent border-none outline-none py-2 text-xs sm:text-sm text-text-primary placeholder-text-muted font-semibold tracking-wide"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || !!piiCategory}
                  className="bg-gradient-to-r from-groww-green to-apple-blue text-white shrink-0 w-8 sm:w-8.5 h-8 sm:h-8.5 rounded-full flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-md disabled:bg-bg-card-hover disabled:text-text-muted disabled:cursor-not-allowed disabled:scale-100 disabled:from-transparent disabled:to-transparent disabled:border disabled:border-border-color"
                  title="Send message"
                >
                  <Send className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              </div>
            </form>
          </footer>
        </main>
      </div>

      {/* Onboarding Welcome dialog */}
      <WelcomeModal 
        isOpen={isWelcomeModalOpen} 
        onClose={handleDismissModal} 
        theme={theme}
      />
    </div >
  );
}

