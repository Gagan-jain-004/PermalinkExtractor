import { Suspense } from "react";
import FKReviewGateway from "@/components/FKReviewGateway";

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 text-slate-800 dark:bg-[#08060c] dark:text-slate-200">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-violet-600"></div>
          <p className="mt-4 text-sm font-medium">Loading FK Review Link Gateway...</p>
        </div>
      }
    >
      <FKReviewGateway />
    </Suspense>
  );
}
