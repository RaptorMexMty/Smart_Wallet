'use client';

import { usePrivacyMode } from "@/hooks/use-privacy-mode";

export function PrivacyWrapper({ children }: { children: React.ReactNode }) {
    const { isPrivacyMode } = usePrivacyMode();
    if (isPrivacyMode) {
        return <span>*****</span>;
    }
    return <>{children}</>;
}
