# Aegis 스터디

Python, 수학과 통계, 데이터 처리, 머신러닝, 딥러닝, 생성형 AI, 전자기학, 임베디드, 운영체제, HTML·CSS, JavaScript, 웹 개발, C 언어, 논리회로, 컴퓨터 구조론을 분야별로 학습하는 사이트입니다.

1. [학습 분야](https://meaterickedu.kro.kr/fields)에서 분야와 모듈을 고릅니다. 모든 레슨은 잠금 없이 열려 있습니다.
2. 레슨 본문을 읽으며 옆의 워크벤치에서 코딩 실습, 출력 예측, 확인 문제를 풉니다.
3. 모듈의 프로젝트로 배운 내용을 함께 적용합니다. 프로젝트는 개인 작업 공간에 자동 저장되며, 자동 테스트와 체크리스트로 직접 확인합니다.

전체 모듈과 레슨은 [커리큘럼 목차](docs/curriculum/README.md)에서, 개발·기여·운영 안내는 [문서 홈](docs/README.md)에서 확인합니다.

## 로컬 실행

CI와 같은 Node.js 24 환경을 사용합니다. 로그인 설정은 [.env.example](.env.example)을 참고해 `.env.local`에 작성합니다.

```bash
npm ci
npm run dev
```

`http://localhost:3000`에서 확인합니다. 프로덕션 빌드는 `npm run build`, 실행은 `npm run start`입니다.

## 구성

Next.js App Router, TypeScript, Tailwind CSS, SQLite, Pyodide(Python)와 Clang(C) 워커, CodeMirror, KaTeX를 사용합니다. 저장소 구조와 변경 후 검증 명령은 [개발 안내](docs/development/architecture.md)를 참고하세요.

`main`에 병합하면 GitHub Actions가 OCI 배포를 시작합니다. 환경 변수와 배포 절차는 [배포 안내](docs/operations/deployment.md)를 먼저 확인하세요.
