import { TvaRouteErrorFallback } from "./components/navigation/TvaRouteErrorFallback";

export default function NotFound() {
  return (
    <TvaRouteErrorFallback
      title="TIMELINE ROUTE NOT FOUND"
      message="The requested temporal sector does not exist inside THE 25TH HOUR archive. Return to TVA Headquarters to select a valid destination."
    />
  );
}
