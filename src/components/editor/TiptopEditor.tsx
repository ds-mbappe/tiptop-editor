import { Card, cn } from '@heroui/react'
import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import { Fragment, forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react'
import TextSelectionMenu from '../menus/TextSelectionMenu'
import type { SlashCommandGroup, TiptopEditorHandle, TiptopEditorProps } from '../../types'
import { getAvailableCommandGroups } from './availability'
import TableSelectionMenu from './TableSelectionMenu'
import TiptopDragHandle from './TiptopDragHandle'
import { TiptopEditorContext } from './TiptopEditorContext'
import { createDefaultExtensions } from './createDefaultExtensions'
import { renderTiptopSlot } from './renderTiptopSlot'
import { useDuplicateExtensionWarnings } from './useDuplicateExtensionWarnings'
import { getDocumentMap, applyTargetedUpdate, applyTargetedUpdates } from '../../helpers'
import type { TargetedUpdate } from '../../types'
import CommentSelectionMenu from '../comment/CommentSelectionMenu'
import LinkPreviewMenu from '../menus/LinkPreviewMenu'
import { CommentsEditorBridgeContext } from '../comment/context'
import CommentMark from '../../extensions/comment/CommentMark'
import NodeCommentExtension from '../../extensions/comment/NodeCommentExtension'
import { mergeLabels, TiptopLabelsContext } from '../../labels'

import 'prosemirror-view/style/prosemirror.css'

const serializeEditorOptions = (value: unknown) => JSON.stringify(value, (_key, currentValue) => {
  if (typeof currentValue === 'function') {
    return '[function]'
  }

  return currentValue
})

const TiptopEditor = forwardRef<TiptopEditorHandle, TiptopEditorProps>(
  ({ editorOptions = {}, slots = {}, className, ...rest }, ref) => {
    const {
      imgUploadUrl,
      imgUploadResponseKey,
      imgUploadHeaders,
      builtInExtensions: builtInExtensionsConfig,
      slashCommands,
      disableDefaultContainer = false,
      showDragHandle = true,
      showCommentMenu = false,
      commentMenuLabel,
      labels: labelsOption,
      extraExtensions = [],
      editable,
      ...tiptapEditorOptions
    } = editorOptions

    // Merged by value (function labels by their source), so inline objects keep the same labels
    const labelsKey = JSON.stringify([commentMenuLabel, labelsOption], (_key, value) => typeof value === 'function' ? String(value) : value)
    const labels = useMemo(
      () => mergeLabels(commentMenuLabel ? { comments: { addComment: commentMenuLabel } } : undefined, labelsOption),
      // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by value, see above
      [labelsKey]
    )
    // Read by extensions when they need a text, so new labels never recreate the editor
    const labelsRef = useRef(labels)
    labelsRef.current = labels
    const getLabels = useCallback(() => labelsRef.current, [])

    // Read on every `/` query, so a new `slashCommands` function never recreates the editor
    const slashCommandsRef = useRef(slashCommands)
    slashCommandsRef.current = slashCommands
    const getSlashCommandGroups = useCallback((currentEditor: Editor): SlashCommandGroup[] => {
      const defaults = getAvailableCommandGroups(currentEditor, labelsRef.current)
      return slashCommandsRef.current ? slashCommandsRef.current(defaults, currentEditor) : defaults
    }, [])

    // Rebuild the built-in extensions (and therefore the editor) only when their
    // configuration changes by value: inline objects and functions are fine.
    const defaultExtensionsConfig = { imgUploadUrl, imgUploadResponseKey, imgUploadHeaders, builtInExtensions: builtInExtensionsConfig }
    const defaultExtensionsKey = serializeEditorOptions(defaultExtensionsConfig)
    const defaultExtensionsConfigRef = useRef(defaultExtensionsConfig)
    defaultExtensionsConfigRef.current = defaultExtensionsConfig
    const builtInExtensions = useMemo(
      () => createDefaultExtensions({ ...defaultExtensionsConfigRef.current, getSlashCommandGroups, getLabels }),
      // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by value, see above
      [defaultExtensionsKey, getSlashCommandGroups, getLabels]
    )

    const commentExtensions = useMemo(
      () => showCommentMenu ? [CommentMark, NodeCommentExtension] : [],
      [showCommentMenu]
    )

    const extensions = useMemo(() => [
      ...builtInExtensions,
      ...commentExtensions,
      ...extraExtensions,
    ], [builtInExtensions, commentExtensions, extraExtensions])

    useDuplicateExtensionWarnings(builtInExtensions, extraExtensions)

    const optionsKey = useMemo(() => serializeEditorOptions(tiptapEditorOptions), [tiptapEditorOptions])
    const extraExtensionsKey = useMemo(() => serializeEditorOptions(
      extraExtensions.map(extension => ({
        name: extension.name,
        options: 'options' in extension ? extension.options : undefined,
      }))
    ), [extraExtensions])

    const editorDependencies = useMemo(
      () => [optionsKey, extraExtensionsKey, defaultExtensionsKey],
      [optionsKey, extraExtensionsKey, defaultExtensionsKey],
    )

    const editor = useEditor({
      extensions,
      editable: editable ?? true,
      ...tiptapEditorOptions,
    }, editorDependencies)

    useEffect(() => {
      if (editor && editable !== undefined) {
        editor.setEditable(editable)
      }
    }, [editor, editable])

    // Share the editor with a surrounding CommentsProvider, so useCommentActions()
    // also works in components rendered outside this editor (e.g. a sidebar).
    const setCommentsEditor = useContext(CommentsEditorBridgeContext)?.setEditor
    useEffect(() => {
      if (!setCommentsEditor || !editor) return
      setCommentsEditor(editor)
      return () => setCommentsEditor(current => (current === editor ? null : current))
    }, [editor, setCommentsEditor])

    // The DragHandlePlugin moves the drag-handle div out of the React tree
    // (wrapper.appendChild(element) + editorParent.appendChild(wrapper)).
    // React's fiber still thinks the element is inside dragHandleHostRef, so on
    // unmount it calls host.removeChild(element) — which fails because the element
    // is now inside the plugin's wrapper.
    // useLayoutEffect cleanup runs before React recurses into children's deletion
    // effects, so moving it back here lets React's removeChild succeed.
    const dragHandleHostRef = useRef<HTMLDivElement>(null)
    const editorSnapshotRef = useRef(editor)
    editorSnapshotRef.current = editor

    useLayoutEffect(() => {
      return () => {
        // Read at cleanup time on purpose: the host div only mounts once `editor`
        // exists (possibly after this effect ran), so capturing it on mount would
        // yield null. Layout cleanup runs before the host's ref is detached.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        const host = dragHandleHostRef.current
        if (!host) return
        const viewParent = editorSnapshotRef.current?.view?.dom?.parentElement
        const dragEl = viewParent?.querySelector('.drag-handle') as HTMLElement | null
        if (dragEl && dragEl.parentNode !== host) {
          host.appendChild(dragEl)
        }
      }
    }, [])

    useImperativeHandle(ref, () => ({
      getEditor: () => editor,
      on: ((...args) => {
        editor?.on(...args)
        return editor as NonNullable<typeof editor>
      }) as TiptopEditorHandle['on'],
      off: ((...args) => {
        editor?.off(...args)
        return editor as NonNullable<typeof editor>
      }) as TiptopEditorHandle['off'],
      once: ((...args) => {
        editor?.once(...args)
        return editor as NonNullable<typeof editor>
      }) as TiptopEditorHandle['once'],
      getDocumentMap: () => editor ? getDocumentMap(editor) : null,
      applyTargetedUpdate: (update: TargetedUpdate) => editor ? applyTargetedUpdate(editor, update) : false,
      applyTargetedUpdates: (updates: TargetedUpdate[]) => editor ? applyTargetedUpdates(editor, updates) : false,
    }), [editor])

    const Wrapper = disableDefaultContainer ? Fragment : Card
    const wrapperProps = disableDefaultContainer
      ? {}
      : { className: 'w-full overflow-visible' }

    return (
      <TiptopEditorContext.Provider value={editor}>
        <TiptopLabelsContext.Provider value={labels}>
          <Wrapper {...wrapperProps}>
            {renderTiptopSlot(slots.editorTop, editor)}
            {editor &&
              <>
                <div ref={dragHandleHostRef} style={{ display: 'contents' }}>
                  {showDragHandle ? <TiptopDragHandle editor={editor} dragHandleSlot={renderTiptopSlot(slots.dragHandleDropdown, editor)} /> : null}
                </div>

                <TextSelectionMenu
                  editor={editor}
                  prepend={renderTiptopSlot(slots.selectionMenuPrepend, editor)}
                  append={renderTiptopSlot(slots.selectionMenuAppend, editor)}
                />
                <TableSelectionMenu
                  editor={editor}
                  prepend={renderTiptopSlot(slots.tableMenuPrepend, editor)}
                  append={renderTiptopSlot(slots.tableMenuAppend, editor)}
                />
                <LinkPreviewMenu editor={editor} />
                {showCommentMenu && <CommentSelectionMenu editor={editor} />}
              </>
            }
            <EditorContent
              {...rest}
              className={cn(className, disableDefaultContainer ? 'tiptop-editor-no-padding' : null)}
              editor={editor}
            />
            {renderTiptopSlot(slots.editorBottom, editor)}
          </Wrapper>
        </TiptopLabelsContext.Provider>
      </TiptopEditorContext.Provider>
    )
  }
)

TiptopEditor.displayName = 'TiptopEditor'

export default TiptopEditor
