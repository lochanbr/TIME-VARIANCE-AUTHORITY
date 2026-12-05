import type { Metadata } from "next";
import { UnwrittenTimelineClientShell } from "../components/unwritten/UnwrittenTimelineClientShell";

export const metadata: Metadata = {
  title: "TVA // THE UNWRITTEN TIMELINE — THE 25TH HOUR",
  description:
    "Enter the TVA Possibility Visualization Department — an infinite 3D Temporal Loom corridor exploring twelve unwritten possibilities for your extra hour.",
};

export default function UnwrittenTimelinePage() {
  return <UnwrittenTimelineClientShell />;
}
