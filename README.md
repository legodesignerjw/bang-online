# Bang! Online

뱅! 보드게임 오리지널판 온라인 멀티플레이어 구현 (4~7명).

## 필요
- Node.js 18+ (LTS) → https://nodejs.org/

## 실행
1. `START.bat` 더블클릭 (또는 `npm install` 후 `npm start`)
2. 브라우저가 http://localhost:3000 열림
3. 이름 입력 → "방 만들기" → 4글자 코드 친구에게 공유
4. 4~7명 모이면 호스트가 "게임 시작"

## 친구들과 인터넷으로 플레이
서버는 로컬이라 외부에서 접속하려면 터널링 필요. 셋 중 하나:

**옵션 A — ngrok (제일 간단)**
```
# https://ngrok.com 에서 받아 설치
ngrok http 3000
```
표시되는 `https://xxxx.ngrok-free.app` 를 친구들에게 공유.

**옵션 B — Cloudflare Tunnel**
```
cloudflared tunnel --url http://localhost:3000
```

**옵션 C — 같은 WiFi (LAN)**
PC 의 로컬 IP (예: `192.168.0.5`) 를 친구들이 `http://192.168.0.5:3000` 로 접속.

## 구조
```
bang/
├── server/
│   ├── index.js    HTTP + WebSocket + 방 관리
│   ├── game.js     게임 엔진 (턴, 카드 효과, 반응)
│   └── cards.js    카드/캐릭터 정의, 덱 구성
├── public/
│   ├── index.html  로비 + 게임 UI
│   ├── style.css
│   └── app.js      클라이언트 로직
├── START.bat
└── package.json
```

## 규칙 커버리지
- 역할 4종: 보안관 / 부관 / 무법자 / 배신자
- 캐릭터 16종 (오리지널 전체) + 특수능력
- 카드 22종 (오리지널 전체):
  - 갈색: Bang! / Missed! / Beer / Stagecoach / Wells Fargo / General Store / Indians / Duel / Gatling / Saloon / Panic! / Cat Balou
  - 파랑: Volcanic / Schofield / Remington / Carabine / Winchester / Barrel / Scope / Mustang / Jail / Dynamite
- 거리 시스템 (좌석 + Mustang/Scope)
- Draw! 효과 (배럴, 감옥, 다이너마이트, 러키 듀크)
- 사망 시 역할 공개, 벌처 샘 흡수, 보안관→부관 오사 페널티, 무법자 사살 보상

## 미구현 / 추후
- 재연결 (중간에 끊기면 아웃)
- 채팅
- 관전 모드
- 확장 (Dodge City, High Noon 등)

버그 발견 시 서버 콘솔 에러 확인.
