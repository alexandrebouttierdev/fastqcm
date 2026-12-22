import type { LibraryMessage } from '../hooks/useLibrary';
import { describePath, issueLabels } from '../labels';

const DISPLAYED_ISSUES = 20;

export function LibraryMessageView({ message }: { readonly message: LibraryMessage | undefined }) {
  const issues = message?.issues ?? [];

  return (
    <div role={message?.kind === 'error' ? 'alert' : 'status'} className="mt-4">
      {message !== undefined && <p className="font-semibold">{message.text}</p>}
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
    </div>
  );
}
