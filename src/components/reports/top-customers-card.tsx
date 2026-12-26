import { CardHeaderWithIcon } from "@/components/card-header-with-icon";
import { Card, CardContent, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui";
import { CustomerSales } from "@/domains";
import { formatCurrency } from "@/lib/utils";
import { Users } from "lucide-react";
import Link from "next/link";
import { ReportEmptyState } from "./report-empty-state";

export function TopCustomersCard({ customers }: { customers: CustomerSales[] }) {
    return (
        <Card>
            <CardHeaderWithIcon icon={Users} title="Clientes mais ativos" />
            <CardContent>
                {customers.length === 0 ? (
                    <ReportEmptyState message="Nenhum cliente no período." />
                ) : (
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Cliente</TableHead>
                                    <TableHead className="text-right">Pedidos</TableHead>
                                    <TableHead className="text-right">Vendas</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {customers.map((customer) => (
                                    <TableRow key={customer.customerId}>
                                        <TableCell>
                                            <Link
                                                href={`/customers/${customer.customerId}`}
                                                className="font-medium hover:underline"
                                            >
                                                {customer.name}
                                            </Link>
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {customer.orders.toLocaleString("pt-BR")}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {formatCurrency(customer.sales)}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
