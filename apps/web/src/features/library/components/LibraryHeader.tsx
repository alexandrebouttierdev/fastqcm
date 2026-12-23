import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export interface LibraryHeaderProps {
  readonly isBusy: boolean;
  readonly onImport: () => void;
}

export function LibraryHeader({ isBusy, onImport }: LibraryHeaderProps) {
  return (
    <ScreenHeader>
      <div className="flex flex-1 items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Logo />
          <h1 className="text-[26px] whitespace-nowrap max-[359px]:text-[21px]">FastQcm</h1>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Button isCompact disabled={isBusy} onClick={onImport}>
            <span className="max-[359px]:hidden">
              <Icon name="import" size={20} />
            </span>
            Importer
          </Button>
        </div>
      </div>
    </ScreenHeader>
  );
}
