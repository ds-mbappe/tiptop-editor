import React, { useCallback, useEffect, useState } from 'react';
import { Popover, Button, Separator, Tooltip } from '@heroui/react';
import { Editor } from '@tiptap/react';
import Icon from '../ui/Icon';
import EditorButton from '../ui/EditorButton';
import { addOrUpdateLink, unsetLink } from '../../helpers';

interface LinkButtonMenuProps {
  editor: Editor;
}

const LinkButtonMenu = ({ editor }: LinkButtonMenuProps) => {
  const [menuOpened, setMenuOpened] = useState(false);
  const [linkValue, setLinkValue] = useState('');
  const [isActive, setIsActive] = useState(false);

  const getCurrentLink = useCallback(() => {
    return editor.getAttributes('link')?.href || '';
  }, [editor]);

  useEffect(() => {
    const updateState = () => {
      const href = getCurrentLink();
      setLinkValue(href);
      setIsActive(editor.isActive('link', { href }));
    };

    editor.on('selectionUpdate', updateState);
    editor.on('transaction', updateState);

    return () => {
      editor.off('selectionUpdate', updateState);
      editor.off('transaction', updateState);
    };
  }, [editor, getCurrentLink]);

  const addLink = useCallback(() => {
    if (!linkValue) return;
    addOrUpdateLink(editor, linkValue);
    setIsActive(true);
    setMenuOpened(false);
  }, [editor, linkValue]);

  const openInNewTab = useCallback(() => {
    if (linkValue) {
      window.open(linkValue, '_blank', 'noopener,noreferrer,nofollow');
    }
  }, [linkValue]);

  const removeLink = useCallback(() => {
    unsetLink(editor);
    setLinkValue('');
    setIsActive(false);
    setMenuOpened(false);
  }, [editor]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && linkValue) {
        e.preventDefault();
        addLink();
      }
    },
    [addLink, linkValue]
  );

  return (
    <Tooltip delay={250} closeDelay={0}>
      <Popover isOpen={menuOpened} onOpenChange={setMenuOpened}>
        <Button
          size="sm"
          data-active={isActive}
          variant="ghost"
          isIconOnly
          isDisabled={false}
          aria-label="Link menu"
          className="tt:text-muted tt:hover:text-foreground tt:data-[active=true]:bg-default/45 tt:data-[active=true]:text-accent tt:data-[active=true]:hover:bg-default/45 tt:data-[active=true]:hover:text-foreground"
        >
          <Icon name="Link" />
        </Button>

        <Popover.Content placement="bottom">
          <Popover.Dialog className="tt:p-1.5">
            <div className="tt:flex tt:items-center tt:gap-1">
              <div className="tt:relative tt:flex tt:flex-wrap tt:items-stretch">
                <input
                  className="tt:block tt:w-full tt:h-8 tt:text-sm tt:font-normal tt:leading-1.5 tt:px-2 tt:py-1.5 tt:bg-none tt:appearance-none tt:outline-none"
                  placeholder="Enter a link..."
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  autoFocus
                  type="url"
                  value={linkValue}
                  onChange={e => setLinkValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
              </div>

              <EditorButton
                isIconOnly
                isDisabled={!linkValue}
                editor={editor}
                buttonKey="validate"
                tooltipText="Set link"
                icon="CornerDownLeft"
                withActive={false}
                onPressed={addLink}
              />

              <Separator orientation="vertical" className="tt:h-6" />

              <div className="tt:flex tt:items-center tt:gap-1.5">
                <EditorButton
                  isIconOnly
                  isDisabled={!linkValue}
                  editor={editor}
                  buttonKey="open_in_new_tab"
                  tooltipText="Open link"
                  icon="ExternalLink"
                  withActive={false}
                  onPressed={openInNewTab}
                />

                <EditorButton
                  isIconOnly
                  isDisabled={!linkValue}
                  variant="danger-soft"
                  buttonKey="remove_link"
                  iconClass="tt:text-danger"
                  editor={editor}
                  tooltipText="Remove link"
                  icon="Trash"
                  withActive={false}
                  onPressed={removeLink}
                />
              </div>
            </div>
          </Popover.Dialog>
        </Popover.Content>
      </Popover>

      <Tooltip.Content>
        <p>{'Link'}</p>
      </Tooltip.Content>
    </Tooltip>

  );
};

export default React.memo(LinkButtonMenu);
