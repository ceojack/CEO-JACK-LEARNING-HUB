import { NextResponse } from 'next/server'
import { classes } from '@/src/utils/education-data'
import { getAuthenticatedClient } from '@/src/utils/supabase/auth'
import { isSupabaseConfigured } from '@/src/utils/supabase/config'
import { readJsonBody } from '@/src/utils/read-json'

export const dynamic = 'force-dynamic'

const classIds = new Set<string>(Object.values(classes).flat().map((item) => item.value))
const activityIds = new Set(['learn', 'practice', 'apply'])

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

function validProgressKey(value: unknown): value is { classId: string; subjectId: string; activityId: string } {
  if (!value || typeof value !== 'object') return false
  const body = value as Record<string, unknown>
  return typeof body.classId === 'string' && classIds.has(body.classId)
    && typeof body.subjectId === 'string' && /^[a-z0-9-]{2,60}$/.test(body.subjectId)
    && typeof body.activityId === 'string' && activityIds.has(body.activityId)
}

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) return json({ error: 'Backend is not configured.' }, 503)
  const auth = await getAuthenticatedClient(request)
  if (!auth) return json({ error: 'Sign in to access your learning progress.' }, 401)

  const { data, error } = await auth.supabase
    .from('education_activity_progress')
    .select('class_id, subject_id, activity_id, completed_at')
    .eq('user_id', auth.userId)
    .order('completed_at', { ascending: false })

  if (error) {
    console.error('Could not load education activity progress:', error.message)
    return json({ error: 'Your learning progress could not be loaded.' }, 500)
  }
  return json({ progress: data.map((item) => ({
    classId: item.class_id,
    subjectId: item.subject_id,
    activityId: item.activity_id,
    completedAt: item.completed_at,
  })) })
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) return json({ error: 'Backend is not configured.' }, 503)
  const auth = await getAuthenticatedClient(request)
  if (!auth) return json({ error: 'Sign in to save learning progress.' }, 401)
  const parsed = await readJsonBody(request, 2_048)
  if (parsed.error === 'too_large') return json({ error: 'Progress data is too large.' }, 413)
  if (parsed.error || !validProgressKey(parsed.value)) return json({ error: 'Send a valid activity and class.' }, 400)
  const body = parsed.value
  const completedAt = new Date().toISOString()

  const { error } = await auth.supabase.from('education_activity_progress').upsert({
    user_id: auth.userId,
    class_id: body.classId,
    subject_id: body.subjectId,
    activity_id: body.activityId,
    completed_at: completedAt,
  }, { onConflict: 'user_id,class_id,subject_id,activity_id' })

  if (error) {
    console.error('Could not save education activity progress:', error.message)
    return json({ error: 'Your progress could not be saved. Please try again.' }, 500)
  }
  return json({ success: true, completedAt })
}

export async function DELETE(request: Request) {
  if (!isSupabaseConfigured()) return json({ error: 'Backend is not configured.' }, 503)
  const auth = await getAuthenticatedClient(request)
  if (!auth) return json({ error: 'Sign in to update learning progress.' }, 401)
  const parsed = await readJsonBody(request, 2_048)
  if (parsed.error === 'too_large') return json({ error: 'Progress data is too large.' }, 413)
  if (parsed.error || !validProgressKey(parsed.value)) return json({ error: 'Send a valid activity and class.' }, 400)
  const body = parsed.value

  const { error } = await auth.supabase.from('education_activity_progress')
    .delete()
    .eq('user_id', auth.userId)
    .eq('class_id', body.classId)
    .eq('subject_id', body.subjectId)
    .eq('activity_id', body.activityId)

  if (error) {
    console.error('Could not update education activity progress:', error.message)
    return json({ error: 'Your progress could not be updated. Please try again.' }, 500)
  }
  return json({ success: true })
}
