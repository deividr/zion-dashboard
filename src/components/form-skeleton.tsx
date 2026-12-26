import { Card, CardContent, CardHeader, Skeleton } from "@/components/ui";

export function FormSkeleton({ fields = 4 }: { fields?: number }) {
    return (
        <Card role="status">
            <span className="sr-only">Carregando...</span>
            <CardHeader>
                <Skeleton className="h-8 w-48" />
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-6 md:flex-row md:items-start">
                <Skeleton className="h-16 w-16 rounded-full" />
                <div className="grid w-full flex-1 gap-6 md:grid-cols-2">
                    {Array.from({ length: fields }, (_, i) => (
                        <div key={i} className="space-y-2">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-9 w-full" />
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
