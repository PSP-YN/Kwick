// Supabase Edge Function: notify-push
// Dispatches Firebase Cloud Messaging (FCM) notifications for pending rows in
// public.notifications using non-PII payloads (request_id + status only).
//
// Deploy: supabase functions deploy notify-push --no-verify-jwt
// Required secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, FCM_SERVER_KEY (or OAuth v1 token), CRON_SECRET

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const cronSecret = Deno.env.get('CRON_SECRET');
  if (cronSecret && req.headers.get('x-cron-secret') !== cronSecret) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const fcmProjectId = Deno.env.get('FIREBASE_PROJECT_ID');
  const fcmAccessToken = Deno.env.get('FIREBASE_ACCESS_TOKEN');

  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: 'Missing Supabase server env vars' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const { data: pending, error } = await supabase
    .from('notifications')
    .select('id, recipient_id, title, body, payload, attempt_count')
    .eq('delivery_state', 'pending')
    .lt('attempt_count', 3)
    .order('created_at', { ascending: true })
    .limit(50);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!fcmProjectId || !fcmAccessToken) {
    return new Response(
      JSON.stringify({
        status: 'fcm_unconfigured',
        pending_count: pending?.length ?? 0,
        note: 'Set FIREBASE_PROJECT_ID and FIREBASE_ACCESS_TOKEN secrets to enable push delivery.',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  let delivered = 0;
  let failed = 0;

  for (const n of pending || []) {
    const { data: tokens } = await supabase
      .from('device_tokens')
      .select('fcm_token')
      .eq('user_id', n.recipient_id)
      .eq('is_revoked', false);

    if (!tokens || tokens.length === 0) {
      await supabase
        .from('notifications')
        .update({
          attempt_count: (n.attempt_count || 0) + 1,
          last_attempt_at: new Date().toISOString(),
        })
        .eq('id', n.id);
      continue;
    }

    let sentAny = false;
    for (const t of tokens) {
      const resp = await fetch(
        `https://fcm.googleapis.com/v1/projects/${fcmProjectId}/messages:send`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${fcmAccessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: {
              token: t.fcm_token,
              notification: { title: n.title, body: n.body },
              data: {
                request_id: String(n.payload?.request_id || ''),
                status: String(n.payload?.status || ''),
              },
            },
          }),
        }
      );
      if (resp.ok) sentAny = true;
    }

    if (sentAny) {
      delivered++;
      await supabase
        .from('notifications')
        .update({
          delivery_state: 'delivered',
          attempt_count: (n.attempt_count || 0) + 1,
          last_attempt_at: new Date().toISOString(),
        })
        .eq('id', n.id);
    } else {
      failed++;
      await supabase
        .from('notifications')
        .update({
          attempt_count: (n.attempt_count || 0) + 1,
          last_attempt_at: new Date().toISOString(),
        })
        .eq('id', n.id);
    }
  }

  return new Response(JSON.stringify({ delivered, failed }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
