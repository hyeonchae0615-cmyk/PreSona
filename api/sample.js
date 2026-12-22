// PreSona 서버 함수 (Gemini 무료 등급용)
// 브라우저가 보낸 질문을 Google Gemini API로 전달하고 답을 돌려준다. API 키는 서버에만 있다.
// 필요한 환경 변수 (Vercel > Settings > Environment Variables)
//   GEMINI_API_KEY  : Google AI Studio에서 만든 키 (필수)
//   ACCESS_CODE     : 접속 코드. 정해 두면 이 코드를 아는 사람만 조사를 돌릴 수 있다 (추천)
//   MODEL_QUICK     : 페르소나 응답용 모델 (기본 gemini-3.5-flash-lite)
//   MODEL_DEFAULT   : 요약 리포트용 모델 (기본 gemini-3.8-flash)
const FALLBACK = 'gemini-2.5-flash';

async function callGemini(model, prompt, maxTokens) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: {'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY},
    body: JSON.stringify({contents: [{role: 'user', parts: [{text: prompt}]}], generationConfig: {maxOutputTokens: maxTokens}})
  });
  const data = await r.json().catch(() => ({}));
  return {r, data};
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({error: 'POST만 받아요'});
  const code = process.env.ACCESS_CODE;
  if (code && req.headers['x-presona-key'] !== code) return res.status(401).json({error: '접속 코드가 필요해요'});
  if (!process.env.GEMINI_API_KEY) return res.status(500).json({error: 'GEMINI_API_KEY가 설정되지 않았어요'});

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const prompt = String(body.prompt || '').slice(0, 120000);
  if (!prompt) return res.status(400).json({error: '질문이 비어 있어요'});
  const quick = body.tier === 'quick';
  let model = quick ? (process.env.MODEL_QUICK || 'gemini-3.5-flash-lite') : (process.env.MODEL_DEFAULT || 'gemini-3.8-flash');
  // 생각(thinking) 토큰도 출력 한도를 쓰므로 넉넉하게 잡는다
  const maxTokens = quick ? 6000 : 12000;

  try {
    let {r, data} = await callGemini(model, prompt, maxTokens);
    if (r.status === 404 && model !== FALLBACK) ({r, data} = await callGemini(model = FALLBACK, prompt, maxTokens)); // 모델 이름이 바뀌었으면 안정 모델로 한 번 더
    if (!r.ok) {
      const msg = (data.error && data.error.message) || ('Gemini 오류 ' + r.status);
      return res.status(r.status === 429 || r.status === 503 ? 429 : 502).json({error: msg});
    }
    const cand = (data.candidates || [])[0] || {};
    const text = ((cand.content && cand.content.parts) || []).filter(p => !p.thought && typeof p.text === 'string').map(p => p.text).join('');
    if (!text) return res.status(502).json({error: 'Gemini가 빈 답을 보냈어요 (' + (cand.finishReason || (data.promptFeedback && data.promptFeedback.blockReason) || '이유 모름') + ')'});
    return res.status(200).json({text, truncated: cand.finishReason === 'MAX_TOKENS', model});
  } catch (e) {
    return res.status(502).json({error: 'Gemini API에 연결하지 못했어요'});
  }
};
