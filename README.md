# Botanica Find · 비밀의 온실

[Excel 기술명세서](docs/TECHNICAL_SPEC.xlsx)에서 실행 구조, 게임 규칙, 8개 장면, 설정 및 API, 저장 방식과 빌드·검증 방법을 확인할 수 있습니다.

빅토리아 양식 식물 온실과 자연의 정원을 테마로 한 크로스플랫폼 **틀린그림찾기** 게임입니다.
macOS, Windows, 웹 브라우저 모두 **100% 동일한 HTML5 Canvas 엔진과 동일한 UI, 동일한 Web Audio 사운드스케이프**로 실행됩니다.

## 게임 특징

- **8개의 수제 프로시저럴 식물원 일러스트 장면**: 유리 온실의 아침, 연못의 수련 정원, 허브 약초사의 책상, 버섯 요정의 숲길, 선인장 사막 온실, 나비의 화원, 단풍 찻집 정원, 야간 발광 온실
- **2가지 게임 모드**: 클래식(여유로운 탐색 & 정확도 보너스) / 시간 도전(카운트다운 & 2연속 콤보 시 +5초)
- **3단계 난이도**: 쉬움(5곳 · 힌트 3회), 보통(7곳 · 힌트 2회), 어려움(10곳 · 힌트 1회)
- **동기화 돋보기 (Loupe)**: 양쪽 그림의 동일 좌표를 실시간 확대 비교 (`M` 키로 토글)
- **온실 도감 & 최고 기록**: 장면별 별점 수집 및 모드별 TOP 10 기록 자동 저장
- **Web Audio API 사운드**: 별도 음원 파일 없이 온실 하프 앰비언트 BGM과 발견/콤보/힌트 효과음 실시간 합성

## 배포판 실행 방법

| 플랫폼 | 배포 파일 | 실행 방법 |
| --- | --- | --- |
| **macOS** (Apple Silicon · Intel) | `dist/BotanicaFind-macOS.zip` | 압축 해제 후 `Botanica Find.app` 실행 (WKWebView 네이티브 앱) |
| **Windows x64** | `dist/BotanicaFind-Windows-x64.zip` | 압축 해제 후 `Botanica Find.exe` 실행 (Edge WebView2 네이티브 앱) |
| **Windows ARM64** | `dist/BotanicaFind-Windows-ARM64.zip` | 압축 해제 후 `Botanica Find.exe` 실행 (Edge WebView2 네이티브 앱) |
| **웹 브라우저 (단일 파일)** | `dist/BotanicaFind.html` | Chrome, Safari, Edge, Firefox에서 바로 열기 |

## 개발 및 빌드

```sh
# 1. 단일 HTML 및 앱 아이콘 빌드
python3 build.py

# 2. macOS Universal (.app + .zip) 빌드 (macOS 전용)
bash macos/build.sh

# 3. Windows x64 / ARM64 (.exe + .zip) 크로스 빌드
python3 windows/build.py

# 4. 로컬 개발 서버 실행 (Go + Python 엔진)
python3 run.py  # 또는 go run .

# 5. 전체 자동화 테스트 (Python · Go · 오프라인 HTML)
python3 -m unittest discover -s tests -v
go test -v ./...
node tests/offline.cjs
```
