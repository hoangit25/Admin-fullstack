
import type { ElementType } from "react";

interface StatCardProps {
  icon: ElementType;
  color: string;
  value: string;
  label: string;
}

export default function StatCard({
  icon: Icon,
  color,
  value,
  label,
}: StatCardProps) {
  return (
    <div className="
      bg-white
      p-4 lg:p-6
      rounded-2xl
      shadow-sm
      border border-gray-100
      flex items-center gap-4
      min-w-0
    ">
      <div className={`
        ${color}
        p-3 lg:p-4
        rounded-xl
        text-white
        shrink-0
      `}>
        <Icon size={24} />
      </div>

      <div className="min-w-0">
        <p className="
          text-lg lg:text-2xl
          font-bold
          text-gray-800
          leading-tight
          truncate
        ">
          {value}
        </p>

        <p className="text-gray-500 text-xs lg:text-sm mt-1">
          {label}
        </p>
      </div>
    </div>
  );
}
