import { LoadingStatus } from "@/components/ui/primitives";
export default function Loading() {
  return (
    <div className="shell reading-page">
      <LoadingStatus>Opening the lab…</LoadingStatus>
    </div>
  );
}
