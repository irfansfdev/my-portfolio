import { useEffect, useRef, useState } from "react";

const trailRates = [0.2, 0.13, 0.085];
const hotSelector = "a, button, input, textarea, [data-cursor-hover], .rack, .stat, .portrait, .monitor, .msk .it";

export default function CustomCursor() {
  const [hidden, setHidden] = useState(true);
  const dotRef = useRef<HTMLDivElement>(null);
  const trailRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let dotX = mouseX;
    let dotY = mouseY;
    const trailPositions = trailRates.map(() => ({ x: mouseX, y: mouseY }));
    let animationFrame = 0;

    const updateHotState = (target: EventTarget | null) => {
      const hot = target instanceof Element && target.closest(hotSelector) !== null;
      dotRef.current?.classList.toggle("hot", hot);
      trailRefs.current[0]?.classList.toggle("hot", hot);
    };

    const onPointerMove = (event: PointerEvent) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      setHidden(false);
      updateHotState(event.target);
    };

    const onPointerOver = (event: PointerEvent) => updateHotState(event.target);
    const onPointerLeave = () => setHidden(true);

    const animate = () => {
      dotX += (mouseX - dotX) * 0.35;
      dotY += (mouseY - dotY) * 0.35;
      if (dotRef.current) {
        const scale = dotRef.current.classList.contains("hot") ? 0.45 : 1;
        dotRef.current.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%) scale(${scale})`;
      }

      trailPositions.forEach((position, index) => {
        position.x += (mouseX - position.x) * trailRates[index];
        position.y += (mouseY - position.y) * trailRates[index];
        const trail = trailRefs.current[index];
        if (trail) {
          trail.style.transform = `translate3d(${position.x}px, ${position.y}px, 0) translate(-50%, -50%)`;
        }
      });

      animationFrame = window.requestAnimationFrame(animate);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("mouseleave", onPointerLeave);
    animationFrame = window.requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("mouseleave", onPointerLeave);
      window.cancelAnimationFrame(animationFrame);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[100] hidden md:block ${hidden ? "opacity-0" : "opacity-100"} transition-opacity duration-300`}
    >
      <div ref={dotRef} className="cursor-dot" />
      {trailRates.map((_, index) => (
        <div
          key={index}
          ref={(element) => {
            trailRefs.current[index] = element;
          }}
          className={`cursor-trail cursor-trail-${index + 1}`}
        />
      ))}
    </div>
  );
}
