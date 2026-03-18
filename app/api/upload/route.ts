import { NextRequest, NextResponse } from 'next/server'

const TENANTBOX_API_KEY  = process.env.TENANTBOX_API_KEY!
const TENANTBOX_BASE_URL = process.env.TENANTBOX_BASE_URL

export async function POST(request: NextRequest) {
  const { tenantId, filename, contentType } = await request.json()

  if (!tenantId || !filename) {
    return NextResponse.json(
      { error: 'tenantId and filename are required' },
      { status: 400 }
    )
  }

  const response = await fetch(`${TENANTBOX_BASE_URL}/api/storage/upload/`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${TENANTBOX_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      tenant_id:    tenantId,
      filename,
      content_type: contentType,
    }),
  })

  const data = await response.json()
  return NextResponse.json(data, { status: response.status })
}