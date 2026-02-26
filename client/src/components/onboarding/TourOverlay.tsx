import { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { useTour } from "./TourProvider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function TourOverlay() {
  const { isActive, currentStep, currentStepIndex, totalSteps, nextStep, prevStep, skipTour } =
    useTour();
  const [targetRect, setTargetRect] = useState<Rect | null>(null);
  const [visible, setVisible] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const measureTarget = useCallback(() => {
    if (!currentStep?.targetSelector) {
      setTargetRect(null);
      return;
    }
    const el = document.querySelector(currentStep.targetSelector);
    if (el) {
      const r = el.getBoundingClientRect();
      setTargetRect({ top: r.top, left: r.left, width: r.width, height: r.height });
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      setTargetRect(null);
    }
  }, [currentStep]);

  useEffect(() => {
    if (isActive) {
      measureTarget();
      const id = setInterval(measureTarget, 500);
      setVisible(true);
      return () => clearInterval(id);
    } else {
      setVisible(false);
      setTargetRect(null);
    }
  }, [isActive, measureTarget]);

  useEffect(() => {
    const onResize = () => measureTarget();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [measureTarget]);

  if (!isActive || !currentStep) return null;

  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === totalSteps - 1;
  const isCenteredModal = !currentStep.targetSelector || !targetRect;

  const padding = 8;

  const clipPath = targetRect
    ? `polygon(
        0% 0%, 0% 100%, 100% 100%, 100% 0%, 0% 0%,
        ${targetRect.left - padding}px ${targetRect.top - padding}px,
        ${targetRect.left + targetRect.width + padding}px ${targetRect.top - padding}px,
        ${targetRect.left + targetRect.width + padding}px ${targetRect.top + targetRect.height + padding}px,
        ${targetRect.left - padding}px ${targetRect.top + targetRect.height + padding}px,
        ${targetRect.left - padding}px ${targetRect.top - padding}px
      )`
    : undefined;

  const popoverPosition = (): { top: string; left: string; maxWidth: string } => {
    if (!targetRect) return { top: "50%", left: "50%", maxWidth: "28rem" };

    const viewW = window.innerWidth;
    const viewH = window.innerHeight;
    const popW = 360;
    const popH = 220;
    const gap = 12;

    let top = targetRect.top + targetRect.height + gap + padding;
    let left = targetRect.left;

    if (top + popH > viewH) {
      top = targetRect.top - popH - gap - padding;
    }
    if (top < 8) top = 8;

    if (left + popW > viewW) {
      left = viewW - popW - 16;
    }
    if (left < 8) left = 8;

    return { top: `${top}px`, left: `${left}px`, maxWidth: `${popW}px` };
  };

  const pos = popoverPosition();

  const cardContent = (
    <Card
      ref={popoverRef}
      className="p-4 shadow-lg"
      style={
        isCenteredModal
          ? { width: "90vw", maxWidth: "28rem" }
          : { position: "fixed", top: pos.top, left: pos.left, maxWidth: pos.maxWidth, width: "90vw" }
      }
    >
      <p className="text-xs text-muted-foreground mb-1" data-testid="text-tour-step-counter">
        Step {currentStepIndex + 1} of {totalSteps}
      </p>
      <h3 className="font-semibold text-base mb-1" data-testid="text-tour-title">
        {currentStep.title}
      </h3>
      <p className="text-sm text-muted-foreground mb-4" data-testid="text-tour-description">
        {currentStep.description}
      </p>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Button
          variant="ghost"
          size="sm"
          onClick={skipTour}
          data-testid="tour-skip"
        >
          Skip Tour
        </Button>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={prevStep}
            disabled={isFirstStep}
            data-testid="tour-back"
          >
            Back
          </Button>
          <Button
            size="sm"
            onClick={nextStep}
            data-testid="tour-next"
          >
            {isLastStep ? "Get Started" : "Next"}
          </Button>
        </div>
      </div>
    </Card>
  );

  const overlay = (
    <div
      data-testid="tour-overlay"
      className={`fixed inset-0 z-[9999] transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
    >
      <div
        className="absolute inset-0 bg-black/60"
        style={clipPath ? { clipPath } : undefined}
        onClick={skipTour}
      />

      {isCenteredModal ? (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="pointer-events-auto">{cardContent}</div>
        </div>
      ) : (
        <div className="pointer-events-auto">{cardContent}</div>
      )}
    </div>
  );

  return createPortal(overlay, document.body);
}
