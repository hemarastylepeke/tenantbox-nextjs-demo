import { NextRequest, NextResponse } from 'next/server'

const TENANTBOX_API_KEY  = process.env.TENANTBOX_API_KEY!
const TENANTBOX_BASE_URL = process.env.TENANTBOX_BASE_URL

export async function GET(request: NextRequest) {
  const tenantId = request.nextUrl.searchParams.get('tenantId')

  const response = await fetch(
    `${TENANTBOX_BASE_URL}/api/storage/tenants/${tenantId}/usage/`,
    {
      headers: { 'Authorization': `Bearer ${TENANTBOX_API_KEY}` },
    }
  )

  const data = await response.json()
  return NextResponse.json(data, { status: response.status })
}