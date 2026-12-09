import Link from "next/link";
import { Compass } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="The page you’re looking for doesn’t exist or you don’t have access to it."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/">Back to home</Link>
          </Button>
        }
      />
    </div>
  );
}
