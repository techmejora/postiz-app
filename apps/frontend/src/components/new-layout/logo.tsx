'use client';

export const Logo = () => {
  return (
    <div className="flex items-center gap-[10px] min-w-0 px-[4px]">
      <img
        src="/apple-touch-icon.png"
        alt=""
        className="w-[36px] h-[36px] object-contain shrink-0"
      />
      <div className="min-w-0 mobile:hidden">
        <div className="text-[15px] font-[700] leading-[1.1] text-newTextColor truncate">
          Mejora Social
        </div>
        <div className="text-[11px] text-textItemBlur leading-[1.2]">
          Plan, publish, review
        </div>
      </div>
    </div>
  );
};
