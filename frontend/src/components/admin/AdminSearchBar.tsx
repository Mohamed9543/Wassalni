import React from "react";
import { SearchField } from "@/ui";

export function AdminSearchBar({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}) {
  return <SearchField value={value} onChangeText={onChangeText} placeholder={placeholder} className="mb-3" />;
}
