"use client";

import { useEffect, useState } from "react";

interface TypingTextProps {
  text: string | string[];
  typingSpeed?: number;
  deletingSpeed?: number;
  holdDuration?: number;
  restartDelay?: number;
  showCursor?: boolean;
  className?: string;
}

export default function TypingText({
  text,
  typingSpeed = 65,
  deletingSpeed = 65,
  holdDuration = 10_000,
  restartDelay = 300,
  showCursor = true,
  className = "",
}: TypingTextProps) {
  const characters = Array.from(text);
  const totalCharacters = characters.length;

  const [visibleCount, setVisibleCount] = useState(0);
  const [phase, setPhase] = useState<"typing" | "deleting">("typing");

  useEffect(() => {
    if (totalCharacters === 0) return;

    const currentCount = Math.min(visibleCount, totalCharacters);

    let timer: ReturnType<typeof setTimeout>;

    if (phase === "typing") {
      if (currentCount < totalCharacters) {
        timer = setTimeout(() => {
          setVisibleCount(currentCount + 1);
        }, typingSpeed);
      } else {
        timer = setTimeout(() => {
          setPhase("deleting");
        }, holdDuration);
      }
    } else {
      if (currentCount > 0) {
        timer = setTimeout(() => {
          setVisibleCount(currentCount - 1);
        }, deletingSpeed);
      } else {
        timer = setTimeout(() => {
          setPhase("typing");
        }, restartDelay);
      }
    }

    return () => clearTimeout(timer);
  }, [
    visibleCount,
    phase,
    totalCharacters,
    typingSpeed,
    deletingSpeed,
    holdDuration,
    restartDelay,
  ]);

  return (
    <div dir="ltr" className={`flex justify-center items-center `}>
      <span className={className}>
        {characters.slice(0, visibleCount).join("")}
      </span>

      {showCursor && (
        <span
          aria-hidden="true"
          className="ms-3 inline-block animate-pulse w-2 bg-white h-10 rounded-2xl"
        ></span>
      )}
    </div>
  );
}
