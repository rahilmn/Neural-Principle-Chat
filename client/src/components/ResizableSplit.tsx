import * as React from "react";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

export default function ResizableSplit({
  left,
  right,
  leftDefault = 34,
  rightDefault = 66,
  "data-testid": dataTestId,
}: {
  left: React.ReactNode;
  right: React.ReactNode;
  leftDefault?: number;
  rightDefault?: number;
  "data-testid"?: string;
}) {
  return (
    <ResizablePanelGroup
      direction="horizontal"
      className="h-[calc(100vh-4rem)]"
      data-testid={dataTestId}
    >
      <ResizablePanel defaultSize={leftDefault} minSize={24}>
        <div className="h-full p-3 sm:p-4">{left}</div>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel defaultSize={rightDefault} minSize={38}>
        <div className="h-full p-3 sm:p-4">{right}</div>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
