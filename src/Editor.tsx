import { useEffect, useRef, useState } from 'react';
import { rich, toMarkdown } from './richtext';
import { Icon } from './ui';

// shortcut: execCommand is deprecated but works in every browser, move to an editor library if one drops it
const COMMANDS = [['bold', 'Bold', <b>B</b>], ['italic', 'Italic', <i>I</i>], ['insertUnorderedList', 'List', <Icon d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />]] as const;

type Props = { initial: string; onChange: (md: string) => void; full: boolean; onFull: () => void };

export function Editor({ initial, onChange, full, onFull }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [content] = useState(() => (initial ? rich(initial) : null)); // drawn once; after that the browser owns the text
  const [on, setOn] = useState('');

  useEffect(() => {
    const read = () => setOn(document.activeElement === box.current ? COMMANDS.filter(([c]) => document.queryCommandState(c)).map(([c]) => c).join() : '');
    document.addEventListener('selectionchange', read);
    return () => document.removeEventListener('selectionchange', read);
  }, []);

  function run(command: string, value?: string) {
    box.current!.focus();
    document.execCommand(command, false, value);
  }

  return (
    <div className="ed">
      <div className="fmt" role="toolbar" aria-label="Text style" onMouseDown={(e) => e.preventDefault() /* keeps the selection */}>
        {COMMANDS.map(([command, name, face]) => (
          <button key={command} type="button" aria-label={name} aria-pressed={on.split(',').includes(command)} onClick={() => run(command)}>{face}</button>
        ))}
        <button type="button" className="full" onClick={() => { onFull(); box.current!.focus(); }}>{full ? 'Exit' : 'Full screen'}</button>
      </div>
      <div id="text" ref={box} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-labelledby="textL"
        onInput={(e) => onChange(toMarkdown(e.currentTarget))}
        onPaste={(e) => { e.preventDefault(); run('insertText', e.clipboardData.getData('text/plain')); }}>
        {content}
      </div>
    </div>
  );
}
