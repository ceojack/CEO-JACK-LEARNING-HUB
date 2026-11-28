import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/src/utils/supabase/server'

const recoveryCookieName = 'ceojack_password_recovery'

export async function GET() {
  const cookieStore = await cookies()
  const recoveryWasVerified = cookieStore.get(recoveryCookieName)?.value === 'verified'
  if (!recoveryWasVerified) {
    return NextResponse.json({ valid: false }, { headers: { 'Cache-Control': 'no-store' } })
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.getUser()
  return NextResponse.json(
    { valid: !error && Boolean(data.user), email: !error ? data.user?.email ?? '' : '' },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function DELETE() {
  const response = NextResponse.json({ cleared: true }, { headers: { 'Cache-Control': 'no-store' } })
  response.cookies.set(recoveryCookieName, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
  return response
}
