# Studysite 문서

[저장소 소개](../README.md)

## 학습자

| 찾는 내용 | 문서 |
| --- | --- |
| 분야별 모듈·레슨, 학습 목표, 16주 추천 일정 | [커리큘럼 목차](curriculum/README.md) |
| 필수 개념을 다루는 레슨과 선수 개념 | [개념 색인](curriculum/concept-index.md) |
| 모듈별 레슨·문항·실습·그림 수와 예상 시간 | [집계표](curriculum/coverage.md) |
| 화면 구성, 레슨과 실습의 규칙, 진도와 레슨 완료, 프로젝트 이용법 | [사이트와 학습 흐름](development/site-guide.md) |

## 개발자·콘텐츠 기여자

| 찾는 내용 | 문서 |
| --- | --- |
| 저장소 구조, 데이터 흐름, 검증과 빌드 명령 | [기술 구조와 저장소 지도](development/architecture.md) |
| 영어·중국어·스페인어 화면의 구조, 번역을 더하고 고치는 방법 | [다국어 화면과 번역](development/translation.md) |
| 콩 마을의 규칙과 3D 장면, 짓는 것을 더하는 방법 | [콩 마을](development/village.md) |
| 모듈·레슨·실습·과제 작성 형식과 보존해야 하는 ID | [학습 콘텐츠 편집 안내](contributing/content-authoring.md) |
| 학습자료 초안을 작성할 때 쓰는 보조 프롬프트 | [학습자료 생성 프롬프트](contributing/prompts/learning-content-generator-prompt.md) |

## 운영자

| 찾는 내용 | 문서 |
| --- | --- |
| OCI 배포, Google OAuth, 환경 변수, 장애 복구 | [배포 안내](operations/deployment.md) |
| SQLite, 학습 기록, 마이그레이션 | [데이터 저장소](operations/data.md) |
| 탐지·대응, IP 차단·복구, SSH·방화벽 수집 | [보안 운영](operations/security.md) |

## 검토 기록

- 2026-12-26 · [새 분야의 초보자 읽기 검토](development/beginner-readability-review-2026-12-26.md)
- 2026-12-24 · [코딩 실습 감사와 C 실습](development/lab-audit-2026-12-24.md)
- 2026-12-12 · [학습자료 전문가 전수 검토 및 전면 보완](development/concept-audit-2026-12-12.md)
- 2026-11-26 · [학습자료 개념 감사](development/concept-audit-2026-11-26.md)
- 2026-11-23 · [단계별 학습 보완](development/step-by-step-learning-2026-11-23.md) · [보안 점검](archive/security-review-2026-11-23.md)
- 2026-11-05 · [커리큘럼 구조](archive/design/curriculum-structure-review-2026-11-05.md) · [콘텐츠 품질](development/content-review-2026-11-05.md) · [한국어 문장](development/korean-style-review-2026-11-05.md) · [후속 반영](development/review-followups-2026-11-05.md)

## 문서 유지 방법

커리큘럼 문서는 `src/content/`의 원본으로 생성합니다. 생성과 검사 명령은 [개발 안내](development/architecture.md#변경-시-확인)를 참고하세요.
