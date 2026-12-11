"use client";

import { useEffect, useRef } from "react";

interface MatrixBackgroundProps {
  width?: number | string;
  height?: number | string;
  className?: string;
  fontSize?: number;
  color?: string;
  backgroundColor?: string;
  density?: number;
}

interface MatrixColumn {
  x: number;
  y: number;
  speed: number;
  length: number;
}

export default function MatrixBackground({
  width = "100%",
  height = "100%",
  className = "",
  fontSize = 16,
  color = "#00ff41",
  backgroundColor = "#000000",
  density = 0.4,
}: MatrixBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) return;

    const mediaQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    let animationId = 0;
    let columns: MatrixColumn[] = [];
    let width = 0;
    let height = 0;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      width = rect.width;
      height = rect.height;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);

      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const columnCount = Math.ceil(width / fontSize * density);

      columns = Array.from({ length: columnCount }, (_, index) => ({
        x: index * (width / columnCount),
        y: Math.random() * -height,
        speed: Math.random() * 2 + 1,
        length: Math.floor(Math.random() * 15) + 5,
      }));
    };

    const draw = () => {
      context.fillStyle = backgroundColor;
      context.fillRect(0, 0, width, height);

      context.font = `${fontSize}px monospace`;
      context.textAlign = "center";

      columns.forEach((column) => {
        for (let i = 0; i < column.length; i++) {
          const char = Math.random() > 0.5 ? "0" : "1";

          const position = column.y - i * fontSize;

          if (position < 0 || position > height) continue;

          const opacity = 1 - i / column.length;

          context.fillStyle = color;
          context.globalAlpha = opacity * 0.85;

          context.fillText(
            char,
            column.x,
            position
          );
        }

        context.globalAlpha = 1;

        column.y += column.speed;

        if (column.y - column.length * fontSize > height) {
          column.y = Math.random() * -height * 0.5;
          column.speed = Math.random() * 2 + 1;
        }
      });

      animationId = requestAnimationFrame(draw);
    };

    const startAnimation = () => {
      cancelAnimationFrame(animationId);

      if (mediaQuery.matches) {
        context.fillStyle = backgroundColor;
        context.fillRect(0, 0, width, height);
        return;
      }

      draw();
    };

    resizeCanvas();
    startAnimation();

    const resizeObserver = new ResizeObserver(resizeCanvas);

    resizeObserver.observe(canvas);

    mediaQuery.addEventListener("change", startAnimation);

    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
      mediaQuery.removeEventListener("change", startAnimation);
    };
  }, [fontSize, color, backgroundColor, density]);

  return (
    <div
      className={`overflow-hidden ${className}`}
      style={{
        width,
        height,
        backgroundColor,
      }}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="block size-full"
      />
    </div>
  );
}