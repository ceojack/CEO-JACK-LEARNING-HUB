import { NextResponse } from 'next/server'
import { createClient } from '@/src/utils/supabase/server'
import { isAdminEmail } from '@/src/utils/supabase/admin'

const emailOtpTypes = ['signup', 'invite', 'magiclink', 'recovery', 'email_change', 'email'] as const
type EmailOtpType = (typeof emailOtpTypes)[number]
const recoveryCookieName = 'ceojack_password_recovery'

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return value !== null && emailOtpTypes.includes(value as EmailOtpType)
}

function getSafeNextPath(value: string | null, fallback: string) {
  if (!value) return fallback
  return value.startsWith('/') && !value.startsWith('//') ? value : fallback
}

function redirectWithError(origin: string, isRecovery: boolean, message: string) {
  const destination = isRecovery ? '/reset-password' : '/auth'
  const errorUrl = new URL(destination, origin)
  if (!isRecovery) errorUrl.searchParams.set('mode', 'signin')
  errorUrl.searchParams.set('error', message)
  const response = NextResponse.redirect(errorUrl)
  if (isRecovery) response.cookies.set(recoveryCookieName, '', { httpOnly: true, secure: origin.startsWith('https://'), sameSite: 'lax', path: '/', maxAge: 0 })
  return response
}

function redirectAfterAuth(destination: URL, origin: string, isRecovery: boolean) {
  const response = NextResponse.redirect(destination)
  if (isRecovery) {
    response.cookies.set(recoveryCookieName, 'verified', {
      httpOnly: true,
      secure: origin.startsWith('https://'),
      sameSite: 'lax',
      path: '/',
      maxAge: 15 * 60,
    })
  }
  return response
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type')
  const requestedNext = searchParams.get('next')
  const isRecovery = type === 'recovery' || requestedNext === '/auth/update-password' || requestedNext === '/reset-password'
  const next = getSafeNextPath(requestedNext, isRecovery ? '/reset-password' : '/onboarding')

  const providerError = searchParams.get('error_description') ?? searchParams.get('error') ?? searchParams.get('error_code')
  if (providerError) {
    const message = /expired|invalid|already.*used/i.test(providerError)
      ? 'This email link has expired or was already used. Request a new link and try again.'
      : providerError
    return redirectWithError(origin, isRecovery, message)
  }

  try {
    const supabase = await createClient()
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code)
      if (error) throw error
      const { data } = await supabase.auth.getUser()
      return redirectAfterAuth(new URL(isRecovery ? next : await getAuthenticatedNext(supabase, data.user?.id, data.user?.email), origin), origin, isRecovery)
    }

    if (tokenHash && isEmailOtpType(type)) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      if (error) throw error
      const { data } = await supabase.auth.getUser()
      return redirectAfterAuth(new URL(isRecovery ? next : await getAuthenticatedNext(supabase, data.user?.id, data.user?.email), origin), origin, isRecovery)
    }

    return redirectWithError(
      origin,
      isRecovery,
      'The email link did not include a valid sign-in token. Request a new link and try again.',
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    const userMessage = /expired|invalid|already.*used|otp/i.test(message)
      ? 'This email link has expired or was already used. Request a new link and try again.'
      : message || 'We couldn’t verify this email link. Request a new link and try again.'
    return redirectWithError(origin, isRecovery, userMessage)
  }
}

async function getAuthenticatedNext(supabase: Awaited<ReturnType<typeof createClient>>, userId: string | undefined, email: string | undefined) {
  if (!userId) return '/post-signin'
  const { data } = await supabase.from('profiles').select('role, mfa_enabled').eq('id', userId).maybeSingle()
  const isAdmin = data?.role === 'admin' && isAdminEmail(email)
  const destination = isAdmin ? '/admin' : '/post-signin'
  return isAdmin || data?.mfa_enabled ? `/auth/mfa?next=${encodeURIComponent(destination)}` : destination
}
