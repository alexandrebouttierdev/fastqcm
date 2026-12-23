import { ChoiceCard } from '@/components/ui/ChoiceCard';
import { MascotSpeech } from '@/components/ui/MascotSpeech';
import { JsonFileInput, type JsonFileInputProps } from './JsonFileInput';

export interface ImportChoiceProps extends JsonFileInputProps {
  readonly onUseAi: () => void;
}

export function ImportChoice({ onUseAi, ...fileInput }: ImportChoiceProps) {
  return (
    <>
      <MascotSpeech mood="happy">
        <p>Vous avez déjà un QCM, ou on en crée un ensemble ?</p>
      </MascotSpeech>
      <div className="flex flex-col gap-5">
        <ChoiceCard
          tone="sky"
          icon="import"
          title="J’ai un fichier"
          description="Choisissez un fichier .json enregistré sur cet appareil."
        >
          <JsonFileInput {...fileInput} />
        </ChoiceCard>
        <ChoiceCard
          tone="sun"
          icon="spark"
          title="Créer avec une IA"
          description="Donnez un sujet : l’IA de votre choix écrit le QCM. On vous guide."
          onClick={onUseAi}
        />
      </div>
    </>
  );
}
