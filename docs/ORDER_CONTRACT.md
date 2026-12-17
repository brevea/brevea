# 가상 주문 계약 v1.2 (홈페이지 → 접수, 대표 읽기)

담당 경계: Claude = 홈페이지 주문서와 `/api/order`, Supabase `test_orders`. Codex = 로컬 작업대 접수·검수와 가상 송신기. 서로 상대 코드는 고치지 않고 이 문서의 인터페이스만 확인합니다.

연습용 주문입니다. 결제·제작·배송은 없습니다. Claude(홈페이지)와 Codex(작업대 접수·가상 송신기)가 이 문서 한 곳의 버전 번호를 기준으로 구현합니다.

## 보내는 곳
`POST /api/order` · `Content-Type: application/json` · 같은 사이트(Origin = Host)에서만.

## 공통 필드 (Codex 작업대와 합의한 범위)
`requestId`, `product`, `qty`, `message`, `contact`, `consent`. 나머지(name, wood, 치수, catNote, receive)는 홈페이지 전용 선택 필드이며, 매핑을 합의하기 전까지 작업대로 넘기지 않습니다.

## 보내는 값
| 필드 | 필수 | 형식 |
|---|---|---|
| requestId | 예 | UUID v4. 주문서를 열 때 만들고 재시도·새로고침에도 유지(sessionStorage). 접수 성공 뒤에만 새로 만듦 |
| product | 예 | `창가 벤치` `오름 선반` `둥지 침대` `곁 테이블` `가림 수납장` 중 하나 |
| wood | 아니오 | `오크` `월넛` `애쉬` `상담 후 결정`(기본) |
| width, depth, height | 아니오 | 정수 cm 10~400, 비우면 null |
| catNote | 아니오 | 0~300자 |
| qty | 아니오 | 1~3 (기본 1) |
| receive | 아니오 | `배송` `방문 수령` `상담 후 결정`(기본) |
| name | 예 | 1~60자 (가상 이름, 예: 테스트-Codex) |
| contact | 예 | `@example.com` 으로 끝나는 가상 이메일, 120자 이하 |
| message | 예 | 1~2000자 |
| consent | 예 | `true` 만 |
| (공통) | — | 문자열 칸만 받음. 숫자 칸은 정수 또는 숫자만 있는 글자(1e2·0x64·true 거절). name·message·catNote 에 전화번호나 example.com 이 아닌 메일처럼 보이는 글이 있으면 400 |
| website | — | 사람에게 보이지 않는 칸. 값이 있으면 거절 |

## 돌려받는 값
- `201 {ok:true, orderCode:"T-XXXXXXXX", status:"미검토", test:true, duplicate:false}` 새로 접수
- `200 {… duplicate:true}` 같은 requestId + 보낸 모든 칸이 같은 주문(연락처만 대소문자 무시)이 이미 접수됨. 새로 만들지 않고 같은 주문번호를 돌려줌
- `409 {error:"conflict"}` 같은 requestId 인데 한 칸이라도 다름(선택 칸 포함). 저장하지 않음. 홈페이지는 이때 새 requestId 를 만들고 다시 누르게 안내
- `400 {error:"<필드 이름>"}` 잘못된 첫 칸 (`body` `spam` 포함)
- `403 origin` · `405 method` · `415 type` · `502 save` 저장 실패 · `503 config` 환경변수 없음

orderCode = `T-` + requestId 앞 8자(대문자).

## 저장 (Supabase brevea-inbox, 표 `public.test_orders`)
- 열: id, request_id(UNIQUE), order_code(자동 계산), product, wood, width_cm, depth_cm, height_cm, cat_note, qty, receive, name, contact, message, consent, is_test, status, received_at.
- 서버가 붙이는 값: `status='미검토'`, `is_test=true`, `received_at=now()`.
- 넣는 길: 익명(anon)은 `rpc/submit_test_order` 함수(SECURITY DEFINER, search_path 비움)로만 넣음. 표에 대한 익명의 넣기·읽기·수정·삭제 권한은 없음. 함수는 결과(created/duplicate/conflict)와 주문번호만 돌려주고 저장된 내용은 돌려주지 않음.
- 시험 경계: `is_test` 는 항상 true(CHECK), contact 는 @example.com 만(CHECK), consent 는 true 만(CHECK). 기존 `inquiries`(상담 문의)와 분리. service_role 키는 쓰지 않음.
- 2026-12-13 익명 역할로 SQL 시험(모두 되돌림, 남은 행 0): 첫 접수 created, 같은 내용 재전송 duplicate(같은 번호), 다른 내용 conflict, gmail 주소·동의 없음 차단(23514), 표 직접 넣기·읽기 차단(42501).
- 알려진 한계: requestId 를 아는 사람은 그 번호가 이미 있는지와 공통 내용이 같은지(예/아니오)를 알 수 있음. UUID v4 라 추측은 사실상 어렵고, 가상 자료만 저장함.

## 읽기 (v1.2, 2026-12-13 대표 승인 기획안 v1)
- 누가: Supabase Auth 사용자 **1명(대표 계정)** 만. 새 가입은 대시보드에서 끔. 익명(anon)·다른 로그인 사용자는 0건.
- 무엇을: `authenticated` 역할에 **열 단위** SELECT(order_code, product, wood, width_cm, depth_cm, height_cm, qty, receive, name, contact, message, cat_note, status, received_at, is_test) + RLS 정책 `owner reads test orders`(`(select auth.uid()) = <대표 uid>`). id·request_id·consent 는 읽기 권한 없음. 넣기·고치기·지우기 권한 없음.
- 어디서: 웹 작업대(brevea/brevea-worktable) 문의함의 「가상 주문」 칸(test-orders.js). 공개(publishable) 키 + 대표 로그인 토큰(탭의 sessionStorage, 비밀번호 저장 안 함). `is_test=eq.true` 만 조회.
- 작업대 기능 동결 합의의 예외로 대표가 승인함. BREVÉA OS(brevea-os, Codex)는 연결하지 않음. 필드 계약(v1.1 보내는 값·돌려받는 값)은 그대로.
- 되돌리기: `drop policy "owner reads test orders" on public.test_orders; revoke select on public.test_orders from authenticated;` + 작업대 커밋 되돌리기.

## 아직 하지 않는 것
- 이 표를 BREVÉA OS(로컬 작업대)가 읽는 연결, 실제 문의(inquiries) 연결. Codex 가상 송신기는 위 JSON 모양으로 로컬 작업대에 보내면 됨.
- 가격, 결제, 메일 발송, 실제 고객 정보.

## 되돌리기
홈페이지: 이 기능의 커밋을 되돌리면 끝. 표: `drop function public.submit_test_order; drop table public.test_orders;` (가상 자료만 있음, 대표 승인 후).
