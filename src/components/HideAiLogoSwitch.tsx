import {
  HIDE_AI_LOGO_HELP_TEXT,
  HIDE_AI_LOGO_LABEL,
  useHideAiLogoPreference,
} from '../lib/aiLogoPreference';

interface HideAiLogoSwitchProps {
  extraNote?: string;
  className?: string;
}

export function HideAiLogoSwitch({ extraNote, className = '' }: HideAiLogoSwitchProps) {
  const [hideAiLogo, setHideAiLogo] = useHideAiLogoPreference();

  return (
    <div
      className={`flex flex-col gap-1.5 rounded-xl border border-violet-300/[0.2] bg-[#080B18]/90 px-3.5 py-2.5 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-white">{HIDE_AI_LOGO_LABEL}</span>
          <span
            className={`font-mono-num rounded-md px-2 py-0.5 text-[10px] font-semibold ${
              hideAiLogo
                ? 'bg-[#34A876]/20 text-[#7BE0B2]'
                : 'bg-white/[0.08] text-[#C4CCE2]'
            }`}
          >
            {hideAiLogo ? 'Activado · nologo=true' : 'Desactivado · nologo=false'}
          </span>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={hideAiLogo}
          aria-label={HIDE_AI_LOGO_LABEL}
          onClick={() => setHideAiLogo(!hideAiLogo)}
          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F7CC6B] ${
            hideAiLogo
              ? 'border-[#34A876]/70 bg-[#34A876]/35'
              : 'border-white/[0.2] bg-[#161B30]'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full shadow transition-transform ${
              hideAiLogo
                ? 'translate-x-6 bg-[#7BE0B2]'
                : 'translate-x-1 bg-[#AEB7D1]'
            }`}
          />
        </button>
      </div>

      <p className="text-[11px] leading-relaxed text-[#9EA7C2]">
        {HIDE_AI_LOGO_HELP_TEXT}
        {extraNote ? ` ${extraNote}` : ''}
      </p>
    </div>
  );
}
