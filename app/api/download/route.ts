import { NextRequest, NextResponse } from 'next/server'

const TENANTBOX_API_KEY  = process.env.TENANTBOX_API_KEY!
const TENANTBOX_BASE_URL = process.env.TENANTBOX_BASE_URL

export async function POST(request: NextRequest) {
  const { filePath } = await request.json()

  const response = await fetch(`${TENANTBOX_BASE_URL}/api/storage/download/`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${TENANTBOX_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      file_path:  filePath,
      expires_in: 3600,
    }),
  })

  const data = await response.json()
  return NextResponse.json(data, { status: response.status })
}