"use client";

import { useEffect } from "react";

export default function SmoothWheelScroll() {
  useEffect(() => {
    const container = document.getElementById("page-content");

    if (!container) return;

    const SPEED = 0.55;
    const EASING = 0.18;

    let targetScroll = container.scrollTop;
    let animationFrame = 0;
    let isAnimating = false;

    const getMaxScroll = () =>
      Math.max(0, container.scrollHeight - container.clientHeight);

    const stopAnimation = () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }

      animationFrame = 0;
      isAnimating = false;
      targetScroll = container.scrollTop;
    };

    const animateScroll = () => {
      const currentScroll = container.scrollTop;
      const distance = targetScroll - currentScroll;

      if (Math.abs(distance) < 0.5) {
        container.scrollTop = targetScroll;
        animationFrame = 0;
        isAnimating = false;
        return;
      }

      container.scrollTop = currentScroll + distance * EASING;

      animationFrame = requestAnimationFrame(animateScroll);
    };

    const hasScrollableParent = (
      target: EventTarget | null,
      deltaY: number
    ) => {
      let element =
        target instanceof HTMLElement ? target : null;

      while (element && element !== container) {
        const style = window.getComputedStyle(element);

        const isScrollable =
          ["auto", "scroll", "overlay"].includes(style.overflowY) &&
          element.scrollHeight > element.clientHeight;

        if (isScrollable) {
          const canScrollUp = element.scrollTop > 0;

          const canScrollDown =
            element.scrollTop + element.clientHeight <
            element.scrollHeight - 1;

          if (
            (deltaY < 0 && canScrollUp) ||
            (deltaY > 0 && canScrollDown)
          ) {
            return true;
          }
        }

        element = element.parentElement;
      }

      return false;
    };

    const handleWheel = (event: WheelEvent) => {
      if (
        event.ctrlKey ||
        event.shiftKey ||
        event.deltaY === 0 ||
        !event.cancelable
      ) {
        return;
      }

      const deltaMultiplier =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 16
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? container.clientHeight
            : 1;

      const deltaY = event.deltaY * deltaMultiplier;

      if (hasScrollableParent(event.target, deltaY)) {
        return;
      }

      event.preventDefault();

      targetScroll = Math.max(
        0,
        Math.min(
          getMaxScroll(),
          targetScroll + deltaY * SPEED
        )
      );

      if (!isAnimating) {
        isAnimating = true;
        animationFrame = requestAnimationFrame(animateScroll);
      }
    };

    const handleNativeScroll = () => {
      if (!isAnimating) {
        targetScroll = container.scrollTop;
      }
    };

    container.addEventListener("wheel", handleWheel, {
      passive: false,
    });

    container.addEventListener("touchstart", stopAnimation, {
      passive: true,
    });

    container.addEventListener("pointerdown", stopAnimation, {
      passive: true,
    });

    container.addEventListener("keydown", stopAnimation);

    container.addEventListener("scroll", handleNativeScroll);

    return () => {
      stopAnimation();

      container.removeEventListener("wheel", handleWheel);
      container.removeEventListener("touchstart", stopAnimation);
      container.removeEventListener("pointerdown", stopAnimation);
      container.removeEventListener("keydown", stopAnimation);
      container.removeEventListener("scroll", handleNativeScroll);
    };
  }, []);

  return null;
}