import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Logo } from '@/components/ui/Logo';
import { SoundToggle } from '@/components/ui/SoundToggle';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export function LibraryHeader() {
  return (
    <ScreenHeader>
      <div className="flex flex-1 items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Logo />
          <h1 className="text-[26px] whitespace-nowrap max-[359px]:text-[21px]">FastQcm</h1>
        </div>
        <div className="flex items-center gap-1">
          <SoundToggle />
          <ThemeToggle />
        </div>
      </div>
    </ScreenHeader>
  );
}
