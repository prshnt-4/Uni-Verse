import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { updateSkillsSchema } from '@/lib/validations/profile';
import { updateUserSkills } from '@/lib/services/profile.service';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';

export async function PUT(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = updateSkillsSchema.parse(body);
    const user = await updateUserSkills(session.userId, parsed.skills);
    return NextResponse.json({ user }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
