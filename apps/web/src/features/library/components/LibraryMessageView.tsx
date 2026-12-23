import { Button } from '@/components/ui/Button';
import { CopiedText } from '@/components/ui/CopiedText';
import { useCopy } from '@/hooks/useCopy';
import type { LibraryMessage } from '../hooks/useLibrary';
import { describeCorrection, describePath, issueLabels } from '../labels';

const DISPLAYED_ISSUES = 20;

export interface LibraryMessageViewProps {
  readonly message: LibraryMessage | undefined;
  /** Faux quand l'utilisateur corrige lui-même les erreurs, dans l'éditeur. */
  readonly isFromAi?: boolean;
}

export function LibraryMessageView({ message, isFromAi = true }: LibraryMessageViewProps) {
  const issues = message?.issues ?? [];
  const text = describeCorrection(issues);

  return (
    <div
      role={message?.kind === 'error' ? 'alert' : 'status'}
      className={`rounded-2xl px-4 py-3 empty:-mb-5 empty:p-0 ${message?.kind === 'error' ? 'bg-ko-soft' : 'bg-ok-soft'}`}
    >
      {message !== undefined && <p className="font-bold">{message.text}</p>}
      {issues.length > 0 && (
        <ul className="mt-2 list-disc pl-6">
          {issues.slice(0, DISPLAYED_ISSUES).map(({ code, path }, index) => (
            <li key={index} className="wrap-anywhere">
              {path.length > 0 && `${describePath(path)} : `}
              {issueLabels[code]}
            </li>
          ))}
          {issues.length > DISPLAYED_ISSUES && (
            <li>et {issues.length - DISPLAYED_ISSUES} autres erreurs</li>
          )}
        </ul>
      )}
      {issues.length > 0 && isFromAi && <CorrectionRequest key={text} text={text} />}
    </div>
  );
}

/** Une série écrite par une IA se corrige en lui renvoyant la liste des erreurs. */
function CorrectionRequest({ text }: { readonly text: string }) {
  const { result, copy } = useCopy();
  return (
    <div className="mt-3 flex flex-col items-start gap-3">
      <p>Une IA a écrit ce QCM ? Renvoyez-lui ces erreurs, puis rapportez sa nouvelle réponse.</p>
      <Button onClick={() => void copy(text)}>Copier les erreurs pour l’IA</Button>
      {result !== undefined && <CopiedText {...result} />}
    </div>
  );
}
