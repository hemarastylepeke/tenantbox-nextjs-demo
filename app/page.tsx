'use client'

import { useState, useEffect } from 'react'
import FileUploader from './components/FileUploader'

interface UserFile {
  filePath: string
  filename: string
  size:     number
}

interface Usage {
  tenant_id:           string
  storage_used_bytes:  number
  storage_limit_bytes: number | null
  total_files:         number
}

// Simulating two different users to show tenant isolation
const TENANTS = [
  { id: 'alice_001', name: 'Alice', color: 'yellow' },
  { id: 'bob_002',   name: 'Bob',   color: 'emerald' },
]

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k     = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i     = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

export default function Home() {
  const [activeTenant, setActiveTenant] = useState(TENANTS[0])
  const [files,         setFiles]         = useState<Record<string, UserFile[]>>({
    alice_001: [],
    bob_002:   [],
  })
  const [usage,        setUsage]        = useState<Record<string, Usage | null>>({})
  const [downloading,  setDownloading]  = useState<string | null>(null)
  const [deleting,     setDeleting]     = useState<string | null>(null)

  async function fetchUsage(tenantId: string) {
    try {
      const res   = await fetch(`/api/usage?tenantId=${tenantId}`)
      const data  = await res.json()
      setUsage(prev => ({ ...prev, [tenantId]: data }))
    } catch {}
  }

  useEffect(() => {
    TENANTS.forEach(t => fetchUsage(t.id))
  }, [])

  function handleUploadComplete(file: UserFile) {
    setFiles(prev => ({
      ...prev,
      [activeTenant.id]: [...(prev[activeTenant.id] || []), file],
    }))
    fetchUsage(activeTenant.id)
  }

  async function handleDownload(filePath: string) {
    setDownloading(filePath)
    try {
      const res            = await fetch('/api/download', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ filePath }),
      })
      const { download_url } = await res.json()
      window.open(download_url, '_blank')
    } finally {
      setDownloading(null)
    }
  }

  async function handleDelete(filePath: string) {
    if (!confirm('Delete this file? This cannot be undone.')) return
    setDeleting(filePath)
    try {
      await fetch('/api/delete', {
        method:  'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ filePath }),
      })
      setFiles(prev => ({
        ...prev,
        [activeTenant.id]: prev[activeTenant.id].filter(f => f.filePath !== filePath),
      }))
      fetchUsage(activeTenant.id)
    } finally {
      setDeleting(null)
    }
  }

  const currentFiles = files[activeTenant.id] || []
  const currentUsage = usage[activeTenant.id]

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <div className="max-w-4xl mx-auto px-6 py-10 space-y-8">
        {/* Intro */}
        <div>
          <h1 className="text-2xl font-bold mb-2">Multi-Tenant File Storage Demo</h1>
          <p className="text-gray-400 text-sm leading-relaxed">
            Switch between tenants to see how files are isolated per user.
            Alice and Bob share the same project but can never see each other's files.
          </p>
        </div>

        {/* Tenant switcher */}
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Active tenant</p>
          <div className="flex gap-3">
            {TENANTS.map(tenant => (
              <button
                key={tenant.id}
                onClick={() => setActiveTenant(tenant)}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors border
                  ${activeTenant.id === tenant.id
                    ? 'bg-yellow-500/20 border-yellow-500/50 text-yellow-300'
                    : 'bg-gray-900 border-gray-700 text-gray-400 hover:text-gray-200'
                  }
                `}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                  ${tenant.name === 'Alice' ? 'bg-yellow-500' : 'bg-emerald-500'}
                `}>
                  {tenant.name[0]}
                </div>
                {tenant.name}
                <code className="text-xs opacity-60">{tenant.id}</code>
              </button>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">

          {/* Upload + files panel */}
          <div className="md:col-span-2 space-y-6">

            {/* Uploader */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-medium text-gray-300">
                Upload a file as <span className="text-yellow-400">{activeTenant.name}</span>
              </h2>
              <FileUploader
                tenantId={activeTenant.id}
                onUploadComplete={handleUploadComplete}
              />
            </div>

            {/* Files list */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-800">
                <h2 className="text-sm font-medium text-gray-300">
                  {activeTenant.name}'s files
                  <span className="ml-2 text-xs text-gray-600">({currentFiles.length} uploaded this session)</span>
                </h2>
              </div>

              {currentFiles.length === 0 ? (
                <div className="px-5 py-12 text-center text-gray-600 text-sm">
                  No files uploaded yet for {activeTenant.name}
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-800">
                      <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Filename</th>
                      <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Size</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {currentFiles.map(file => (
                      <tr key={file.filePath} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                        <td className="px-5 py-3 font-mono text-xs text-gray-300 truncate max-w-xs">
                          {file.filename}
                        </td>
                        <td className="px-5 py-3 text-xs text-gray-500">
                          {formatBytes(file.size)}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3 justify-end">
                            <button
                              onClick={() => handleDownload(file.filePath)}
                              disabled={downloading === file.filePath}
                              className="text-xs text-yellow-400 hover:text-yellow-300 disabled:opacity-40 transition-colors"
                            >
                              {downloading === file.filePath ? 'Loading...' : 'Download'}
                            </button>
                            <button
                              onClick={() => handleDelete(file.filePath)}
                              disabled={deleting === file.filePath}
                              className="text-xs text-red-400 hover:text-red-300 disabled:opacity-40 transition-colors"
                            >
                              {deleting === file.filePath ? 'Deleting...' : 'Delete'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Usage sidebar */}
          <div className="space-y-4">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-medium text-gray-300">Storage usage</h2>

              {TENANTS.map(tenant => {
                const u = usage[tenant.id]
                return (
                  <div
                    key={tenant.id}
                    className={`p-3 rounded-lg border transition-colors ${
                      activeTenant.id === tenant.id
                        ? 'border-yellow-500/30 bg-yellow-500/5'
                        : 'border-gray-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold
                        ${tenant.name === 'Alice' ? 'bg-yellow-500' : 'bg-emerald-500'}
                      `}>
                        {tenant.name[0]}
                      </div>
                      <span className="text-xs font-medium text-gray-300">{tenant.name}</span>
                    </div>
                    {u ? (
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>{formatBytes(u.storage_used_bytes)} used</span>
                          <span>{u.total_files} files</span>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-gray-600">Loading...</div>
                    )}
                  </div>
                )
              })}

              <p className="text-xs text-gray-600 leading-relaxed">
                Each tenant's storage is tracked independently. Alice's usage never affects Bob's.
              </p>
            </div>

            {/* Code snippet */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
              <div className="px-4 py-2 border-b border-gray-800">
                <span className="text-xs text-gray-500">The upload call</span>
              </div>
              <pre className="text-xs text-yellow-400 p-4 leading-relaxed overflow-x-auto">{`POST /api/storage/upload/
                {
                  "tenant_id": "${activeTenant.id}",
                  "filename": "document.pdf"
                }

                ← presigned_url
                ← file_path`}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}