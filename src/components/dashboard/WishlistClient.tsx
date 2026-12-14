"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { DestinationCard } from "@/components/cards/DestinationCard";
import { PackageCard } from "@/components/cards/PackageCard";
import { EmptyState, Skeleton } from "@/components/ui/Card";
import type { DestinationCard as Dest, PackageCard as Pkg } from "@/types";
import { useRefreshOnVisible } from "@/lib/use-refresh";

export function WishlistClient() {
  const router = useRouter();
  const toast = useToast();
  const [data, setData] = useState<{ destinations: Dest[]; packages: Pkg[] } | null>(null);

  const load = async () => {
    try {
      const res = await api.get<{ destinations: Dest[]; packages: Pkg[] }>(
        "/api/wishlist",
      );
      setData(res);
    } catch (e) {
      const msg = errorMessage(e);
      if (msg.toLowerCase().includes("sign in")) {
        router.push("/login?next=/dashboard/wishlist");
        return;
      }
      toast.error("Couldn't load wishlist", msg);
      setData({ destinations: [], packages: [] });
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useRefreshOnVisible(() => void load());

  if (data === null) {
    return (
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="aspect-[4/5] rounded-3xl" />
        ))}
      </div>
    );
  }

  const empty = data.destinations.length === 0 && data.packages.length === 0;

  if (empty) {
    return (
      <EmptyState
        icon={<Heart className="h-8 w-8" />}
        title="Your wishlist is empty"
        description="Tap the heart on any destination or package to save it here — it persists across sessions."
        action={undefined}
      />
    );
  }

  return (
    <div className="space-y-10">
      {data.packages.length > 0 && (
        <section>
          <h2 className="display mb-5 text-xl font-semibold text-paper">
            Saved packages{" "}
            <span className="text-sm font-normal text-muted">
              ({data.packages.length})
            </span>
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {data.packages.map((p, i) => (
              <PackageCard key={p.id} pkg={p} index={i} />
            ))}
          </div>
        </section>
      )}

      {data.destinations.length > 0 && (
        <section>
          <h2 className="display mb-5 text-xl font-semibold text-paper">
            Saved destinations{" "}
            <span className="text-sm font-normal text-muted">
              ({data.destinations.length})
            </span>
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {data.destinations.map((d, i) => (
              <DestinationCard key={d.id} dest={d} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
