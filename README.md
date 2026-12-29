# 해가 저기서 뜨고 져요

AI가 노을 명소라고 한 곳에서 오늘 해가 정말 바다로 지는지, 오를 산이나 갈 바닷가에서 해가 어디서 뜨는지 휴대폰을 돌려 보는 웹입니다.

https://leesean2.github.io/haegajyeo/

![첫 화면](docs/screen.png)

## 누가 언제 여나

일몰을 보러 해변에 가려는 사람이 출발 전에, 또는 그 자리에서 엽니다.

- 휴대폰을 들고 몸을 돌리면 그 장소의 수평선이 따라 돕니다.
- 달을 넘기면 해가 지는 자리가 옮겨 갑니다.
- 그날을 달력에 담거나 같이 갈 사람에게 보냅니다.
- 오를 산이나 갈 바닷가를 이름이나 좌표로 찾아 고릅니다. 고른 곳은 기기에 저장되고, 보낸 주소를 열면 같은 곳이 보입니다.
- "지금 내 위치"를 누르면 서 있는 곳의 수평선을 계산합니다.
- "해돋이"로 바꾸면 해가 뜨는 시각과 자리를 봅니다. 연말에는 1월 1일 첫 해를 먼저 보여 줍니다. 정동진, 호미곶, 간절곶, 성산일출봉도 담았습니다.

## 자료에서 찾은 것

여행지, 해변 질문의 AI 답 359편 중 133편이 노을을 말했습니다(2026-11-22 ~ 12-27 주). 해가 지는 방향은 여름과 겨울에 60도쯤 다릅니다.

## 쓴 GenRank.com API v2

- `GET /runs`: 측정이 끝난 주
- `GET /models`: AI 이름
- `GET /questions/{slug}/results`: 질문별 AI 답 원문

`scripts/sync.ts`가 받아 노을을 말한 문장과 장소를 `data/answers.json`에 저장합니다. 매주 화요일 GitHub Actions가 다시 받습니다. 받지 못하면 지난 자료를 두고 화면에 알립니다.

## 계산

- 해의 위치: `lib/sun.ts` (NOAA 근사식)
- 지평선: `lib/terrain.ts`. 사방 360도를 1도씩, 60km까지 높이를 읽고 지구 곡률과 대기 굴절을 뺍니다. 높이는 [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)(Mapzen, AWS).
- 장소 좌표: © OpenStreetMap 기여자
- 한계: 작은 바위, 건물, 나무, 구름은 반영되지 않습니다.

## 실행

```
npm ci
copy .env.example .env   # GENRANK_API_KEY 입력
npm run sync             # AI 답 받기
npm run horizon          # 장소를 바꿨을 때만
npm test
npm run build            # out/
```
