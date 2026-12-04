import DragHandle from '@tiptap/extension-drag-handle-react'
import { Editor } from '@tiptap/react'
import { Node } from '@tiptap/pm/model'
import { useCallback, useMemo, useState } from 'react'
import { NodeSelection } from '@tiptap/pm/state'
import Icon from '../ui/Icon'
import { Dropdown, Kbd, Label, Separator } from '@heroui/react'
import CommandIcon from '../ui/CommandIcon'
import { getAvailableCommandGroups, getAvailableColorSections } from './availability'
import DragHandleColorList from './DragHandleColorList'
import TransformIntoIcon from './TransformIntoIcon'
import { canShowColorTransform, canShowNodeTransform, copyNodeTextContent, deleteNode, duplicateNode, hasAtLeastOneMark, isUploadingImage, nodeHasTextContent, removeAllFormatting, transformNodeToAlternative } from '../../helpers'

const excludedCommands = ['imageUploader'];

// Kept outside the component on purpose: DragHandle re-registers its plugin whenever this object changes,
// and re-registering rebuilds every plugin view, which closes open suggestion menus (`/`, `:`).
const dragHandlePositionConfig = { placement: 'left' as const }

const TiptopDragHandle = ({ editor, dragHandleSlot }: { editor: Editor, dragHandleSlot?: React.ReactNode }) => {
  const [currentNodePos, setCurrentNodePos] = useState<number>(-1)
  const [dropdownOpened, setDropdownOpened] = useState<boolean>(false)

  // Built-in block types this editor supports ("Transform into" runs built-in commands only)
  const formattedTransformOptions = useMemo(
    () => getAvailableCommandGroups(editor).flatMap(group => group.commands).filter(command => !excludedCommands.includes(command.key)),
    [editor]
  )
  const hasColorSections = useMemo(() => getAvailableColorSections(editor).length > 0, [editor])

  const dragHandleDisabledKeys = useMemo(() => {
    const isUploading = isUploadingImage(editor.state)

    if (isUploading) {
      return new Set(['duplicate_node'])
    }
    return new Set<string>()
  }, [editor.state])

  const handleNodeChange = useCallback(
    ({ pos }: { editor: Editor; node: Node | null; pos: number }) => {
      setCurrentNodePos(pos);
    },
    []
  );

  const selectCurrentNode = useCallback(() => {
    setDropdownOpened(!dropdownOpened)
  
    const { state, view } = editor;
  
    const selection = window.getSelection();
  
    if (selection && !selection.isCollapsed) {
      selection.removeAllRanges();
    }

    if (currentNodePos === -1) return;
  
    const transaction = state.tr.setSelection(
      NodeSelection.create(state.doc, currentNodePos)
    );
  
    view.dispatch(transaction);
  }, [dropdownOpened, editor, currentNodePos])

  const addSlashParagraphAfterCurrentBlock = useCallback(
    (editor: Editor, currentNodePos: number) => {
      if (currentNodePos === null) { /* empty */ };

      const resolvedPos = editor.state.doc.resolve(currentNodePos);
      const blockNode = resolvedPos.nodeAfter || resolvedPos.parent;

      // Calculate the end of the current block
      const blockEnd = currentNodePos + blockNode.nodeSize;

      editor
        .chain()
        .focus(blockEnd, { scrollIntoView: true })
        .insertContentAt(blockEnd, {
          type: 'paragraph',
          content: [{ type: 'text', text: '/' }]
        })
        .setTextSelection(blockEnd + 2)
        .run();
    },
    []
  );

  return (
    <DragHandle
      editor={editor}
      computePositionConfig={dragHandlePositionConfig}
      onNodeChange={handleNodeChange}
    >
      <div className='tt:flex tt:items-center tt:pr-3'>
        <div
          className='tt:w-6 tt:h-8 tt:rounded-2xl tt:flex tt:justify-center tt:items-center tt:px-0 tt:py-2 tt:bg-transparent tt:hover:bg-default/10 tt:cursor-grab tt:text-muted tt:hover:text-foreground tt:transition-all'
          onClick={() => addSlashParagraphAfterCurrentBlock(editor, currentNodePos)}
        >
          <Icon name='Plus' />
        </div>

        <Dropdown
          isOpen={dropdownOpened}
          onOpenChange={(isOpen) => {
            setDropdownOpened(isOpen);
            selectCurrentNode();
          }}
        >
          <Dropdown.Trigger>
            <div
              className='tt:w-6 tt:h-8 tt:rounded-2xl tt:flex tt:justify-center tt:items-center tt:px-0 tt:py-2 tt:bg-transparent tt:hover:bg-default/10 tt:cursor-grab tt:text-muted tt:hover:text-foreground tt:transition-all'
            >
              <Icon name='GripVertical' />
            </div>
          </Dropdown.Trigger>

          <Dropdown.Popover>
            <Dropdown.Menu
              shouldCloseOnSelect={true}
              disabledKeys={dragHandleDisabledKeys}
              className='tt:w-[225px]'
              onAction={(key) => {
                if (key === 'duplicate_node') duplicateNode(editor)
                else if (key === 'delete') deleteNode(editor)
                else if (key === 'copy_to_clipboard') copyNodeTextContent(editor)
                else if (key === 'reset_formatting') removeAllFormatting(editor)
              }}
            >
              <Dropdown.Section>
                {hasColorSections && canShowColorTransform(editor)
                  ? <Dropdown.SubmenuTrigger>
                      <Dropdown.Item
                        id="color"
                        textValue='color'
                        className='tt:text-muted tt:hover:text-foreground tt:outline-none'
                      >
                        <Icon name='PaintBucket' />
                        <Label>{'Color'}</Label>
                        <Dropdown.SubmenuIndicator />
                      </Dropdown.Item>
                      <Dropdown.Popover>
                        <DragHandleColorList
                          editor={editor}
                          onCloseMenu={() => {}}
                        />
                      </Dropdown.Popover>
                    </Dropdown.SubmenuTrigger>
                  : null
                }

                {formattedTransformOptions.length > 0 && canShowNodeTransform(editor)
                  ? <Dropdown.SubmenuTrigger>
                      <Dropdown.Item
                        id="turn_into"
                        textValue='turn_into'
                        className='tt:text-muted tt:hover:text-foreground tt:outline-none'
                      >
                        <TransformIntoIcon />
                        <Label>{'Transform into'}</Label>
                        <Dropdown.SubmenuIndicator />
                      </Dropdown.Item>
                      <Dropdown.Popover>
                        <Dropdown.Menu
                          aria-label='Transform into'
                          onAction={(key) => {
                            const node = formattedTransformOptions.find(n => n.key === key)
                            if (!node) return
                            if (currentNodePos >= 0) {
                              try {
                                const { state, view } = editor
                                view.dispatch(state.tr.setSelection(NodeSelection.create(state.doc, currentNodePos)))
                              } catch { return }
                            }
                            transformNodeToAlternative(editor, node)
                            setTimeout(() => setDropdownOpened(false), 100)
                          }}
                        >
                          {formattedTransformOptions.map((node) =>
                            <Dropdown.Item
                              key={node.key}
                              id={node.key}
                              textValue={node.title}
                              className='tt:text-muted tt:hover:text-foreground tt:outline-none'
                            >
                              <CommandIcon icon={node.icon} />
                              <Label>{node.title}</Label>
                            </Dropdown.Item>
                          )}
                        </Dropdown.Menu>
                      </Dropdown.Popover>
                    </Dropdown.SubmenuTrigger>
                  : null
                }

                {hasAtLeastOneMark(editor)
                  ? <Dropdown.Item
                      id="reset_formatting"
                      textValue='reset_formatting'
                      className='tt:text-muted tt:hover:text-foreground tt:outline-none tt:p-0 tt:h-8 tt:flex tt:justify-center'
                    >
                      <div className='tt:w-full tt:h-8 tt:px-2 tt:py-1.5 tt:flex tt:items-center tt:justify-between'>
                        <div className='tt:flex tt:items-center tt:gap-2'>
                          <Icon name='RotateCcw' />
                          <Label>{'Reset formatting'}</Label>
                        </div>
                      </div>
                    </Dropdown.Item>
                  : null
                }
              </Dropdown.Section>

              <>
                {dragHandleSlot && dragHandleSlot}
              </>

              <Separator />

              <Dropdown.Section>
                <Dropdown.Item
                  id="duplicate_node"
                  textValue='duplicate_node'
                  className='tt:text-muted tt:hover:text-foreground tt:outline-none tt:p-0 tt:h-8 tt:flex tt:justify-center'
                >
                  <div className='tt:w-full tt:h-8 tt:px-2 tt:py-1.5 tt:flex tt:items-center tt:justify-between'>
                    <div className='tt:flex tt:items-center tt:gap-2'>
                      <Icon name='Copy' />
                      <Label>{'Duplicate block'}</Label>
                    </div>
                    <Kbd slot="keyboard">
                      <Kbd.Abbr keyValue="command" />
                      <Kbd.Content>D</Kbd.Content>
                    </Kbd>
                  </div>
                </Dropdown.Item>

                {nodeHasTextContent(editor)
                  ? <Dropdown.Item
                      id="copy_to_clipboard"
                      textValue='copy_to_clipboard'
                      className='tt:text-muted tt:hover:text-foreground tt:outline-none tt:p-0 tt:h-8 tt:flex tt:justify-center'
                    >
                      <div className='tt:w-full tt:h-8 tt:px-2 tt:py-1.5 tt:flex tt:items-center tt:justify-between'>
                        <div className='tt:flex tt:items-center tt:gap-2'>
                          <Icon name='Clipboard' />
                          <Label>{'Copy to clipboard'}</Label>
                        </div>
                        <Kbd slot="keyboard">
                          <Kbd.Abbr keyValue="command" />
                          <Kbd.Content>C</Kbd.Content>
                        </Kbd>
                      </div>
                    </Dropdown.Item>
                  : null
                }
              </Dropdown.Section>

              <Dropdown.Item
                id="delete"
                textValue='delete'
                className='tt:text-muted tt:hover:text-foreground tt:outline-none tt:p-0 tt:h-8 tt:flex tt:justify-center'
              >
                <div className='tt:w-full tt:h-8 tt:px-2 tt:py-1.5 tt:flex tt:items-center tt:justify-between'>
                  <div className='tt:flex tt:items-center tt:gap-2'>
                    <Icon name='Trash' />
                    <Label>{'Delete'}</Label>
                  </div>
                  <Kbd slot="keyboard">
                    <Kbd.Content>Del</Kbd.Content>
                  </Kbd>
                </div>
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>
      </div>
    </DragHandle>
  )
}

export default TiptopDragHandle
