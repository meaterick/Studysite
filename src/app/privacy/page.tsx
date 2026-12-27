import type { Metadata } from "next";
import Link from "@/components/Link";
import PageHeader from "@/components/PageHeader";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: "meaterickedu 개인정보처리방침",
};

const UPDATED_AT = "2026년 12월 12일";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-[var(--border-hairline)] py-9 first:border-t-0 first:pt-0">
      <h2 className="mb-4 text-base font-semibold tracking-[-0.02em] text-ink">{title}</h2>
      <div className="space-y-3 text-[15px] leading-8 text-ink-body">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <PageHeader title="개인정보처리방침" description={`시행일 ${UPDATED_AT}`} />
      <p className="text-[15px] leading-8 text-ink-body">
        meaterickedu(이하 “서비스”)는 학습 서비스 제공에 필요한 최소한의 개인정보만 처리합니다. 이 방침은
        서비스에서 어떤 정보를 왜 처리하는지와 이용자가 행사할 수 있는 권리를 설명합니다.
      </p>

      <div className="mt-14">
        <Section title="1. 처리하는 개인정보와 목적">
          <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)]">
            <table className="w-full min-w-[620px] text-left text-xs leading-6 sm:text-sm">
              <thead className="bg-[var(--surface-card-2)] text-ink">
                <tr>
                  <th className="px-4 py-3 font-semibold">구분</th>
                  <th className="px-4 py-3 font-semibold">처리 항목</th>
                  <th className="px-4 py-3 font-semibold">처리 목적</th>
                  <th className="px-4 py-3 font-semibold">보유 기간</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-[var(--border-hairline)]">
                  <td className="px-4 py-3">계정</td>
                  <td className="px-4 py-3">이름, 이메일, 계정 ID, 가입일, 권한, 세션 버전</td>
                  <td className="px-4 py-3">가입자 식별, 로그인, 기기 세션 무효화 및 서비스 운영</td>
                  <td className="px-4 py-3">회원 탈퇴 시까지</td>
                </tr>
                <tr className="border-t border-[var(--border-hairline)]">
                  <td className="px-4 py-3">Google 로그인</td>
                  <td className="px-4 py-3">Google 계정 식별자, Google이 확인한 이름·이메일</td>
                  <td className="px-4 py-3">Google OAuth 로그인과 계정 연결</td>
                  <td className="px-4 py-3">회원 탈퇴 시까지</td>
                </tr>
                <tr className="border-t border-[var(--border-hairline)]">
                  <td className="px-4 py-3">학습·성장 기록</td>
                  <td className="px-4 py-3">레슨별 확인 문제·출력 예측 응답, 코딩 실습·미니 프로젝트 자동 채점 결과, 선택 참고용 서술형 답안, 관심 분야 핀, 도트 캐릭터 경험치·성장 단계</td>
                  <td className="px-4 py-3">학습 진도 관리, 이어 학습, 캐릭터 성장 상태 저장</td>
                  <td className="px-4 py-3">회원 탈퇴 시까지</td>
                </tr>
                <tr className="border-t border-[var(--border-hairline)]">
                  <td className="px-4 py-3">프로젝트 초안·제보</td>
                  <td className="px-4 py-3">프로젝트 코드·실행 결과 자동 저장본, 이용자가 자발적으로 제출한 콘텐츠 오류 제보</td>
                  <td className="px-4 py-3">작업 이어쓰기 및 학습 자료 오류 수정</td>
                  <td className="px-4 py-3">회원 탈퇴 시까지(제보는 탈퇴 시 계정 연결 해제 또는 삭제)</td>
                </tr>
                <tr className="border-t border-[var(--border-hairline)]">
                  <td className="px-4 py-3">보안 로그</td>
                  <td className="px-4 py-3">발생 시각, IP 주소(신뢰할 프록시 사용 시), 계정 ID, 요청 경로·메서드·상태, 이벤트 종류·반복 횟수, 탐지 근거와 대응 상태·메모, IP 차단·허용 사유와 만료 시각, SSH 인증 결과·방식·root 여부(계정명·키·로그 원문 제외), 호스트 방화벽의 IP 규칙</td>
                  <td className="px-4 py-3">인증·권한 공격과 과도한 요청 탐지·차단, 운영자 보안 점검</td>
                  <td className="px-4 py-3">앱 기록 최대 30일·10,000개 묶음. IP 규칙 최대 30일·500개, 변경 이력 최대 30일·3,000건, 탐지 대응 최대 30일·1,000묶음 및 대응 이력 3,000건, 탐지 집계 10분·5,000개, 로그인 제한·재사용 방지 최대 5·10분 및 각 5,000개. nginx 현재 로그 및 최대 7개 회전 파일</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>서비스는 이메일·비밀번호 로그인을 제공하지 않으며, Google이 확인한 계정 정보만 사용합니다.</p>
        </Section>

        <Section title="2. 브라우저에만 저장되는 정보">
          <p>
            레슨 실습 코드의 편집 내용, 저장하기 전의 출력 예측·서술형 초안, 화면 테마 설정은 이용 편의를 위해
            브라우저에만 저장됩니다. 이 정보는 서버로 전송되지 않으며, 브라우저 데이터 삭제·기기 변경·브라우저
            초기화 시 사라질 수 있습니다.
          </p>
        </Section>

        <Section title="3. 개인정보의 제공 및 처리 위탁">
          <p>
            서비스는 개인정보를 판매하거나 광고 목적으로 제3자에게 제공하지 않습니다. 이용자가 Google 로그인을
            선택하면 인증을 위해 Google OAuth 서비스를 이용하며, Google이 제공하는 이름·이메일·고유 식별자를
            수신합니다. 코드 편집기(CodeMirror 6)와 글꼴은 서비스에서 자체 호스팅하며, Python 실행 환경(Pyodide)과
            C 컴파일러(Clang)는 외부 콘텐츠 전송망(jsDelivr)에서 내려받아 이용자의 브라우저 안에서만 코드를
            실행합니다.
          </p>
        </Section>

        <Section title="4. 쿠키와 세션">
          <p>
            로그인 상태 유지와 OAuth 보안 검증을 위해 httpOnly 세션 쿠키 및 짧은 수명의 OAuth 상태 쿠키를
            사용합니다. 이 쿠키는 광고 추적 목적으로 사용하지 않습니다. 브라우저 설정에서 쿠키를 차단하면 로그인
            기능을 이용하지 못할 수 있습니다.
          </p>
        </Section>

        <Section title="5. 정보주체의 권리와 행사 방법">
          <p>
            이용자는 로그인 후 <Link className="font-semibold text-[var(--accent)] hover:underline" href="/account">내 계정</Link>에서
            자신의 계정 정보를 확인하고 모든 기기 로그아웃 또는 회원 탈퇴를 요청할 수 있습니다. 탈퇴 시 서버에
            보관된 계정 정보, 학습·성장 기록, 프로젝트 초안은 즉시 삭제됩니다. 서비스는 별도의 데이터베이스 백업
            사본을 만들지 않습니다. 브라우저에 남은 정보는 각 브라우저의 사이트 데이터 삭제 기능으로 직접 지울 수 있습니다.
          </p>
        </Section>

        <Section title="6. 안전성 확보 조치">
          <p>
            서비스는 전송 구간 암호화(HTTPS), 서명된 httpOnly 세션 쿠키, 세션 버전 무효화, 인증 시도 횟수 제한,
            접근 권한 분리를 적용해 개인정보를 보호합니다. 다만 인터넷 환경의 특성상 모든 위험을 완전히 제거할 수는
            없습니다.
          </p>
        </Section>

        <Section title="7. 방침의 변경 및 문의">
          <p>
            이 방침은 서비스 기능 또는 관련 법령의 변경에 따라 수정될 수 있으며, 변경 시 이 페이지의 시행일을
            갱신합니다. 개인정보 관련 문의나 권리 행사는 서비스 운영자에게 요청해 주십시오.
          </p>
        </Section>
      </div>
    </article>
  );
}
