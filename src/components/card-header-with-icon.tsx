import { CardHeader, CardTitle } from "@/components/ui";
import { LucideIcon } from "lucide-react";
import { ReactNode } from "react";

interface CardHeaderWithIconProps {
    icon: LucideIcon;
    title: string;
    action?: ReactNode;
    className?: string;
}

export function CardHeaderWithIcon({ icon: Icon, title, action, className }: CardHeaderWithIconProps) {
    return (
        <CardHeader className={className}>
            <CardTitle className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                    <Icon className="h-5 w-5 text-primary-foreground" />
                </div>
                {title}
                {action && <div className="ml-auto">{action}</div>}
            </CardTitle>
        </CardHeader>
    );
}
