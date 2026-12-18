// Vercel 서버 함수: POST /api/projects  { keys: ["피그마파일키", ...] }
// 각 피그마 파일의 마지막 수정 시각을 돌려준다 → 화면에서 '방치 일수' 계산에 사용.
// 토큰은 화면 코드에 넣지 않고 Vercel 환경변수 FIGMA_TOKEN 에만 둔다.
// 파일 메타데이터 엔드포인트(GET /v1/files/:key/meta)는 파일 내용 조회보다 호출 제한이 넉넉하다.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'POST only' });
  }

  const token = process.env.FIGMA_TOKEN;
  if (!token) return res.status(503).json({ error: 'FIGMA_TOKEN is not set' });

  const body = typeof req.body === 'string' ? safeParse(req.body) : req.body || {};
  const keys = Array.isArray(body.keys)
    ? [...new Set(body.keys)].filter((k) => /^[0-9a-zA-Z]{22,128}$/.test(k)).slice(0, 20)
    : [];
  if (!keys.length) return res.status(400).json({ error: 'keys required' });

  const files = {};
  await Promise.all(
    keys.map(async (key) => {
      try {
        const r = await fetch(`https://api.figma.com/v1/files/${key}/meta`, {
          headers: { 'X-Figma-Token': token },
        });
        if (!r.ok) { files[key] = { error: r.status }; return; }
        const data = await r.json();
        const meta = data.file || data;
        files[key] = {
          name: meta.name || null,
          lastTouched: meta.last_touched_at || meta.lastTouchedAt || meta.lastModified || null,
        };
      } catch (e) {
        files[key] = { error: 'fetch_failed' };
      }
    })
  );

  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
  return res.status(200).json({ files, syncedAt: new Date().toISOString() });
}

function safeParse(s) {
  try { return JSON.parse(s); } catch { return {}; }
}
