import type { Metadata } from "next";
import { TimeKeepersExperience } from "../components/TimeKeepersExperience";

export const metadata: Metadata = {
  title: "TVA // MEET THE TIME KEEPERS — THE 25TH HOUR",
  description:
    "Inspect the TVA personnel registry and architects behind THE 25TH HOUR.",
};

export default function TimeKeepersPage() {
  return <TimeKeepersExperience />;
}
