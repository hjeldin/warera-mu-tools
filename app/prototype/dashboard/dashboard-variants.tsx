"use client";
import { MOCK_PLAYERS } from "@/components/mock-data";
import { VariantA } from "@/components/variant-a";
import { VariantB } from "@/components/variant-b";
import { VariantC } from "@/components/variant-c";
import { PrototypeSwitcher } from "@/components/prototype-switcher";

export function DashboardVariants({ variant: rawVariant }: { variant?: string }) {
  const variant = (rawVariant ?? "A").toUpperCase();

  return (
    <>
      {variant === "A" && <VariantA players={MOCK_PLAYERS} />}
      {variant === "B" && <VariantB players={MOCK_PLAYERS} />}
      {variant === "C" && <VariantC players={MOCK_PLAYERS} />}
      <PrototypeSwitcher current={variant} />
    </>
  );
}
