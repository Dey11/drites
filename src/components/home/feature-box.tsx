import React from "react";

import { LucideIcon } from "lucide-react";

import { H2 } from "../typography/h2";
import { Para } from "../typography/para";

type FeatureBoxProps = {
  Icon: LucideIcon;
  title: string;
  description: string;
};

export default function FeatureBox({
  Icon,
  title,
  description,
}: FeatureBoxProps) {
  return (
    <div className="bg-brand-bg flex h-full flex-col justify-between rounded-lg px-5 py-5 shadow-md sm:px-10">
      <Icon className="text-brand-blue mx-auto mb-5 h-10 w-10" />

      <H2 className="pb-4 break-words">{title}</H2>

      <Para className="mx-auto w-full break-words">{description}</Para>
    </div>
  );
}
