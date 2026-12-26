"use client";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
    Button,
} from "@/components/ui";
import { ReactNode } from "react";

interface ConfirmDialogProps {
    title: string;
    description: string;
    onConfirmAction: () => void;
    confirmLabel?: string;
    cancelLabel?: string;
    confirmVariant?: "default" | "destructive";
    isLoading?: boolean;
    trigger?: ReactNode;
    open?: boolean;
    onOpenChangeAction?: (open: boolean) => void;
}

export function ConfirmDialog({
    title,
    description,
    onConfirmAction,
    confirmLabel = "Continuar",
    cancelLabel = "Cancelar",
    confirmVariant = "destructive",
    isLoading = false,
    trigger,
    open,
    onOpenChangeAction,
}: ConfirmDialogProps) {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChangeAction}>
            {trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>{description}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
                    <AlertDialogAction asChild>
                        <Button variant={confirmVariant} type="button" onClick={onConfirmAction} disabled={isLoading}>
                            {confirmLabel}
                        </Button>
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
