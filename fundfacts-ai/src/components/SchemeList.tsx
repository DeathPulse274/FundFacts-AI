import { Scheme } from '../types';
import { WHITELISTED_SCHEMES } from '../data/schemes';
import Interactive3DCard from './Interactive3DCard';

interface SchemeListProps {
  onSchemeSelect: (schemeName: string) => void;
  theme?: 'light' | 'dark';
}

export default function SchemeList({ onSchemeSelect, theme = 'dark' }: SchemeListProps) {
  return (
    <div className="flex flex-col gap-2.5">
      {WHITELISTED_SCHEMES.map((scheme: Scheme) => (
        <div key={scheme.id} className="w-full">
          <Interactive3DCard
            strength={7}
            onClick={() => onSchemeSelect(scheme.name)}
          >
            <div className={`group p-3 rounded-xl border border-border-color cursor-pointer transition-all duration-300 select-none text-left shadow-md bg-bg-card/90 hover:bg-bg-card-hover hover:border-groww-green/50 shadow-black/5`}>
              <div className="font-bold text-xs sm:text-sm leading-tight text-text-primary group-hover:text-groww-green transition-colors">
                {scheme.name}
              </div>
              {scheme.description && (
                <p className="text-[10px] mt-1.5 leading-snug line-clamp-2 font-medium text-text-secondary group-hover:text-text-primary transition-colors">
                  {scheme.description}
                </p>
              )}
            </div>
          </Interactive3DCard>
        </div>
      ))}
    </div>
  );
}
