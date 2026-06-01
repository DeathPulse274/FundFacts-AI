import { useEffect, useState } from 'react';
import { CandlestickChart, Check, X, Shield, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme?: 'light' | 'dark';
}

export default function WelcomeModal({ isOpen, onClose, theme = 'dark' }: WelcomeModalProps) {
  const [shouldRender, setShouldRender] = useState(isOpen);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
    }
  }, [isOpen]);

  if (!shouldRender) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div 
          id="welcomeModal"
          className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[2000] p-4 font-sans [perspective:1200px]"
        >
          <motion.div 
            initial={{ opacity: 0, scale: 0.94, rotateX: 18, y: 40 }}
            animate={{ opacity: 1, scale: 1, rotateX: 0, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, rotateX: -12, y: 30 }}
            transition={{ type: 'spring', stiffness: 130, damping: 18 }}
            style={{ transformStyle: 'preserve-3d' }}
            className={`border rounded-2xl w-full max-w-[620px] p-6 sm:p-8 flex flex-col gap-6 text-text-primary backdrop-blur-2xl transition-all duration-300 ${
              theme === 'light' 
                ? 'bg-white border-border-color shadow-[0_24px_50px_rgba(0,0,0,0.08)] text-text-primary' 
                : 'bg-bg-sidebar/95 border border-border-color shadow-[0_24px_80px_rgba(16,185,129,0.1)]'
            }`}
          >
            {/* Modal Header */}
            <div className="border-b border-border-color/70 pb-5">
              <div className="flex items-center gap-2.5 text-text-primary mb-3">
                <CandlestickChart className="w-5 h-5 text-groww-green" />
                <span className="text-xs font-semibold tracking-widest text-text-secondary uppercase font-sans">
                  FundFacts AI &bull; System Compliance
                </span>
              </div>
              <h3 className={`text-2xl sm:text-3xl font-display font-bold tracking-tight leading-tight ${
                theme === 'light' ? 'text-slate-900' : 'text-text-primary'
              }`}>
                Factual Search & Compliance Parameters
              </h3>
            </div>
            
            {/* Modal Body */}
            <div className="text-sm leading-relaxed text-text-secondary flex flex-col gap-5">
              <p className="text-text-secondary font-semibold text-xs sm:text-sm">
                This verification engine indexes official, regulated Scheme Information Documents and Key Information Memorandums for SBI Mutual Fund on a facts-only retrieval pipeline.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Safe queries */}
                <div className={`border rounded-xl p-4 transition-all duration-300 shadow-sm ${
                  theme === 'light' 
                    ? 'bg-slate-50/50 border-slate-200/80 hover:bg-slate-50' 
                    : 'bg-bg-card/55 border border-border-color hover:bg-bg-card-hover/75'
                }`}>
                  <h4 className="flex items-center gap-2 text-text-primary font-bold text-xs sm:text-sm mb-3 tracking-tight">
                    <span className="w-4 h-4 rounded-full bg-groww-green/10 text-groww-green flex items-center justify-center">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                    Permitted Parameters
                  </h4>
                  <ul className="space-y-2 text-[11px] sm:text-xs text-text-secondary font-semibold">
                    <li className="flex items-start gap-1.5 leading-snug">
                      <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0 mt-0.5" />
                      <span>Verify <strong className="text-text-primary font-bold">Exit Loads & Charges</strong> details</span>
                    </li>
                    <li className="flex items-start gap-1.5 leading-snug">
                      <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0 mt-0.5" />
                      <span>Retrieve <strong className="text-text-primary font-bold">Expense Ratios</strong> limits</span>
                    </li>
                    <li className="flex items-start gap-1.5 leading-snug">
                      <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0 mt-0.5" />
                      <span>Query <strong className="text-text-primary font-bold">Minimum Investment</strong> limits</span>
                    </li>
                    <li className="flex items-start gap-1.5 leading-snug">
                      <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0 mt-0.5" />
                      <span>Confirm official <strong className="text-text-primary font-bold">Lock-in periods</strong></span>
                    </li>
                  </ul>
                </div>
                
                {/* Blocked queries */}
                <div className={`border rounded-xl p-4 transition-all duration-300 shadow-sm ${
                  theme === 'light' 
                    ? 'bg-slate-50/50 border-slate-200/80 hover:bg-slate-100/50' 
                    : 'bg-bg-card/55 border border-border-color hover:bg-bg-card-hover/75'
                }`}>
                  <h4 className="flex items-center gap-2 text-text-primary font-bold text-xs sm:text-sm mb-3 tracking-tight">
                    <span className="w-4 h-4 rounded-full bg-warning-red/10 text-warning-red flex items-center justify-center">
                      <X className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                    Prohibited Information
                  </h4>
                  <ul className="space-y-2 text-[11px] sm:text-xs text-text-secondary font-semibold">
                    <li className="flex items-start gap-1.5 leading-snug">
                      <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0 mt-0.5" />
                      <span>Investment advice and recommendations</span>
                    </li>
                    <li className="flex items-start gap-1.5 leading-snug">
                      <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0 mt-0.5" />
                      <span>Hypothetical returns and projections</span>
                    </li>
                    <li className="flex items-start gap-1.5 leading-snug">
                      <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0 mt-0.5" />
                      <span>Subjective comparisons and reviews</span>
                    </li>
                    <li className="flex items-start gap-1.5 leading-snug">
                      <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0 mt-0.5" />
                      <span>Personally identifiable information (PII)</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Security box */}
              <div className={`border rounded-xl p-3 flex gap-3 text-xs leading-relaxed font-semibold transition-colors duration-300 ${
                theme === 'light'
                  ? 'bg-groww-green/10 border-groww-green/30 text-text-secondary'
                  : 'bg-groww-green/10 border border-groww-green/20 text-text-secondary'
              }`}>
                <Shield className="w-4.5 h-4.5 text-groww-green shrink-0 mt-0.5" />
                <span>
                  <strong className="text-text-primary font-bold">Client-Side Guardrails:</strong> Input text is filtered automatically for sensitive metrics (PAN, Aadhaar, metrics). All records remain local to your session memory.
                </span>
              </div>
            </div>
            
            {/* Modal Footer */}
            <div className="flex justify-end border-t border-border-color/70 pt-4 mt-1">
              <button 
                id="closeModalBtn"
                onClick={onClose}
                className="bg-gradient-to-r from-groww-green to-apple-blue text-white font-semibold px-5 py-2.5 rounded-lg text-xs tracking-wide transition duration-200 active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-md shadow-groww-green/20 hover:brightness-110"
              >
                I Agree & Continue
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
