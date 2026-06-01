import { AlertTriangle } from 'lucide-react';

interface DisclaimerBannerProps {
  theme?: 'light' | 'dark';
}

export default function DisclaimerBanner({ theme = 'dark' }: DisclaimerBannerProps) {
  return (
    <div 
      id="disclaimerBanner" 
      className={`h-[36px] border-b border-border-color text-text-secondary flex items-center justify-center text-[11px] sm:text-[12px] font-sans font-semibold tracking-wide px-4 select-none shrink-0 shadow-md ${
        theme === 'light'
          ? 'bg-gradient-to-r from-slate-50 via-white to-slate-100 text-text-secondary'
          : 'bg-gradient-to-r from-[#0c0e12] via-bg-sidebar to-[#080b0f] text-text-secondary'
      }`}
    >
      <span className={`py-0.5 px-2 rounded-full mr-2 text-[9px] sm:text-[10px] font-bold tracking-wider flex items-center gap-1.5 uppercase border ${
        theme === 'light'
          ? 'bg-warning-amber/10 text-warning-amber border-warning-amber/30'
          : 'bg-warning-amber/15 text-warning-amber border-warning-amber/20'
      }`}>
        <AlertTriangle className="w-3 h-3 shrink-0" />
        Important
      </span>
      <span className="text-text-primary font-bold">Facts-Only Compliance</span>
      <span className="text-text-muted mx-2 shrink-0">|</span>
      <span>No Investment Advice Provided</span>
    </div>
  );
}
