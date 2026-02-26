import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

export interface TourStep {
  id: string;
  title: string;
  description: string;
  targetSelector: string | null;
}

interface TourContextType {
  isActive: boolean;
  currentStep: TourStep | null;
  currentStepIndex: number;
  totalSteps: number;
  startTour: () => void;
  nextStep: () => void;
  prevStep: () => void;
  skipTour: () => void;
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: "welcome",
    title: "Welcome to Powerweave",
    description:
      "Your AI-powered marketing execution platform. This playbook-driven approach takes you from product definition through market analysis, execution, and continuous refinement.",
    targetSelector: null,
  },
  {
    id: "brand-selector",
    title: "Choose Your Brand",
    description:
      "Start by selecting which brand you're working with \u2014 Onesource, Snowkap, or Procure. Each brand has its own product, market, and PMF definitions.",
    targetSelector: '[data-tour-step="brand-selector"]',
  },
  {
    id: "foundation",
    title: "Part I \u2014 Foundation",
    description:
      "Define your product, understand your market, build your PMF matrix, and size your opportunity. This is the strategic backbone that drives everything downstream.",
    targetSelector: '[data-tour-step="part-foundation"]',
  },
  {
    id: "execution",
    title: "Part II \u2014 Execution Engine",
    description:
      "From databases and segmentation to content, campaigns, sales operations, and analytics. This is where strategy becomes action.",
    targetSelector: '[data-tour-step="part-execution"]',
  },
  {
    id: "intelligence",
    title: "Part III \u2014 Intelligence",
    description:
      "The ontological layer is what separates this system from off-the-shelf CRM tools. Explore knowledge graphs, manage ontology, and leverage AI-powered insights.",
    targetSelector: '[data-tour-step="part-intelligence"]',
  },
  {
    id: "governance",
    title: "Part IV \u2014 Governance",
    description:
      "RACI accountability, document repository, service management, and system configuration. Keep everything organized and accountable.",
    targetSelector: '[data-tour-step="part-governance"]',
  },
  {
    id: "ready",
    title: "You're All Set!",
    description:
      "Start by selecting your brand and defining your product. The onboarding checklist in the bottom-right corner will guide you through the key setup steps.",
    targetSelector: null,
  },
];

const TourContext = createContext<TourContextType | null>(null);

export function TourProvider({ children }: { children: ReactNode }) {
  const [steps] = useState<TourStep[]>(TOUR_STEPS);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isActive, setIsActive] = useState(false);

  const startTour = useCallback(() => {
    setCurrentStepIndex(0);
    setIsActive(true);
  }, []);

  const nextStep = useCallback(() => {
    setCurrentStepIndex((prev) => {
      if (prev >= steps.length - 1) {
        setIsActive(false);
        return 0;
      }
      return prev + 1;
    });
  }, [steps.length]);

  const prevStep = useCallback(() => {
    setCurrentStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const skipTour = useCallback(() => {
    setIsActive(false);
    setCurrentStepIndex(0);
  }, []);

  const currentStep = isActive ? steps[currentStepIndex] ?? null : null;

  return (
    <TourContext.Provider
      value={{
        isActive,
        currentStep,
        currentStepIndex,
        totalSteps: steps.length,
        startTour,
        nextStep,
        prevStep,
        skipTour,
      }}
    >
      {children}
    </TourContext.Provider>
  );
}

export function useTour(): TourContextType {
  const ctx = useContext(TourContext);
  if (!ctx) {
    throw new Error("useTour must be used within a TourProvider");
  }
  return ctx;
}
