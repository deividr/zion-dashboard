export const PHONE_INPUT_ID = "order-customer-phone";
export const PRODUCT_SEARCH_ID = "order-product-search";

export function focusById(id: string) {
    document.getElementById(id)?.focus();
}

export function isDialogOpen(): boolean {
    return !!document.querySelector('[role="dialog"], [role="alertdialog"]');
}

export function isTypingTarget(target: EventTarget | null): boolean {
    return (
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
    );
}
