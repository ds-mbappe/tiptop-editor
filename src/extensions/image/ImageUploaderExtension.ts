import { Editor, Extension } from '@tiptap/core'
import FileHandler from '@tiptap/extension-file-handler'
import { formatMegabytes, generateUniqueId, getValueAtPath, showToast, updateNodeByPos, uploadWithProgress } from '../../helpers'
import { ImageUploaderExtensionOptions, ImageUploaderExtensionStorage } from '../../types'

declare module '@tiptap/core' {
  interface Storage {
    imageUploaderExtension: {
      uploadImageFromFile: (editor: Editor, file: File, id: string, updateExisting?: boolean, pos?: number) => void
      cancelUpload: (editor: Editor, id: string, pos?: number) => void
    }
  }
}

/** Image types FileHandler passes on to the uploader, which checks them against `allowedMimeTypes`. */
const IMAGE_MIME_TYPES = [
  'image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp', 'image/avif', 'image/svg+xml',
  'image/bmp', 'image/tiff', 'image/heic', 'image/heif', 'image/x-icon', 'image/vnd.microsoft.icon',
]

export const ImageUploaderExtension = Extension.create<ImageUploaderExtensionOptions, ImageUploaderExtensionStorage>({
  name: 'imageUploaderExtension',

  addOptions() {
    return {
      imgUploadUrl: undefined,
      imgUploadResponseKey: undefined,
      imgUploadHeaders: undefined,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/jpg'],
      maxFileSize: 5 * 1024 * 1024, // 5MB in bytes
    }
  },

  addExtensions() {
    return [
      FileHandler.configure({
        // FileHandler silently drops files outside this list, so it takes every common image type:
        // uploadImageFromFile then refuses the ones not in `allowedMimeTypes` with a message.
        // Other files (a PDF, say) still fall through to the browser.
        allowedMimeTypes: [...new Set([...IMAGE_MIME_TYPES, ...(this.options.allowedMimeTypes ?? [])])],
        // A dropped image lands where it was dropped, a pasted one at the cursor; each gets its own
        // uploader block, which shows the progress and then the image.
        onDrop: (editor, files, pos) => {
          if (!files?.length) return false
          editor.chain().focus().setTextSelection(pos).run()
          for (const file of files) this.storage.uploadImageFromFile(editor, file, generateUniqueId(), false)
          return true
        },
        onPaste: (editor, files) => {
          if (!files?.length) return false
          for (const file of files) this.storage.uploadImageFromFile(editor, file, generateUniqueId(), false)
          return true
        },
      }),
    ]
  },

  addStorage() {
    const uploadCancelTokens = new Map<string, { cancelled: boolean; cleanup?: () => void }>()

    return {
      uploadImageFromFile: (editor: Editor, file: File, id: string, updateExisting?: boolean, pos?: number) => {
        const { imgUploadUrl, imgUploadResponseKey, imgUploadHeaders, allowedMimeTypes, maxFileSize } = this.options

        if (!file) return

        let errorMessage = null

        if (!allowedMimeTypes?.includes(file.type)) {
          errorMessage = `Unsupported file type: ${file.type}`
        } else if (file.size > maxFileSize) {
          errorMessage = `File too large: ${formatMegabytes(file.size, 2)}. Maximum size is ${formatMegabytes(maxFileSize)}.`
        }
        
        if (errorMessage) {
          if (!updateExisting) {
            showToast('Error', 'danger', errorMessage)
            return
          }

          setNodeState(
            editor,
            id,
            updateExisting,
            {
              failed: true,
              uploading: false,
              selectMedia: true,
              errorMessage,
            },
            pos
          )
          return
        }

        const hasToken = () => uploadCancelTokens.has(id)

        setNodeState(
          editor,
          id,
          updateExisting,
          {
            src: null,
            progress: 0,
            failed: false,
            uploading: true,
            selectMedia: false,
            errorMessage: null,
            // Dropped file metadata
            name: file.name,
            size: file.size
          },
          pos
        )

        const updateNode = (attrs: Record<string, string | boolean | number>) => {
          if (!hasToken()) return
          updateNodeByPos(editor, { id, pos }, attrs)
        }

        const handleSuccess = (url: string) => {
          if (!hasToken()) return
          updateNode({ uploading: false, failed: false, src: url, progress: 100 })
          uploadCancelTokens.delete(id)
        }

        const handleError = (message = 'Upload failed') => {
          if (!hasToken()) return
          updateNode({ uploading: false, failed: true, errorMessage: message, progress: 0 })
          uploadCancelTokens.delete(id)
        }

        const handleCancel = () => {
          updateNodeByPos(
            editor,
            { id, pos },
            { uploading: false, failed: true, errorMessage: 'Upload cancelled', progress: 0 }
          )
          uploadCancelTokens.delete(id)
        }

        const handleProgress = (percent: number, file?: File): boolean => {
          const token = uploadCancelTokens.get(id)
          if (!token || token.cancelled) return false
          updateNode({ progress: percent })
          return true
        }

        ;(async () => {
          try {
            if (!imgUploadUrl) {
              const localUrl = URL.createObjectURL(file)
              const startTime = Date.now()
              const increment = 1 // Change this to control increment size
              const updateIntervalMs = 200 // How often to update (200ms = 5 updates per second)
              const totalDuration = (100 / increment) * updateIntervalMs // Calculate total time

              let timeoutId: ReturnType<typeof setTimeout>
              
              const updateProgress = () => {
                const token = uploadCancelTokens.get(id)
                if (token?.cancelled) {
                  handleCancel()
                  URL.revokeObjectURL(localUrl)
                  return
                }

                const elapsed = Date.now() - startTime
                const expectedProgress = Math.min((elapsed / totalDuration) * 100, 100)
                const roundedProgress = Math.floor(expectedProgress / increment) * increment

                const shouldContinue = handleProgress(Math.min(roundedProgress, 100), file)
                if (!shouldContinue) return
                                
                if (expectedProgress >= 100) {
                  handleSuccess(localUrl)
                } else {
                  timeoutId = setTimeout(updateProgress, updateIntervalMs)
                }
              }
              
              // Store cleanup function
              uploadCancelTokens.set(id, { 
                cancelled: false, 
                cleanup: () => {
                  clearTimeout(timeoutId)
                  URL.revokeObjectURL(localUrl)
                }
              })
              
              timeoutId = setTimeout(updateProgress, updateIntervalMs)

              return
            }

            // Real upload with AbortController
            const abortController = new AbortController()
            
            // Store cleanup function for real uploads
            uploadCancelTokens.set(id, { 
              cancelled: false, 
              cleanup: () => {
                abortController.abort()
              }
            })

            const response = await uploadWithProgress({
              file,
              url: imgUploadUrl,
              onProgress: handleProgress,
              signal: abortController.signal,
              headers: imgUploadHeaders,
            })

            // Check if cancelled after upload completes
            const token = uploadCancelTokens.get(id)
            if (token?.cancelled) {
              handleCancel()
              return
            }

            if (!imgUploadResponseKey) {
              throw new Error('You need to specify a key or resolver for the upload response using *imgUploadResponseKey* in editorOptions.')
            }

            const uploadedUrl = typeof imgUploadResponseKey === 'function'
              ? imgUploadResponseKey(response)
              : getValueAtPath(response, imgUploadResponseKey)

            if (!uploadedUrl) throw new Error('No URL returned from server')
            if (typeof uploadedUrl !== 'string') throw new Error('The upload response resolver must return a string URL')

            handleSuccess(uploadedUrl)
          } catch (error: unknown) {
            // Check if error was due to cancellation
            if (error instanceof Error) {
              if (error.name === 'AbortError') {
                handleCancel()
              } else {
                handleError(error.message)
              }
            }
          }
        })()
      },

      cancelUpload: (editor: Editor, id: string, pos?: number) => {
        const token = uploadCancelTokens.get(id)

        // mark cancelled first so progress handler returns false
        if (token) {
          token.cancelled = true
          token.cleanup?.()
          uploadCancelTokens.delete(id)
        }

        // reset node UI
        updateNodeByPos(
          editor,
          { id, pos },
          {
            src: null,
            progress: 0,
            failed: false,
            uploading: false,
            selectMedia: true,
            errorMessage: null,
          }
        )
      }
    }
  },
})

const setNodeState = (editor: Editor, id: string, updateExisting: boolean | undefined, attrs: Record<string, string | boolean | number | null>, pos?: number) => {
  if (updateExisting) {
    updateNodeByPos(
      editor,
      { id, pos },
      attrs
    )
  } else {
    editor.commands.insertContent({
      type: 'imageUploader',
      attrs: { id, ...attrs },
    })
  }
}

export default ImageUploaderExtension
