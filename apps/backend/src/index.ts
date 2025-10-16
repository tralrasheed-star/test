import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import Mux from '@mux/mux-node';
import { createClient } from '@supabase/supabase-js';

const {
  PORT = '3000',
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE,
  MUX_TOKEN_ID,
  MUX_TOKEN_SECRET,
  MUX_WEBHOOK_SIGNING_SECRET
} = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE || !MUX_TOKEN_ID || !MUX_TOKEN_SECRET) {
  throw new Error('Missing required environment variables for backend.');
}

const mux = new Mux({
  tokenId: MUX_TOKEN_ID,
  tokenSecret: MUX_TOKEN_SECRET
});

const { Video, Webhooks } = mux;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, {
  auth: {
    persistSession: false
  }
});

const app = express();

app.use(cors());

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/upload-url', bodyParser.json(), async (req, res) => {
  const { userId } = req.body as { userId?: string };
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;

  if (!userId || !token) {
    res.status(400).json({ error: 'userId and Authorization header are required' });
    return;
  }

  try {
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData?.user) {
      throw userError ?? new Error('Invalid Supabase token');
    }

    if (userData.user.id !== userId) {
      res.status(403).json({ error: 'Token does not match userId' });
      return;
    }

    const { data: reel, error: reelError } = await supabase
      .from('reels')
      .insert({
        user_id: userId,
        status: 'uploading',
        published: false
      })
      .select()
      .single();

    if (reelError) {
      throw reelError;
    }

    const upload = await Video.Uploads.create({
      cors_origin: '*',
      new_asset_settings: {
        playback_policy: ['public'],
        passthrough: JSON.stringify({ reelId: reel.id })
      }
    });

    await supabase
      .from('reels')
      .update({ mux_upload_id: upload.id })
      .eq('id', reel.id);

    res.json({
      upload: {
        id: upload.id,
        url: upload.url
      }
    });
  } catch (error) {
    console.error('Upload URL error', error);
    res.status(500).json({ error: 'Failed to create upload URL' });
  }
});

app.post('/api/mux/webhook', bodyParser.raw({ type: 'application/json' }), async (req, res) => {
  if (!MUX_WEBHOOK_SIGNING_SECRET) {
    res.status(500).json({ error: 'Webhook secret not configured' });
    return;
  }

  const signature = req.headers['mux-signature'];
  const rawBody = req.body instanceof Buffer ? req.body.toString('utf8') : '';

  try {
    if (typeof signature !== 'string') {
      throw new Error('Missing signature header');
    }

    Webhooks.verifySignature(rawBody, signature, MUX_WEBHOOK_SIGNING_SECRET);
    const event = JSON.parse(rawBody) as {
      type: string;
      data: any;
    };

    switch (event.type) {
      case 'video.upload.asset_created': {
        const passthrough = safeJsonParse<{ reelId?: string }>(event.data.passthrough);
        if (passthrough?.reelId) {
          await supabase
            .from('reels')
            .update({ mux_asset_id: event.data.asset_id, status: 'processing' })
            .eq('id', passthrough.reelId);
        }
        break;
      }
      case 'video.asset.ready': {
        const playbackId = event.data.playback_ids?.[0]?.id as string | undefined;
        const passthrough = safeJsonParse<{ reelId?: string }>(event.data.passthrough);
        const update = {
          mux_asset_id: event.data.id,
          playback_id: playbackId ?? null,
          hls_url: playbackId ? `https://stream.mux.com/${playbackId}.m3u8` : null,
          poster: playbackId ? `https://image.mux.com/${playbackId}/thumbnail.png` : null,
          duration: event.data.duration ?? null,
          published: true,
          status: 'ready'
        };

        const query = supabase.from('reels').update(update);
        if (passthrough?.reelId) {
          await query.eq('id', passthrough.reelId);
        } else {
          await query.eq('mux_asset_id', event.data.id);
        }
        break;
      }
      case 'video.asset.errored': {
        const passthrough = safeJsonParse<{ reelId?: string }>(event.data.passthrough);
        const query = supabase
          .from('reels')
          .update({ status: 'error', error_message: event.data.errors?.[0]?.message ?? 'Unknown error' });
        if (passthrough?.reelId) {
          await query.eq('id', passthrough.reelId);
        }
        break;
      }
      default:
        break;
    }

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Webhook verification failed', error);
    res.status(400).json({ error: 'Invalid signature' });
  }
});

function safeJsonParse<T>(value: string | undefined | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch (error) {
    console.warn('Failed to parse passthrough JSON', error);
    return null;
  }
}

app.listen(Number(PORT), () => {
  console.log(`Backend listening on port ${PORT}`);
});
