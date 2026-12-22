# PreSona – Vercel 배포 안내 (Gemini 무료 버전)

claude.ai 밖(Vercel)에서도 새 리서치가 돌아가도록, 구글 Gemini API를 부르게 바꾼 버전이에요. Gemini 무료 등급을 쓰기 때문에 요금이 나가지 않아요.

## 폴더 구성

| 파일 | 하는 일 |
|---|---|
| `index.html`, `data/`, `assets/` | 사이트 본체 (claude.ai 버전과 같음) |
| `vercel-bridge.js` | 사이트가 AI를 부를 때 우리 서버(`/api/sample`)로 연결해 주는 파일 |
| `api/sample.js` | 서버 함수. API 키를 숨긴 채 질문을 Gemini에 전달해요 |
| `vercel.json` | 서버 함수가 최대 60초까지 기다리도록 하는 설정 |

`api` 폴더와 `vercel.json`이 빠지면 AI 호출이 안 돼요. 꼭 함께 올려 주세요.

## 1. Gemini API 키 만들기 (무료)

1. https://aistudio.google.com 에 구글 계정으로 로그인해요.
2. 왼쪽 아래 **Get API key**를 눌러요. 그다음 **Create API key**를 눌러요.
3. 생성된 키(`AIza…`로 시작)를 복사해서 메모장에 저장해 둬요.
4. 결제 정보는 등록하지 않아도 돼요. 등록하지 않으면 무료 등급으로만 쓰여서 요금이 나가지 않아요.

키는 비밀번호와 같아요. GitHub나 채팅에 올리지 말고, 3단계에서 Vercel에만 넣어요.

## 2. GitHub에 올리기

1. GitHub에서 새 저장소를 만들어요.
2. **Add file → Upload files**를 눌러요. 이 폴더 안의 파일과 폴더를 전부 끌어다 올려요.
   (`index.html`, `vercel-bridge.js`, `vercel.json`, `README.md`, `api`, `data`, `assets`)
3. **Commit changes**를 눌러요.

## 3. Vercel에 배포하기

1. https://vercel.com 에서 **Add New → Project**를 눌러요.
2. 방금 만든 저장소를 **Import**해요. Framework Preset은 **Other** 그대로 두면 돼요.
3. **Environment Variables**에 아래 두 개를 넣어요.

   | 이름 | 값 |
   |---|---|
   | `GEMINI_API_KEY` | 1단계에서 복사한 키 |
   | `ACCESS_CODE` | 접속 코드로 쓸 아무 단어 (예: `presona2026`) |

4. **Deploy**를 눌러요. 1~2분 뒤 `프로젝트이름.vercel.app` 주소가 생겨요.

배포한 뒤에 환경 변수를 넣거나 바꿨다면, 꼭 다시 배포해야 적용돼요. **Deployments**에서 최신 배포를 고르고 **Redeploy**를 누르면 돼요.

## 4. 시험해 보기

1. `https://프로젝트이름.vercel.app/?key=접속코드` 로 접속해요.
2. 새 리서치에서 그래놀라 바 예시를 누르고, **10명**으로 돌려 봐요.
3. 리포트까지 나오면 성공이에요.

## 5. 교수님께 드릴 링크

```
https://프로젝트이름.vercel.app/?key=접속코드
```

- 이 링크로 한 번 열면 접속 코드가 그 브라우저에 저장돼요. 그 뒤로는 `?key=` 없이 열어도 돼요.
- 코드 없이 열면, 처음 조사를 돌릴 때 접속 코드를 묻는 창이 떠요.
- 서비스 소개와 샘플 리포트는 코드 없이도 누구나 볼 수 있어요.

## 6. 문제가 생기면

| 증상 | 확인할 것 |
|---|---|
| "GEMINI_API_KEY가 설정되지 않았어요" | 환경 변수 이름을 확인하고 Redeploy해요 |
| "접속 코드가 맞지 않아요" | 링크의 `?key=` 값이 `ACCESS_CODE`와 같은지 확인해요 |
| "요청이 몰려 잠시 기다리는 중" 안내가 계속 나와요 | 무료 등급의 분당·하루 한도에 걸린 거예요. 몇 분 기다리거나 인원을 줄여요. 하루 한도는 미국 태평양 시간 자정(한국 시간 오후 4~5시)에 초기화돼요 |
| 모델 관련 오류 | 환경 변수 `MODEL_QUICK`, `MODEL_DEFAULT`에 AI Studio에 보이는 모델 이름(예: `gemini-2.5-flash`)을 넣고 Redeploy해요 |
| 요약 리포트만 실패해요 | 응답이 60초를 넘었을 수 있어요. 인원을 줄이거나 `MODEL_DEFAULT`를 `gemini-2.5-flash`로 바꿔 봐요 |

## 모델과 한도

- 페르소나 응답에는 `gemini-3.5-flash-lite`를 써요. 빠르고 무료 한도가 넉넉한 편이에요.
- 요약 리포트에는 `gemini-3.8-flash`를 써요.
- 두 모델 이름이 바뀌어 없어지면 `gemini-2.5-flash`로 자동으로 다시 시도해요.
- 모델별 무료 한도는 AI Studio의 **Rate limits** 화면에서 볼 수 있어요.
- 30명 조사 한 번에 요청이 약 31번 들어가요. 하루에 여러 번 돌리면 한도에 걸릴 수 있어요.

## 알아 둘 점

- 무료 등급에서 보낸 내용은 구글이 제품 개선에 활용할 수 있어요. 실제 사업 아이디어 같은 민감한 정보는 넣지 마세요.
- 결과는 각자 브라우저에 저장돼요. 그래서 교수님이 돌린 결과는 교수님 브라우저의 '내 리서치'에만 보여요.
- claude.ai 버전은 Claude가 답하고, 이 버전은 Gemini가 답해요. 그래서 응답 말투나 결과가 조금 다를 수 있어요.
