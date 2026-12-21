"use client";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    Button,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import { CircleAlert, CircleCheck, CircleX, LucideIcon } from "lucide-react";
import { ReactNode } from "react";

type NoticeTone = "success" | "warning" | "error";

const TONES: Record<NoticeTone, { icon: LucideIcon; className: string }> = {
    success: { icon: CircleCheck, className: "text-green-600" },
    warning: { icon: CircleAlert, className: "text-amber-500" },
    error: { icon: CircleX, className: "text-destructive" },
};

interface NoticeDialogProps {
    open: boolean;
    title: string;
    description?: string;
    tone?: NoticeTone;
    confirmLabel?: string;
    onConfirmAction: () => void;
    children?: ReactNode;
}

export function NoticeDialog({
    open,
    title,
    description,
    tone,
    confirmLabel = "OK",
    onConfirmAction,
    children,
}: NoticeDialogProps) {
    const Icon = tone ? TONES[tone].icon : null;

    return (
        <AlertDialog open={open}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2">
                        {Icon && tone && <Icon className={cn("h-5 w-5", TONES[tone].className)} />}
                        {title}
                    </AlertDialogTitle>
                    {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
                </AlertDialogHeader>
                {children}
                <AlertDialogFooter>
                    <AlertDialogAction asChild>
                        <Button type="button" onClick={onConfirmAction}>
                            {confirmLabel}
                        </Button>
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
