# 배포 안내

[문서 홈](../README.md) · [데이터 저장소](data.md) · [보안 운영](security.md)

## 최초 설정

운영 도메인은 `meaterickedu.kro.kr`입니다. DNS가 OCI 인스턴스의 공인 IP를 가리키게 하고, OCI 보안 목록이나 NSG에서 TCP 80·443 인바운드를 엽니다. OCI 서버에는 Node.js, PM2, git과 배포에 필요한 sudo 명령을 비대화형으로 실행할 수 있는 self-hosted runner가 필요합니다. 러너를 `./svc.sh install`로 systemd 서비스에 등록합니다.

GitHub 저장소의 **Settings → Secrets and variables → Actions**에서 런타임 설정을 등록합니다.

| Secret | 값 |
| --- | --- |
| `SESSION_SECRET` | `openssl rand -base64 32`로 생성한 32자 이상의 무작위 값 |
| `ADMIN_EMAILS` | 신규 관리자로 등록할 이메일 목록. 쉼표로 구분하며 비워 두면 신규 가입자는 모두 학습자 |
| `GOOGLE_CLIENT_ID` | Google OAuth 웹 애플리케이션 클라이언트 ID |
| `GOOGLE_CLIENT_SECRET` | 위 OAuth 클라이언트의 비밀값 |

Google Cloud에서 OAuth 동의 화면과 웹 클라이언트를 설정하고, 승인된 리디렉션 URI에 `https://meaterickedu.kro.kr/api/auth/google/callback`을 등록합니다. 로컬 로그인도 사용할 때는 `http://localhost:3000/api/auth/google/callback`을 추가합니다. 동의 화면의 로고는 저장소와 따로 관리되므로, 상표를 바꾸면 Google Cloud에 `public/brand/icon-512.png`를 다시 올립니다.

도메인을 바꿀 때는 DNS, 워크플로의 `env.DOMAIN`, Google의 승인된 리디렉션 URI를 함께 갱신합니다. `SESSION_SECRET`을 교체하면 기존 로그인 쿠키가 무효화되어 사용자가 다시 로그인합니다. 워크플로가 설정을 적용하는 위치는 [Deploy to OCI](../../.github/workflows/deploy.yml)에서 확인합니다.

## 배포 흐름

`main` 푸시 또는 Actions의 **Deploy to OCI → Run workflow**가 배포를 시작합니다.

1. GitHub 호스팅 러너가 Node.js 24에서 의존성을 설치하고 커리큘럼·보안 검증을 실행합니다. `npm run build`와 `npm run bundle:standalone`을 실행한 뒤 번들을 Actions 캐시에 저장합니다. OCI의 메모리는 1GB이므로 빌드는 호스팅 러너에서 처리합니다.
2. OCI 러너는 스왑과 PM2 systemd 서비스를 확인합니다. 스왑이 없으면 2GB 파일을 만들어 재부팅 뒤에도 사용합니다. 배포 중 새 버전과 옛 버전이 잠시 함께 실행되므로 이 단계가 실패하면 전환을 시작하기 전에 배포를 멈춥니다.
3. 배포는 러너 작업 폴더 밖의 `/home/ubuntu/aegis-ai-study`(`DEPLOY_DIR`)에서 이뤄집니다. 실행별 번들은 `releases/`에 복사하고, 환경 파일 `.env.production.local`은 권한 600으로 매번 생성합니다. `data/`와 `logs/`는 릴리스 밖에 둡니다. Actions 러너가 작업을 끝낸 뒤에도 PM2 systemd 서비스가 앱을 실행합니다.
4. nginx가 설치됐는지 확인한 뒤 새 버전을 유휴 포트(3000과 3001 중 하나)에서 시작합니다. `/api/health`가 성공하면 `pm2 save`로 목록을 저장하고 nginx를 전환합니다. 상태 점검 또는 nginx 설정 검사가 실패하면 새 버전만 정리하고 기존 버전으로 계속 서비스합니다. 성공하면 기존 프로세스를 종료하고 최근 릴리스 3개를 남깁니다. [무중단 배포 스크립트](../../scripts/deploy/deploy.sh)
5. 최초 배포라면 certbot으로 인증서 발급을 시도합니다. 기존 인증서가 있으면 매 배포 시 HTTPS 설정을 생성하고, 만료 30일 전부터는 배포 때 `certbot renew`로 갱신합니다(배포 사이에는 certbot 타이머). 80번 포트는 `/.well-known/acme-challenge/`를 `/var/www/letsencrypt`에서 내주므로 webroot·nginx 어느 방식으로도 갱신 확인이 통과합니다. 배포 마지막 검증에서 내주는 인증서가 만료됐거나 7일 안에 만료되면 배포를 실패로 표시합니다. 앱·PM2 로그는 매시간 회전 조건을 검사해 하루 경과 또는 20MB 초과 시 압축하고 14개를 보관합니다. [nginx 설정](../../scripts/deploy/nginx-site.sh) · [로그 회전](../../scripts/deploy/logrotate.sh)
6. 배포 검증이 끝나면 해당 번들 캐시를 지웁니다. deploy 잡이 실패하면 캐시가 남아 있는 동안 **Re-run failed jobs**로 그 잡만 다시 실행할 수 있습니다.

## 메모리와 재시작

앱의 실행 설정은 `ecosystem.config.js`에 있습니다. 앱의 메모리 사용량이 600MB를 넘으면 PM2가 앱을 다시 시작합니다. 다시 시작하는 동안에는 접속이 끊기므로, 정상적인 사용으로는 닿지 않도록 여유를 두었습니다. 레슨을 모두 연 뒤 50명이 쉬지 않고 요청하는 시험에서 436MB까지 사용했습니다. 현재 사용량은 `/operator/system`에서 확인하며, 500MB를 넘으면 붉게 표시합니다.

배포로 이전 버전을 끌 때 앱은 처리 중인 요청을 마친 뒤 데이터베이스를 닫고 종료합니다. 8초 안에 끝나지 않으면 PM2가 강제로 종료합니다.

## 응답과 장애 확인

- 최초 인증서가 발급되면 `curl -I http://meaterickedu.kro.kr`에서 301, `curl -I https://meaterickedu.kro.kr`에서 200 응답을 확인합니다. 인증서 발급에 실패하면 HTTP 서비스는 유지됩니다. DNS, OCI의 80·443 허용 여부, Actions의 **Obtain the HTTPS certificate** 단계 로그를 확인합니다.
- **Deploy without downtime (blue-green)** 도중 러너 연결과 사이트 응답이 동시에 끊기면 OCI 콘솔에서 인스턴스 상태와 메모리를 확인합니다. VM이 멈춰 복구가 필요한 경우 콘솔에서 재부팅하고, `systemctl is-active nginx pm2-ubuntu`, `pm2 list`, `systemctl list-units --all 'actions.runner*'`로 서비스를 확인합니다.
- 재부팅 후 502가 계속되면 Actions에서 **Deploy to OCI**를 다시 실행해 포트와 프로세스를 맞춥니다. 메모리 부족 여부는 이전 부팅의 커널 로그(`journalctl -k -b -1`)에서 확인합니다.
