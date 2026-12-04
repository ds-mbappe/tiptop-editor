import { NodeViewProps } from '@tiptap/core'
import { NodeViewWrapper } from '@tiptap/react'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../../components/ui/Icon'
import { Button, cn } from '@heroui/react'
import { showToast } from '../../helpers'

const ImageUploaderView = (props: NodeViewProps) => {
  const dragCounter = useRef<number>(0);
  const selectedFile = useRef<File>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false)

  const { editor, node } = props
  const { uploading, src, failed, progress, selectMedia, id, errorMessage, name, size } = node.attrs

  const handleClick = () => {
    inputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Prevent file selection if already uploading
    if (uploading) return;

    const file = e.target.files?.[0]

    if (file && id) {
      selectedFile.current = file
      const pos = typeof props.getPos === 'function' ? props.getPos() : undefined
      // Use the existing node's ID and update it in place
      editor?.storage.imageUploaderExtension.uploadImageFromFile(editor, file, id, true, pos)
    }

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()

    // Prevent the event from bubbling up to trigger global FileHandler
    e.nativeEvent.stopImmediatePropagation()

    dragCounter.current = 0
    setIsDragging(false)

    // Prevent drop if already uploading
    if (uploading) {
      return;
    }

    const file = e.dataTransfer?.files?.[0]

    if (file && id) {
      selectedFile.current = file
      const pos = typeof props.getPos === 'function' ? props.getPos() : undefined
      // Use the existing node's ID and update it in place
      editor?.storage.imageUploaderExtension.uploadImageFromFile(editor, file, id, true, pos)
    }

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }, [editor, id, props, uploading])

  const handleDragEnter = () => {
    dragCounter.current++
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    dragCounter.current--
    if (dragCounter.current === 0) {
      setIsDragging(false)
    }
  }

  const cancelUpload = () => {
    const pos = typeof props.getPos === 'function' ? props.getPos() : undefined
    editor?.storage.imageUploaderExtension.cancelUpload(editor, id, pos)
    showToast('Info', 'accent', 'Upload cancelled')
  }

  // Always prevent default drop behavior, even when uploading
  // Do nothing else - just prevent browser from opening the file
  // const handleDropWhileUploading = useCallback((e: React.DragEvent) => {
  //   e.preventDefault()
  //   e.stopPropagation()
  //   e.nativeEvent.stopImmediatePropagation()
  // }, [])

  useEffect(() => {
    if (failed || errorMessage) {
      showToast('Error', 'danger', errorMessage)
      
      props.updateAttributes({
        failed: false,
        selectMedia: true,
        errorMessage: null,
      })
    }
  }, [failed, errorMessage, props])

  return (
    <NodeViewWrapper
      data-drag-handle
      data-uploading={uploading}
      data-type="image-uploader"
      className='tt:w-full tt:h-full tt:rounded-lg'
      onDrop={(!uploading && !src) ? handleDrop : undefined}
      onDragOver={(!uploading && !src) ? handleDragOver : undefined}
      onDragEnter={(!uploading && !src) ? handleDragEnter : undefined}
      onDragLeave={(!uploading && !src) ? handleDragLeave : undefined}
    >
      <div
        className={cn(
          isDragging ? 'tt:bg-accent-soft' : ' tt:bg-background',
          selectMedia ? 'tt:border tt:border-dashed tt:px-6 tt:py-8' : '',
          'tt:w-full tt:h-full tt:flex tt:flex-col tt:rounded-lg tt:text-center tt:cursor-pointer tt:relative tt:overflow-hidden tt:transition-all'
        )}
        draggable={false}
        contentEditable={false}
      >
        <input
          type="file"
          ref={inputRef}
          style={{ display: 'none' }}
          accept="image/png, image/jpeg, image/jpg"
          onChange={handleFileChange}
        />

        {selectMedia && !uploading && (
          <div onClick={handleClick} className='tt:flex tt:flex-col tt:gap-2 tt:items-center tt:justify-center'>
            <div>
              <Icon
                name='File'
                className='tt:w-14 tt:h-14'
              />
            </div>

            <div className='tt:flex tt:flex-col tt:items-center tt:justify-center tt:gap-1'>
              <span className='tt:text-foreground-700 tt:font-normal tt:text-sm'>
                <span className='tt:underline'>
                  {'Click to upload '}
                </span>
                {'or drag and drop'}
              </span>

              <span className='tt:text-foreground-400 tt:font-medium tt:text-xs'>
                {'Maximum file size 5MB.'}
              </span>
            </div>
          </div>
        )}

        {uploading && (
          <div className="tt:w-full tt:flex tt:justify-between tt:items-center tt:gap-5 tt:border tt:p-4 tt:overflow-hidden tt:rounded-lg tt:relative">
            <div
              className='tt:h-full tt:bg-accent-soft tt:dark:bg-accent/20 tt:absolute tt:top-0 tt:left-0 tt:z-0 tt:transition-all'
              style={{
                width: `${progress}%`
              }}
            >

            </div>

            <div className='tt:w-full tt:flex tt:items-center tt:gap-3 tt:z-1'>
              <div className='tt:w-[46px] tt:h-10 tt:flex tt:items-center tt:justify-center tt:bg-accent tt:dark:bg-foreground tt:rounded-lg'>
                <Icon name='CloudUpload' className='tt:text-background tt:w-6 tt:h-6' />
              </div>

              <div className='tt:w-full tt:flex tt:flex-col tt:items-start tt:gap-1'>
                <span className='tt:text-sm tt:text-foreground'>
                  {name ? name?.toLowerCase() : selectedFile.current?.name.toLowerCase()}
                </span>

                <span className='tt:text-sm tt:text-foreground-500'>
                  {size ? (size / (1024 * 1024)).toFixed(2) : selectedFile.current?.size ? (selectedFile.current.size / (1024 * 1024)).toFixed(2) : '0.00'} MB
                </span>
              </div>
            </div>

            <div className='tt:flex tt:items-center tt:gap-3 tt:z-1'>
              <span className='tt:text-sm tt:text-accent'>
                {progress}%
              </span>

              <Button
                size='sm'
                variant='ghost'
                isIconOnly
                onPress={cancelUpload}
              >
                <Icon name='X' />
              </Button>
            </div>
          </div>
        )}

        {!uploading && src && (
          <div className="uploaded-image tt:w-full tt:pointer-events-none">
            <img
              src={src}
              alt="Uploaded"
              draggable={false}
              style={{ maxWidth: '100%' }}
              className='tt:h-[350px] tt:rounded-lg tt:pointer-events-none tt:select-none'
            />
          </div>
        )}
      </div>
    </NodeViewWrapper>
  )
}

export default ImageUploaderView
