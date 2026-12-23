import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Logo } from '@/components/ui/Logo';

export interface LibraryHeaderProps {
  readonly isBusy: boolean;
  readonly onImport: () => void;
}

export function LibraryHeader({ isBusy, onImport }: LibraryHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <Logo />
        <h1 className="text-[26px] whitespace-nowrap max-[359px]:text-[21px]">FastQcm</h1>
      </div>
      <Button disabled={isBusy} onClick={onImport}>
        <Icon name="import" size={20} />
        Importer
      </Button>
    </header>
  );
}
