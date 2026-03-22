import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-8 text-primary", className)}
    >
      <path d="M7.8 2a2.3 2.3 0 0 0-2.3 2.3v15.4a2.3 2.3 0 0 0 2.3 2.3h8.4a2.3 2.3 0 0 0 2.3-2.3V4.3a2.3 2.3 0 0 0-2.3-2.3H7.8Z" />
      <path d="M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z" />
      <path d="M12 18v2" />
      <path d="M12 4v2" />
    </svg>
  );
}
