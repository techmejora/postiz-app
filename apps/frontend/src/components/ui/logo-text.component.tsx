import React from 'react';

// Wordmark placeholder. A finished logo will replace this block.
export const LogoTextComponent = () => {
  return (
    <div className="flex items-center gap-[10px]" aria-label="Mejora Social">
      <div className="w-[36px] h-[36px] rounded-[8px] bg-[#612BD3] text-white flex items-center justify-center text-[12px] font-[700]">
        MS
      </div>
      <div className="text-[22px] font-[700] tracking-tight">Mejora Social</div>
    </div>
  );
};
