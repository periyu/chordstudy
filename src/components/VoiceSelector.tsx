import React from 'react';
import { VOICE_OPTIONS, type VoiceId } from '../lib/audioEngine';

interface VoiceSelectorProps {
  voiceId: VoiceId;
  pressedId: string | null;
  compact?: boolean;
  onSelectVoice: (id: VoiceId) => void;
}

export const VoiceSelector: React.FC<VoiceSelectorProps> = ({
  voiceId,
  pressedId,
  compact = false,
  onSelectVoice,
}) => {
  const buttons = (
    <div
      className={`grid grid-cols-5 ${compact ? 'gap-0.5' : 'gap-1'}`}
      role="radiogroup"
      aria-label="악기 음색"
    >
      {VOICE_OPTIONS.map((voice) => {
        const isSelected = voiceId === voice.id;
        return (
          <button
            key={voice.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            data-pressed={pressedId === `voice-${voice.id}` ? 'true' : 'false'}
            onPointerDown={(e) => {
              e.preventDefault();
              onSelectVoice(voice.id);
            }}
            className={`pad-btn flex items-center justify-center whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-[#e8a845] cursor-pointer transition-colors ${
              compact
                ? 'min-h-[30px] sm:min-h-[34px] px-1.5 sm:px-2 rounded-lg text-[10px] sm:text-[11px] font-medium'
                : 'min-h-[36px] sm:min-h-[40px] px-1 sm:px-2.5 rounded-xl text-[11px] sm:text-xs font-medium'
            } ${
              isSelected
                ? 'bg-[#282c36] text-[#f5f2ed] border border-[#3a404d] shadow-sm'
                : 'bg-transparent text-[#858b97] border border-transparent hover:text-[#cbd0d9] hover:bg-[#1e2127]'
            }`}
          >
            {compact ? (
              <>
                <span className="lg:hidden">{voice.shortLabel}</span>
                <span className="hidden lg:inline">{voice.label}</span>
              </>
            ) : (
              <>
                <span className="sm:hidden">{voice.shortLabel}</span>
                <span className="hidden sm:inline">{voice.label}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );

  if (compact) {
    return (
      <div
        aria-label="음색 선택"
        className="rounded-xl bg-[#0f1114] border border-[#23262e] p-0.5 flex-1 min-w-0 max-w-[440px]"
      >
        {buttons}
      </div>
    );
  }

  return (
    <section
      aria-label="음색 선택"
      className="rounded-2xl bg-[#16181c] border border-[#252830] p-1 sm:p-1.5"
    >
      {buttons}
    </section>
  );
};
