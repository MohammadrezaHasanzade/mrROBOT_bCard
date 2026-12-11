"use client";

import { useEffect, useState } from "react";

interface DataProps {
  data: string | string[];
  className?: string;
}

export default function DynamicText({ data, className = "" }: DataProps) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (data.length <= 1) return;

    const interval = setInterval(() => {
      setIndex((current) => (current + 1) % data.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [data.length]);

  return (
    <div className={`${className}`}>
      {data.length > 0 ? (
        <h3
          key={index}
          className="text-center font-bold text-2xl text-olive-100 text-shadow-amber-200 mt-5"
        >
          {data[index]}
        </h3>
      ) : (
        <p></p>
      )}
    </div>
  );
}
