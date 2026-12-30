/** 첫 화면(로그인 전)에 거는 마을 사진. 휴대폰에는 가까이 찍은 것을 쓴다(scripts/town/render.mjs가 찍는다) */
export default function TownPicture({ className = "" }: { className?: string }) {
  return (
    <picture>
      <source media="(min-width: 40rem)" srcSet="/sprites/town-wide.webp" />
      {/* 이미 알맞은 크기로 찍어 둔 그림이라 이미지 최적화를 거치지 않는다 */}
      <img
        src="/sprites/town-phone.webp"
        width={780}
        height={520}
        alt="야생 숲을 콩이와 친구들이 함께 가꾼 마을. 광장의 모닥불 둘레에 집과 가게, 시계탑, 풍차, 콩밭이 있다."
        loading="lazy"
        decoding="async"
        className={className}
      />
    </picture>
  );
}
