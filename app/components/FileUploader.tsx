'use client'

import { useState, useCallback } from 'react'

interface UploadedFile {
  filePath: string
  filename: string
  size:     number
}

interface FileUploaderProps {
  tenantId:          string
  onUploadComplete?: (file: UploadedFile) => void
}

export default function FileUploader({ tenantId, onUploadComplete }: FileUploaderProps) {
  const [progress,  setProgress]  = useState(0)
  const [uploading, setUploading] = useState(false)
  const [error,     setError]     = useState<string | null>(null)
  const [success,   setSuccess]   = useState(false)

  const uploadFile = useCallback(async (file: File) => {
    setUploading(true)
    setError(null)
    setSuccess(false)
    setProgress(0)

    try {
      // Step 1 — get presigned URL
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          filename:    file.name,
          contentType: file.type || 'application/octet-stream',
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.detail || 'Failed to get upload URL')
      }

      const { presigned_url, file_path } = await res.json()

      // Step 2 — PUT directly to storage
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest()

        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            setProgress(Math.round((e.loaded / e.total) * 100))
          }
        })

        xhr.addEventListener('load', () => {
          xhr.status === 200 ? resolve() : reject(new Error('Upload failed'))
        })

        xhr.addEventListener('error', () => reject(new Error('Network error')))

        xhr.open('PUT', presigned_url)
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
        xhr.send(file)
      })

      setSuccess(true)
      onUploadComplete?.({ filePath: file_path, filename: file.name, size: file.size })

    } catch (err: any) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }, [tenantId, onUploadComplete])

  return (
    <div className="flex flex-col gap-3">
      <label className={`
        flex flex-col items-center justify-center w-full h-36
        border-2 border-dashed rounded-xl cursor-pointer transition-colors
        ${uploading
          ? 'border-yellow-300 bg-yellow-50 cursor-not-allowed'
          : 'border-gray-300 hover:border-yellow-400 hover:bg-gray-50'
        }
      `}>
        <div className="flex flex-col items-center gap-2 text-sm text-gray-500">
          {uploading ? (
            <>
              <div className="w-6 h-6 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin" />
              <span>Uploading... {progress}%</span>
            </>
          ) : success ? (
            <>
              <span className="text-2xl">✅</span>
              <span className="text-green-600 font-medium">Upload complete!</span>
              <span className="text-xs text-gray-400">Click to upload another</span>
            </>
          ) : (
            <>
              <span className="text-2xl">📁</span>
              <span>Click to select a file</span>
              <span className="text-xs text-gray-400">Any file type supported</span>
            </>
          )}
        </div>
        <input
          type="file"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadFile(f) }}
          disabled={uploading}
        />
      </label>

      {uploading && (
        <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-yellow-500 rounded-full transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </div>
      )}
    </div>
  )
}