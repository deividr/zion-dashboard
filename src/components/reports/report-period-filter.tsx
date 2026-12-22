"use client";

import Calendar23 from "@/components/calendar-23";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui";
import { presetPeriod, ReportPeriod, ReportPeriodPreset, reportPeriodPresets } from "@/lib/report-period";

export function ReportPeriodFilter({
    period,
    onChangeAction,
}: {
    period: ReportPeriod;
    onChangeAction: (period: ReportPeriod) => void;
}) {
    return (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Select
                value={period.preset}
                onValueChange={(value: ReportPeriodPreset) => {
                    if (value !== "custom") onChangeAction(presetPeriod(value));
                }}
            >
                <SelectTrigger className="sm:w-44">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {reportPeriodPresets.map((preset) => (
                        <SelectItem key={preset.value} value={preset.value}>
                            {preset.label}
                        </SelectItem>
                    ))}
                    <SelectItem value="custom" disabled>
                        Personalizado
                    </SelectItem>
                </SelectContent>
            </Select>
            <Calendar23
                range={{ from: period.from, to: period.to }}
                onSelect={(range) => {
                    if (range?.from && range.to) {
                        onChangeAction({ preset: "custom", from: range.from, to: range.to });
                    }
                }}
            />
        </div>
    );
}
