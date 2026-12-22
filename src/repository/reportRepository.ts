import { API_URL } from "@/env";

export const reportEndpoints = {
    sales: (start: string, end: string) => `${API_URL}/reports/sales?start=${start}&end=${end}`,
};
