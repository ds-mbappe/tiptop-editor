import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { BubbleMenu } from '@tiptap/react/menus';
import { Separator } from '@heroui/react';
import EditorButton from '../ui/EditorButton';
import LinkButtonMenu from './LinkButtonMenu';
import ColorButtonMenu from './ColorButtonMenu';
import MoreOptionsButtonMenu from './MoreOptionsButtonMenu';
import TableButtonMenu from './TableButtonMenu';
import { icons } from 'lucide-react';
import { hasTextNodeInSelection, isForbiddenNodeSelected, isTextSelected } from '../../helpers';
import { TextSelectionMenuProps } from '../../types';
import { getAvailableColorSections, hasExtension } from '../editor/availability';
import { useTiptopLabels } from '../../labels';

const TextSelectionMenu = ({ editor, prepend, append }: TextSelectionMenuProps) => {
  const labels = useTiptopLabels().selection;
  const [isInTable, setIsInTable] = useState(() => editor.isActive('table'));

  const formattingButtons = useMemo(
    () => [
      { icon: 'Bold',          buttonKey: 'bold',      tooltipText: labels.bold,      command: () => editor.chain().focus().toggleMark('bold').run() },
      { icon: 'Italic',        buttonKey: 'italic',    tooltipText: labels.italic,    command: () => editor.chain().focus().toggleMark('italic').run() },
      { icon: 'Underline',     buttonKey: 'underline', tooltipText: labels.underline, command: () => editor.chain().focus().toggleMark('underline').run() },
      { icon: 'Strikethrough', buttonKey: 'strike',    tooltipText: labels.strike,    command: () => editor.chain().focus().toggleMark('strike').run() },
      { icon: 'CodeXml',       buttonKey: 'code',      tooltipText: labels.code,      command: () => editor.chain().focus().toggleMark('code').run() },
    ].filter(btn => hasExtension(editor, btn.buttonKey)),
    [editor, labels]
  );
  const showLink = useMemo(() => hasExtension(editor, 'link'), [editor]);
  const showColors = useMemo(() => getAvailableColorSections(editor).length > 0, [editor]);
  const showMoreOptions = useMemo(
    () => ['superscript', 'subscript', 'textAlign'].some(name => hasExtension(editor, name)),
    [editor]
  );

  const shouldShow = useCallback(() => {
    return editor.isEditable && isTextSelected(editor) && hasTextNodeInSelection(editor) && !isForbiddenNodeSelected(editor);
  }, [editor]);

  useEffect(() => {
    const update = () => setIsInTable(editor.isActive('table'));
    editor.on('selectionUpdate', update);
    editor.on('transaction', update);
    return () => {
      editor.off('selectionUpdate', update);
      editor.off('transaction', update);
    };
  }, [editor]);

  return (
    <BubbleMenu ref={(el) => { if (el) el.style.zIndex = '9999' }} editor={editor} updateDelay={200} shouldShow={shouldShow} options={{
      offset: {
        alignmentAxis: 10
      },
    }}>
      <div className='bubble-menu'>
        {prepend && (
          <div className='flex items-center gap-1'>
            {prepend}
            <Separator orientation='vertical' className='h-6' />
          </div>
        )}

        {formattingButtons.map(btn => (
          <div key={btn.buttonKey} className='flex items-center gap-0.5'>
            <EditorButton
              isIconOnly
              withActive
              editor={editor}
              buttonKey={btn.buttonKey}
              tooltipText={btn.tooltipText}
              icon={btn.icon as keyof typeof icons}
              onPressed={btn.command}
            />
          </div>
        ))}

        {formattingButtons.length > 0 && <Separator orientation='vertical' className='h-6' />}

        {showLink && <LinkButtonMenu editor={editor} />}

        {showColors && <ColorButtonMenu editor={editor} />}

        {(showLink || showColors) && <Separator orientation='vertical' className='h-6' />}

        {isInTable && (
          <>
            <TableButtonMenu editor={editor} />
            <Separator orientation='vertical' className='h-6' />
          </>
        )}

        {append && (
          <div className='flex items-center gap-1'>
            {append}
            <Separator orientation='vertical' className='h-6' />
          </div>
        )}

        {showMoreOptions && <MoreOptionsButtonMenu editor={editor} />}
      </div>
    </BubbleMenu>
  );
};

export default React.memo(TextSelectionMenu);
