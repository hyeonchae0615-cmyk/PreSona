/* PreSona – Vercel용 연결 파일
   claude.ai 밖에서는 window.claude가 없으므로, 같은 모양의 객체를 만들어
   우리 서버(/api/sample)를 거쳐 Anthropic API를 부른다. */
(function () {
  if (window.claude && window.claude.use) return; // claude.ai 안에서 열리면 그대로 둔다

  // 접속 코드: 링크에 ?key=코드 를 붙이면 이 브라우저에 저장된다
  try {
    var k = new URLSearchParams(location.search).get('key');
    if (k) { localStorage.setItem('presona.key', k); history.replaceState(null, '', location.pathname + location.hash); }
  } catch (e) {}
  var getKey = function () { try { return localStorage.getItem('presona.key') || ''; } catch (e) { return ''; } };
  var asked = false;

  async function call(prompt, opts, json) {
    for (var t = 0; t < 2; t++) {
      var r;
      try {
        r = await fetch('/api/sample', {
          method: 'POST',
          headers: {'Content-Type': 'application/json', 'x-presona-key': getKey()},
          body: JSON.stringify({prompt: prompt, tier: (opts && opts.modelTier) || 'default', json: !!json})
        });
      } catch (e) { throw {code: 'network', message: '서버에 연결하지 못했어요'}; }
      if (r.status === 401 && !asked) {
        asked = true;
        var c = window.prompt('PreSona 접속 코드를 입력해 주세요.');
        if (c) { try { localStorage.setItem('presona.key', c.trim()); } catch (e) {} continue; }
      }
      var body = {};
      try { body = await r.json(); } catch (e) {}
      if (r.status === 401) throw {code: 'not_granted', message: '접속 코드가 맞지 않아요'};
      if (r.status === 429 || r.status === 529) throw {code: 'rate_limited', message: body.error || '요청이 많아요'};
      if (!r.ok) throw {code: 'unknown', message: body.error || ('서버 오류 ' + r.status)};
      return body;
    }
  }

  function parseJSON(text) {
    var s = String(text || '').replace(/```json|```/g, '');
    var a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b < a) throw {code: 'parse'};
    return JSON.parse(s.slice(a, b + 1));
  }

  var sample = async function (prompt, opts) {
    var out = await call(prompt, opts, false);
    return {text: out.text || '', truncated: !!out.truncated};
  };
  sample.json = async function (prompt, opts) {
    var out = await call(prompt + '\n\n반드시 JSON 객체 하나만 출력하세요. 설명이나 코드블록 표시는 넣지 마세요.', opts, true);
    return parseJSON(out.text);
  };

  var downloads = {
    save: function (o) {
      var blob = new Blob([o.data], {type: 'application/json'});
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = o.filename || 'presona.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      return Promise.resolve();
    }
  };

  window.claude = {use: function (name) {
    return Promise.resolve(name === 'sample' ? sample : name === 'downloads' ? downloads : null);
  }};
})();
