// PreSona 서버 함수 (Claude API용)
// 브라우저가 보낸 질문을 Anthropic API로 전달하고 답을 돌려준다. API 키는 서버에만 있다.
// 필요한 환경 변수 (Vercel > Settings > Environment Variables)
//   ANTHROPIC_API_KEY : Claude 콘솔에서 만든 API 키 (필수)
//   ACCESS_CODE       : 접속 코드. 정해 두면 이 코드를 아는 사람만 조사를 돌릴 수 있다 (추천)
//   MODEL_QUICK       : 페르소나 응답용 모델 (기본 claude-sonnet-5-5)
//   MODEL_DEFAULT     : 요약 리포트용 모델 (기본 claude-sonnet-5-5)
const FALLBACK = 'claude-sonnet-5-5';

async function callClaude(model, prompt, maxTokens) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01'},
    body: JSON.stringify({model, max_tokens: maxTokens, messages: [{role: 'user', content: prompt}]})
  });
  const data = await r.json().catch(() => ({}));
  return {r, data};
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({error: 'POST만 받아요'});
  const code = process.env.ACCESS_CODE;
  if (code && req.headers['x-presona-key'] !== code) return res.status(401).json({error: '접속 코드가 필요해요'});
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({error: 'ANTHROPIC_API_KEY가 설정되지 않았어요'});

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const prompt = String(body.prompt || '').slice(0, 120000);
  if (!prompt) return res.status(400).json({error: '질문이 비어 있어요'});
  const quick = body.tier === 'quick';
  let model = quick ? (process.env.MODEL_QUICK || FALLBACK) : (process.env.MODEL_DEFAULT || FALLBACK);
  const maxTokens = quick ? 1500 : 4000;

  try {
    let {r, data} = await callClaude(model, prompt, maxTokens);
    // 모델 이름을 잘못 넣었으면 기본 모델로 한 번 더
    if ((r.status === 404 || (r.status === 400 && /model/i.test(JSON.stringify(data)))) && model !== FALLBACK) ({r, data} = await callClaude(model = FALLBACK, prompt, maxTokens));
    if (!r.ok) {
      const msg = (data.error && data.error.message) || ('Claude API 오류 ' + r.status);
      return res.status(r.status === 429 || r.status === 529 ? 429 : 502).json({error: msg});
    }
    const text = (data.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    return res.status(200).json({text, truncated: data.stop_reason === 'max_tokens', model});
  } catch (e) {
    return res.status(502).json({error: 'Claude API에 연결하지 못했어요'});
  }
};
