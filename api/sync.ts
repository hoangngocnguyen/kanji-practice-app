import type { VercelRequest, VercelResponse } from '@vercel/node';
import syncCheckHandler from './_sync/check.js';
import syncMergeHandler from './_sync/merge.js';
import syncPullHandler from './_sync/pull.js';
import syncPushHandler from './_sync/push.js';
import { guardApiOriginAndOptions } from './_lib/security.js';

type SyncAction = 'check' | 'merge' | 'pull' | 'push';

function resolveSyncAction(req: VercelRequest | any): SyncAction | null {
  const queryAction = req?.query?.action;
  const rawQuery = Array.isArray(queryAction) ? queryAction[0] : queryAction;
  if (typeof rawQuery === 'string' && rawQuery.trim()) {
    const normalized = rawQuery.trim().toLowerCase();
    if (
      normalized === 'check' ||
      normalized === 'merge' ||
      normalized === 'pull' ||
      normalized === 'push'
    ) {
      return normalized;
    }
  }

  const rawUrl = String(req?.url || '').split('?')[0];
  const tail = rawUrl.split('/').filter(Boolean).pop()?.toLowerCase();
  if (tail === 'check' || tail === 'merge' || tail === 'pull' || tail === 'push') {
    return tail;
  }

  return null;
}

export default async function handler(req: VercelRequest | any, res: VercelResponse | any) {
  if (guardApiOriginAndOptions(req, res) === 'handled') {
    return;
  }

  const action = resolveSyncAction(req);

  switch (action) {
    case 'check':
      return syncCheckHandler(req, res);
    case 'merge':
      return syncMergeHandler(req, res);
    case 'pull':
      return syncPullHandler(req, res);
    case 'push':
      return syncPushHandler(req, res);
    default:
      return res.status(400).json({
        error: 'Thiếu hoặc sai tham số action đồng bộ (check | merge | pull | push).',
      });
  }
}
