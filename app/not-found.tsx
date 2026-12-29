import Link from "next/link";
export default function NotFound() {
  return <><h1>없는 화면입니다</h1><p><Link prefetch={false} href="/">노을 장소 보기</Link></p></>;
}
