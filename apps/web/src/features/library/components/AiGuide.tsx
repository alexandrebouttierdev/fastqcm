import type { SeriesRequest } from '@fastqcm/application';
import { useState, type ReactNode, type SyntheticEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { CopiedText } from '@/components/ui/CopiedText';
import { Field } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { MascotSpeech } from '@/components/ui/MascotSpeech';
import { useCopy } from '@/hooks/useCopy';
import type { LibraryMessage } from '../hooks/useLibrary';
import { JsonFileInput, type JsonFileInputProps } from './JsonFileInput';
import { LibraryMessageView } from './LibraryMessageView';
import { RequestFields } from './RequestFields';

/** Au-delà, beaucoup d'IA coupent leur réponse et le fichier devient inutilisable. */
const LONG_SERIES = 20;

const initialRequest: SeriesRequest = {
  subject: '',
  title: '',
  difficulty: 'medium',
  questionCount: 10,
  timer: { mode: 'none' },
};

export interface AiGuideProps extends JsonFileInputProps {
  readonly message: LibraryMessage | undefined;
  readonly buildRequest: (request: SeriesRequest) => string;
  readonly onSubmitReply: (reply: string) => void;
}

/** Trois étapes, hors de l'application pour la deuxième : FastQcm n'appelle aucune IA. */
export function AiGuide({ message, buildRequest, onSubmitReply, ...fileInput }: AiGuideProps) {
  const [request, setRequest] = useState(initialRequest);
  const [reply, setReply] = useState('');
  const { result, copy, reset } = useCopy();

  const handleRequest = (event: SyntheticEvent) => {
    event.preventDefault();
    void copy(buildRequest(request));
  };
  const handleReply = (event: SyntheticEvent) => {
    event.preventDefault();
    onSubmitReply(reply);
  };

  return (
    <>
      <MascotSpeech mood="happy">
        <p>
          Je prépare la demande, votre IA écrit le QCM, et vous le rapportez ici. Trois étapes et
          c’est prêt !
        </p>
      </MascotSpeech>

      <form onSubmit={handleRequest} className="flex flex-col gap-5">
        <Step number={1} title="Décrivez votre QCM">
          <RequestFields
            request={request}
            onChange={(changes) => {
              setRequest({ ...request, ...changes });
              // Le texte copié ne correspond plus à la demande affichée.
              reset();
            }}
          />
          {request.questionCount > LONG_SERIES && (
            <p className="text-[15px]">
              Au-delà de {LONG_SERIES} questions, l’IA risque de couper sa réponse. Mieux vaut créer
              plusieurs séries.
            </p>
          )}
        </Step>

        <Step number={2} title="Envoyez la demande à votre IA">
          <Button type="submit" tone="cobalt" isWide>
            <Icon name="duplicate" />
            Copier la demande
          </Button>
          <div role="status">{result !== undefined && <CopiedText {...result} />}</div>
          <ul className="list-disc pl-6">
            <li>Ouvrez ChatGPT, Claude, Gemini, Mistral ou une autre IA.</li>
            <li>Collez la demande dans une nouvelle conversation et envoyez-la.</li>
            <li>Pour un QCM sur votre cours, joignez-le au même message.</li>
          </ul>
          <p className="text-[15px] text-muted">
            FastQcm n’envoie rien lui-même. Ne confiez pas à l’IA d’informations personnelles.
          </p>
        </Step>
      </form>

      <Step number={3} title="Rapportez sa réponse">
        <form onSubmit={handleReply} className="flex flex-col gap-4">
          <Field
            label="Réponse de l’IA"
            hint="Attendez qu’elle ait terminé, puis copiez tout le bloc de code et collez-le ici."
          >
            <textarea
              required
              rows={6}
              value={reply}
              spellCheck={false}
              autoComplete="off"
              onChange={(event) => {
                setReply(event.target.value);
              }}
              className="field font-mono text-[15px]"
            />
          </Field>
          <Button type="submit" tone="cobalt" isWide disabled={fileInput.isBusy}>
            Vérifier le QCM
          </Button>
        </form>
        {/* À côté du champ : le haut de la page n'est plus visible à cette étape. */}
        <LibraryMessageView message={message} />
        <label className="relative mx-auto flex min-h-11 w-fit cursor-pointer items-center rounded-xl text-center font-bold underline underline-offset-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-3">
          L’IA m’a donné un fichier .json
          <JsonFileInput {...fileInput} />
        </label>
      </Step>
    </>
  );
}

interface StepProps {
  readonly number: number;
  readonly title: string;
  readonly children: ReactNode;
}

function Step({ number, title, children }: StepProps) {
  const titleId = `step-${String(number)}`;
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-3xl border-2 border-b-[6px] border-line bg-surface p-5"
    >
      <h2 id={titleId} className="flex items-center gap-3 text-xl/tight">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sun text-night">
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}
