import { CandlestickChart, User, FileText, ExternalLink, ShieldAlert } from 'lucide-react';
import { motion } from 'motion/react';
import { ChatMessage } from '../types';

interface ChatMessageBubbleProps {
  message: ChatMessage;
  theme?: 'light' | 'dark';
}

export default function ChatMessageBubble({ message, theme = 'dark' }: ChatMessageBubbleProps) {
  const isAssistant = message.sender === 'assistant';

  // Parse markdown-style links: [text](url) -> custom styled anchor tags
  const parseMarkdownLinks = (text: string) => {
    // Regex for matching standard markdown links [label](url)
    const mdLinkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
    
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = mdLinkRegex.exec(text)) !== null) {
      // Add text before the link
      if (match.index > lastIndex) {
        parts.push(text.substring(lastIndex, match.index));
      }

      const label = match[1];
      const url = match[2];

      // Add the link element
      parts.push(
        <a
          key={match.index}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-apple-blue hover:text-groww-green hover:underline font-bold transition-colors"
        >
          {label}
        </a>
      );

      lastIndex = mdLinkRegex.lastIndex;
    }

    // Add remaining text
    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }

    return parts.length > 0 ? parts : text;
  };

  // Helper to extract a file name from the source URL
  const getCitationTitle = (url?: string) => {
    if (!url) return 'Official Document';
    try {
      const parts = url.split('/');
      const last = parts[parts.length - 1];
      return last ? decodeURIComponent(last).replace(/\.(pdf|html)$/i, '') : 'Official Document';
    } catch {
      return 'Official Document';
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.96, rotateX: 8, y: 18 }}
      animate={{ opacity: 1, scale: 1, rotateX: 0, y: 0 }}
      whileHover={{ 
        scale: 1.015,
        rotateY: isAssistant ? 3.5 : -3.5,
        rotateX: 1,
        z: 10,
        transition: { duration: 0.2 } 
      }}
      transition={{ type: 'spring', stiffness: 140, damping: 15 }}
      style={{ 
        transformOrigin: isAssistant ? 'bottom left' : 'bottom right',
        transformStyle: 'preserve-3d',
        perspective: '1200px'
      }}
      className={`flex gap-3 max-w-[85%] sm:max-w-[75%] my-2 transition-all duration-300 ${
        isAssistant ? 'self-start' : 'self-end flex-row-reverse'
      }`}
    >
      {/* Avatar Container */}
      <div 
        className={`w-8.5 h-8.5 rounded-full flex items-center justify-center shrink-0 border select-none shadow-md ${
          isAssistant 
            ? 'bg-gradient-to-tr from-groww-green to-apple-blue text-white border-groww-green/25' 
            : 'bg-gradient-to-tr from-apple-blue to-groww-green text-white border-apple-blue/25'
        }`}
      >
        {isAssistant ? <CandlestickChart className="w-4 h-4 text-white" /> : <User className="w-4 h-4 text-white" />}
      </div>

      {/* Bubble Content */}
      <div 
        className={`rounded-2xl px-4 py-3 border text-[13px] sm:text-[14px] leading-relaxed shadow-lg ${
          isAssistant 
            ? theme === 'light'
              ? 'bg-bg-card border-border-color text-text-primary rounded-tl-[4px] shadow-md'
              : 'bg-bg-card/90 backdrop-blur-md border-border-color text-text-primary rounded-tl-[4px] shadow-md' 
            : 'bg-gradient-to-tr from-groww-green to-apple-blue border-groww-green/20 text-white rounded-tr-[4px] shadow-md shadow-groww-green/10 font-bold'
        }`}
      >
        <div className="whitespace-pre-line font-normal tracking-wide">
          {typeof message.text === 'string' ? parseMarkdownLinks(message.text) : message.text}
        </div>

        {/* Citation Card inside Assistant Bubble */}
        {isAssistant && message.sourceUrl && !message.isRefusal && (
          <div className="mt-3 pt-2.5 border-t border-border-color/60">
            <a 
              href={message.sourceUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className={`flex items-center gap-2 border rounded-xl px-3 py-2 text-[11px] text-groww-green font-semibold transition-all group shadow-sm ${
                theme === 'light'
                  ? 'bg-slate-50 border-border-color/85 hover:border-groww-green hover:bg-slate-100/80'
                  : 'bg-bg-card-hover border border-border-color hover:border-groww-green'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-groww-green shrink-0" />
              <span className="flex-1 text-text-primary opacity-85 group-hover:opacity-100 transition-opacity truncate font-bold">
                {getCitationTitle(message.sourceUrl)}
              </span>
              <ExternalLink className="w-3 h-3 text-groww-green shrink-0 opacity-80 group-hover:opacity-100" />
            </a>
          </div>
        )}

        {/* Dynamic Verification Badge inside Assistant bubble */}
        {isAssistant && (
          <div className="flex items-center gap-1.5 mt-2 select-none">
            <span className={`inline-block w-1.5 h-1.5 rounded-full ${message.isRefusal ? 'bg-[#ff453a]' : 'bg-[#30d158] animate-pulse shadow-[0_0_6px_#30d158]'}`} />
            <span className="text-[9px] tracking-wide text-text-secondary font-bold uppercase font-sans">
              {message.isRefusal ? 'Advice Blocked' : 'Factual Reference Verified'}
            </span>
          </div>
        )}

        {/* Message Footer Info */}
        <span className={`block text-[10px] opacity-60 mt-1 select-none font-bold text-right text-text-secondary`}>
          {isAssistant ? (message.lastUpdated ? `Source: ${message.lastUpdated}` : 'Verified Corpus') : 'Investor Query'}
        </span>
      </div>
    </motion.div>
  );
}
