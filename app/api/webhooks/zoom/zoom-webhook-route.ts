import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { verifyZoomSignature } from '../../../../lib/verifyZoom';

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

const PROGRAM_EMAILS: Record<string, string> = {
  'aice@alxafrica.com':           'AiCE',
  'vaprogram@alxafrica.com':      'Virtual Assistant',
  'alxfoundations@alxafrica.com': 'Professional Foundations',
};

// ── Which Zoom meetings are LEARNING events? ────────────────────────────────
// The webhook receives EVERY meeting that ends in the ALX Zoom account
// (stand-ups, 1:1s, ...). Only learning events and webinars should reach the
// feedback engine. Tip for programme teams: putting "[Legacy Points]" in the
// title of a learner event is the most reliable way to make sure it is collected.

// 1) Always ignored, even if a learning keyword is also present
const HARD_EXCLUDE = /dry[\s-]?run|rehearsal|check[\s-]?in|check[\s-]?out|\bsync\b|stand[\s-]?up|1:1|one[\s-]on[\s-]one|workstream|weeklies|\bretro(spective)?\b|catch[\s-]?up|huddle|interview/i;

// 2) Learning-event keywords (word boundaries stop "ama" matching "Naima")
const LEARNING_KEYWORDS = /legacy points|office hours?|tambali|karibu|fire\s?side chat|speaker series|deep dive|co-?working|pomodoro|focus (&|and) finish|get unstuck|support (session|clinic)|clin(ic|c)\b|assignment (help|support|review)|project (help|support|clarity)|onboarding session|walk[\s-]?through|\bama\b|ask me anything|\bq&a\b|webinar|workshop|master\s?class|ceremony|graduation|face-?off|ambassadors? (onboarding|alignment)|focus group|hiring (process|insights)|learner support/i;

// 3) "Name / Name", "Name x Name" and "Name <> Name" titles are personal 1:1s
const PERSON_PAIR = /^[A-Za-z\u00C0-\u024F.'-]+(?: [A-Za-z\u00C0-\u024F.'-]+){0,2} ?(\/|x|<>|&) ?[A-Za-z\u00C0-\u024F.'-]+(?: [A-Za-z\u00C0-\u024F.'-]+){0,2}(?: \([^)]*\))?\s*$/;

const SUPPORT_KEYWORDS = /office hours?|clin(ic|c)\b|assignment|project (help|support|clarity)|support (session|clinic)/i;

export async function POST(request: Request) {
  try {
    const rawBody = await request.text(); // signature is computed over the exact raw text
    const body = JSON.parse(rawBody);

    // ── Zoom URL validation challenge ────────────────────────────────────────
    if (body.event === 'endpoint.url_validation') {
      const hash = crypto
        .createHmac('sha256', process.env.ZOOM_WEBHOOK_SECRET!)
        .update(body.payload.plainToken)
        .digest('hex');
      return NextResponse.json(
        { plainToken: body.payload.plainToken, encryptedToken: hash },
        { status: 200 }
      );
    }

    // ── Only accept events that genuinely come from Zoom ──────────────────────
    if (!verifyZoomSignature(rawBody, request.headers, process.env.ZOOM_WEBHOOK_SECRET)) {
      console.warn('Rejected webhook with missing or invalid Zoom signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    // ── meeting.ended or webinar.ended ───────────────────────────────────────
    if (body.event === 'meeting.ended' || body.event === 'webinar.ended') {
      const { id: meetingId, topic, host_email, start_time } = body.payload.object;
      const meetingType = body.event === 'webinar.ended' ? 'webinars' : 'meetings';

      // FILTER: only learning events and webinars are collected
      const safeTopic  = topic || '';
      const isLearning = LEARNING_KEYWORDS.test(safeTopic) || meetingType === 'webinars';
      const programName = PROGRAM_EMAILS[host_email?.toLowerCase()];

      if (HARD_EXCLUDE.test(safeTopic)) {
        console.log(`Ignored (internal keyword): "${safeTopic}"`);
        return NextResponse.json({ message: 'Ignored - internal meeting' }, { status: 200 });
      }
      if (!isLearning && PERSON_PAIR.test(safeTopic.trim())) {
        console.log(`Ignored (personal 1:1): "${safeTopic}"`);
        return NextResponse.json({ message: 'Ignored - personal meeting' }, { status: 200 });
      }
      if (!isLearning && !programName) {
        console.log(`Ignored (not a learning event): "${safeTopic}" | host ${host_email}`);
        return NextResponse.json({ message: 'Ignored - not a learning event' }, { status: 200 });
      }
      if (!programName) {
        // Learning event hosted from a personal account: Render checks the co-hosts
        console.log(`Unknown host "${host_email}" — queuing for Render to verify co-hosts`);
      }

      // CATEGORIZE
      let eventType = 'Community Event';
      if (SUPPORT_KEYWORDS.test(safeTopic)) eventType = 'Program Team';

      // FORMAT date
      const dateObj       = new Date(start_time);
      const formattedDate = dateObj.toLocaleDateString('en-US', {
        month: 'long', day: 'numeric', year: 'numeric'
      });
      const eventNameDate = `${safeTopic} - ${formattedDate}`;

      // ── Save to zoom_pending_jobs table — Render picks this up in 1 hour ──
      const { error } = await supabase.from('zoom_pending_jobs').insert({
        meeting_id:      String(meetingId),
        meeting_type:    meetingType,
        topic:           safeTopic,
        host_email:      host_email,
        start_time:      start_time,
        event_name_date: eventNameDate,
        event_type:      eventType,
        program:         programName || null,  // null if host unknown — Render resolves via co-host
        status:          'pending',
      });

      if (error) {
        console.error('Failed to queue job:', error.message);
        return NextResponse.json({ error: 'Queue failed' }, { status: 500 });
      }

      console.log(`✅ Queued: "${eventNameDate}" | Host: ${host_email} | Render collects in ~1hr`);
    }

    return NextResponse.json({ message: 'Received' }, { status: 200 });

  } catch (error) {
    console.error('Webhook Error:', error);
    return NextResponse.json({ error: 'Internal Error' }, { status: 500 });
  }
}
