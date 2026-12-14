import React from "react";
import { SkeletonList } from "@/ui";

export function AdminSkeleton({ rows = 5, rowHeight = 68 }: { rows?: number; rowHeight?: number }) {
  return <SkeletonList count={rows} height={rowHeight} />;
}
