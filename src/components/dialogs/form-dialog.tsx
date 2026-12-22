"use client";

import { Button } from "@/components/ui";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { FormEvent, KeyboardEvent, ReactNode } from "react";

interface FormDialogProps {
    open: boolean;
    onOpenChangeAction: (open: boolean) => void;
    title: string;
    description?: string;
    submitLabel?: string;
    cancelLabel?: string;
    isSubmitDisabled?: boolean;
    onSubmitAction: () => void;
    onKeyDownAction?: (event: KeyboardEvent<HTMLFormElement>) => void;
    children: ReactNode;
}

export function FormDialog({
    open,
    onOpenChangeAction,
    title,
    description,
    submitLabel = "Salvar",
    cancelLabel = "Cancelar",
    isSubmitDisabled,
    onSubmitAction,
    onKeyDownAction,
    children,
}: FormDialogProps) {
    // React submit events bubble through portals: without stopPropagation an outer form would submit too.
    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        event.stopPropagation();
        if (!isSubmitDisabled) onSubmitAction();
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChangeAction}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={handleSubmit} onKeyDown={onKeyDownAction} className="grid gap-4">
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        {description && <DialogDescription>{description}</DialogDescription>}
                    </DialogHeader>
                    {children}
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="outline">
                                {cancelLabel}
                            </Button>
                        </DialogClose>
                        <Button type="submit" disabled={isSubmitDisabled}>
                            {submitLabel}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
