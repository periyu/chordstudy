import React from 'react';
import { X } from 'lucide-react';

interface ShortcutSheetProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_ROWS: { keys: string; desc: string }[] = [
  { keys: 'C D E F G A B', desc: '근음 선택 (소리 없음)' },
  { keys: '[  /  ]', desc: '♭ / ♯ 반음 토글 (소리 없음)' },
  { keys: '1 – 9, 0, -, =', desc: '코드 변형 선택 및 재생' },
  { keys: '←  /  →', desc: '낮은 / 높은 옥타브 근음 전환 (소리 없음)' },
  { keys: '↓  /  ↑', desc: '트랜스포즈 -1 / +1 반음 (소리 없음)' },
  { keys: 'R', desc: '트랜스포즈 0으로 초기화' },
  { keys: 'P', desc: '화음 / 아르페지오 전환' },
  { keys: 'Space', desc: '현재 코드 다시 듣기' },
];

export const ShortcutSheet: React.FC<ShortcutSheetProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-6"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          e.preventDefault();
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label="키보드 단축키 안내"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#16181c] border border-[#2a2e38] p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-[#f2f0ec]">PC 키보드 단축키</h2>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              onClose();
            }}
            aria-label="닫기"
            className="pad-btn min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#9ca2ad] hover:text-[#f2f0ec] hover:bg-[#23262e] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-[#22252d]">
          {SHORTCUT_ROWS.map((row) => (
            <div key={row.keys} className="flex items-center justify-between gap-4 py-2.5 text-sm">
              <span className="font-mono text-xs text-[#e8a845] whitespace-nowrap">{row.keys}</span>
              <span className="text-[#c9cdd4] text-right">{row.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
