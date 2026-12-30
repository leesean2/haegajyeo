"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <><h1>화면을 그리지 못했습니다</h1><button className="primary" onClick={reset}><span>다시 시도</span></button></>;
}
