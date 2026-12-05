import type { Metadata } from "next";
import { UnwrittenTimelineExperience } from "../components/unwritten/UnwrittenTimelineExperience";

export const metadata: Metadata = {
  title: "TVA // THE UNWRITTEN TIMELINE — THE 25TH HOUR",
  description:
    "Enter the TVA Possibility Visualization Department — an infinite 3D temporal corridor exploring twelve unwritten possibilities for your extra hour.",
};

export default function UnwrittenTimelinePage() {
  return <UnwrittenTimelineExperience />;
}
