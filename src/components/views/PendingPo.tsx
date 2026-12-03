import { CheckCircle } from 'lucide-react';
import Heading from '../element/Heading';
import { useMemo } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { formatDate, formatDateTime } from '@/lib/utils';
import DataTable from '../element/DataTable';
import { useSheets } from '@/context/SheetsContext';
import { Pill } from '../ui/pill';

interface ApprovedPOData {
    date: string;
    plannedDate: string;
    indentNo: string;
    product: string;
    quantity: number;
    rate: number;
    uom: string;
    vendorName: string;
    paymentTerm: string;
    specifications: string;
    firmNameMatch: string;
    poRequired: string;
    poRequiredStatus: 'Yes';
    expectedReqDate: string;
    expectedReqDateRaw: string | null;
    rawTimestamp: number;
}

export default function ApprovedPOs() {
    const { pendingPoRows, pendingPoLoading } = useSheets();
    const approvedTableData = useMemo(() => {
        return pendingPoRows
            .map<ApprovedPOData>((sheet) => {
                let formattedDate = '';
                let formattedPlannedDate = '';

                try {
                    if (sheet.timestamp) {
                        formattedDate = formatDateTime(sheet.timestamp);
                    }
                } catch (error) {
                    console.warn('Invalid timestamp format:', sheet.timestamp);
                }

                // planned5 is set only after Management Approval (actual4); until then fall back
                // to when the previous stage was completed
                const rawPlanned = sheet.planned5 || sheet.actual3 || sheet.planned4 || sheet.planned3;
                try {
                    if (rawPlanned) {
                        formattedPlannedDate = formatDate(rawPlanned);
                    }
                } catch (error) {
                    console.warn('Invalid planned date format:', rawPlanned);
                }

                const rawExpected = sheet.expected_req_date || sheet.delivery_date || null;
                let formattedExpectedDate = '';
                if (rawExpected) {
                    try {
                        formattedExpectedDate = formatDate(new Date(rawExpected));
                    } catch (error) {
                        console.warn('Invalid expected date format:', rawExpected);
                    }
                }

                return {
                    date: formattedDate,
                    plannedDate: formattedPlannedDate,
                    indentNo: sheet.indent_number?.toString() || '',
                    firmNameMatch: sheet.firm_name_match || '',
                    product: sheet.product_name || '',
                    quantity: Number(sheet.pending_po_qty) || Number(sheet.quantity) || 0,
                    rate: Number(sheet.approved_rate) || Number(sheet.rate1) || 0,
                    uom: sheet.uom || '',
                    vendorName: sheet.approved_vendor_name || sheet.vendor_name1 || '',
                    paymentTerm: sheet.approved_payment_term || sheet.payment_term1 || '',
                    specifications: sheet.specifications || '',
                    poRequired: sheet.po_requred?.toString() || '',
                    poRequiredStatus: 'Yes' as const,
                    expectedReqDateRaw: rawExpected,
                    expectedReqDate: formattedExpectedDate,
                    rawTimestamp: sheet.timestamp ? new Date(sheet.timestamp).getTime() : 0,
                };
            })
            .sort((a, b) => b.rawTimestamp - a.rawTimestamp);
    }, [pendingPoRows]);

    // Creating approved PO table columns (same as history but only for "Yes" entries)
    const approvedColumns: ColumnDef<ApprovedPOData>[] = [
        {
            accessorKey: 'date',
            header: 'Timestamp',
            cell: ({ getValue }) => <div className="px-2">{getValue() as string || '-'}</div>
        },
        {
            accessorKey: 'plannedDate',
            header: 'Planned Date',
            cell: ({ getValue }) => {
                const plannedDate = getValue() as string;
                return (
                    <div className="px-2">
                        {plannedDate || '-'}
                    </div>
                );
            }
        },
        {
            accessorKey: 'expectedReqDate',
            header: 'Expected Date',
            cell: ({ getValue }) => <div className="px-2">{getValue() as string || '-'}</div>
        },
        {
            accessorKey: 'indentNo',
            header: 'Indent Number',
            cell: ({ getValue }) => <div className="px-2">{getValue() as string || '-'}</div>
        },
        {
            accessorKey: 'firmNameMatch',
            header: 'Firm Name',
            cell: ({ getValue }) => <div className="px-2">{getValue() as string || '-'}</div>
        },
        {
            accessorKey: 'product',
            header: 'Product',
            cell: ({ getValue }) => (
                <div className="max-w-[120px] break-words whitespace-normal px-1 text-sm">
                    {getValue() as string || '-'}
                </div>
            ),
        },
        {
            accessorKey: 'quantity',
            header: 'Pending PO Qty',
            cell: ({ getValue }) => <div className="px-2">{getValue() as number || 0}</div>
        },
        {
            accessorKey: 'rate',
            header: 'Rate',
            cell: ({ row }) => (
                <div className="px-2">
                    &#8377;{row.original.rate || 0}
                </div>
            ),
        },
        {
            accessorKey: 'uom',
            header: 'UOM',
            cell: ({ getValue }) => <div className="px-2">{getValue() as string || '-'}</div>
        },
        {
            accessorKey: 'vendorName',
            header: 'Vendor Name',
            cell: ({ getValue }) => <div className="px-2">{getValue() as string || '-'}</div>
        },
        {
            accessorKey: 'paymentTerm',
            header: 'Payment Term',
            cell: ({ getValue }) => <div className="px-2">{getValue() as string || '-'}</div>
        },
        {
            accessorKey: 'specifications',
            header: 'Specifications',
            cell: ({ getValue }) => (
                <div className="max-w-[150px] break-words whitespace-normal px-2 text-sm">
                    {getValue() as string || '-'}
                </div>
            ),
        },
        {
            accessorKey: 'poRequiredStatus',
            header: 'PO Required',
            cell: ({ row }) => {
                const status = row.original.poRequiredStatus;
                return (
                    <div className="px-2">
                        <Pill variant="primary">{status}</Pill>
                    </div>
                );
            },
        },
    ];

    return (
        <div>
            <Heading
                heading="Pending POs to be created"
                subtext="View all pending purchase orders"
            >
                <CheckCircle size={50} className="text-green-600" />
            </Heading>

            <DataTable
                data={approvedTableData}
                columns={approvedColumns}
                searchFields={['product', 'vendorName', 'paymentTerm', 'specifications', 'firmNameMatch']}
                dataLoading={pendingPoLoading}
                className="h-[80dvh]"
            />
        </div>
    );
}