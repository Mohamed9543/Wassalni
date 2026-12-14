import React from "react";
import { ScrollView } from "react-native";
import { Chip, T } from "@/ui";

/** A row of single-select filter chips. `label` names the dimension, so two
 *  rows side by side ("All / Bus / Metro" and "All / Active") stay legible. */
export function AdminFilterChips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (key: T) => void;
  label?: string;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-2 pb-1 items-center"
      className="grow-0 shrink mb-3"
      accessibilityLabel={label}
    >
      {label ? (
        <T variant="caption" tone="ink3" className="me-1">
          {label}
        </T>
      ) : null}
      {options.map((o) => (
        <Chip key={o.key} label={o.label} selected={o.key === value} onPress={() => onChange(o.key)} />
      ))}
    </ScrollView>
  );
}
