// import { fetchSheet } from '@/lib/fetchers';
import {
    fetchIndentRecords,
    type IndentRecord
} from '@/services/indentService';
import {
    fetchStoreInRecords,
    type StoreInRecord
} from '@/services/storeInService';
import {
    fetchPoMaster,
    fetchPendingPoRows,
} from '@/services/poService';
import {
    fetchTallyEntryRecords,
    type TallyEntryRecord
} from '@/services/tallyEntryService';
import {
    fetchFullkittingRecords,
    type FullkittingRecord
} from '@/services/fullkittingService';
import {
    fetchPayments,
    fetchPaymentHistory
} from '@/services/paymentService';
import {
    fetchIssueRecords,
    type IssueRecord
} from '@/services/issueService';
import { calculatePcReportCounts } from '@/lib/pcReportUtils';
import {
    fetchInventoryRecords
} from '@/services/inventoryService';
import {
    fetchMasterOptions
} from '@/services/masterService';

import type {
    IndentSheet,
    InventorySheet,
    MasterSheet,
    PoMasterSheet,
    ReceivedSheet,
    StoreInSheet,
    IssueSheet,
    TallyEntrySheet,
    PcReportSheet,
    FullkittingSheet,
    PaymentHistory,
} from '@/types';
import type { PaymentsSheet } from '@/types/sheets';

import { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useLocation } from 'react-router-dom';

type PendingPoRows = Awaited<ReturnType<typeof fetchPendingPoRows>>;
const emptyPendingPoRows: PendingPoRows = [];

interface SheetsState {
    updateReceivedSheet: () => void;
    updatePoMasterSheet: () => void;
    updateIndentSheet: () => void;
    updateAll: () => void;

    updateIssueSheet: () => void;
    issueSheet: IssueSheet[];
    issueLoading: boolean;
    sheets: StoreInSheet[];


    pendingPoRows: PendingPoRows;
    pendingPoLoading: boolean;
    indentSheet: IndentSheet[];
    storeInSheet: StoreInSheet[];
    poMasterSheet: PoMasterSheet[];
    receivedSheet: ReceivedSheet[];
    inventorySheet: InventorySheet[];
    pcReportSheet: PcReportSheet[];
    masterSheet: MasterSheet | undefined;

    indentLoading: boolean;
    poMasterLoading: boolean;
    receivedLoading: boolean;
    inventoryLoading: boolean;
    allLoading: boolean;

    updateStoreInSheet: () => void;
    storeInLoading: boolean;

    tallyEntrySheet: TallyEntrySheet[];
    tallyEntryLoading: boolean;
    updateTallyEntrySheet: () => void;

    updatePcReportSheet: () => void;

    fullkittingSheet: FullkittingSheet[];
    fullkittingLoading: boolean;
    updateFullkittingSheet: () => void;

    // ✅ ADD PAYMENT HISTORY HERE
    paymentHistorySheet: PaymentHistory[];
    paymentHistoryLoading: boolean;
    updatePaymentHistorySheet: () => void;
    paymentsSheet: PaymentsSheet[];
    paymentsLoading: boolean;
    updatePaymentsSheet: () => void;
}

const SheetsContext = createContext<SheetsState | null>(null);

export const SheetsProvider = ({ children }: { children: React.ReactNode }) => {
    const { user } = useAuth();
    const { pathname } = useLocation();
    const pendingPoFirm = user?.pendingPo === true || String(user?.pendingPo) === 'true'
        ? user.firmNameMatch
        : undefined;
    const onPendingPoPage = pathname === '/pending-poss';
    const [pendingPoRefresh, setPendingPoRefresh] = useState(0);
    const [pendingPoData, setPendingPoData] = useState<{ firm: string; rows: PendingPoRows }>();
    const [pendingPoLoading, setPendingPoLoading] = useState(false);

    useEffect(() => {
        if (pendingPoFirm === undefined) return;

        let cancelled = false;
        setPendingPoLoading(true);
        fetchPendingPoRows(pendingPoFirm)
            .then(rows => {
                if (!cancelled) setPendingPoData({ firm: pendingPoFirm, rows });
            })
            .catch(error => {
                if (cancelled) return;
                console.error('Error fetching pending POs:', error);
                if (onPendingPoPage) toast.error('Failed to fetch pending POs');
            })
            .finally(() => {
                if (!cancelled) setPendingPoLoading(false);
            });

        return () => { cancelled = true; };
    }, [pendingPoFirm, onPendingPoPage, pendingPoRefresh]);

    const pendingPoRows = pendingPoData && pendingPoData.firm === pendingPoFirm
        ? pendingPoData.rows
        : emptyPendingPoRows;
    const [indentSheet, setIndentSheet] = useState<IndentSheet[]>([]);
    const [storeSheet, setStoreInSheet] = useState<StoreInSheet[]>([]);
    const [receivedSheet, setReceivedSheet] = useState<ReceivedSheet[]>([]);
    const [poMasterSheet, setPoMasterSheet] = useState<PoMasterSheet[]>([]);
    const [inventorySheet, setInventorySheet] = useState<InventorySheet[]>([]);
    const [masterSheet, setMasterSheet] = useState<MasterSheet>();

    const [tallyEntrySheet, setTallyEntrySheet] = useState<TallyEntrySheet[]>([]);
    const [fullkittingSheet, setFullkittingSheet] = useState<FullkittingSheet[]>([]);
    const [fullkittingLoading, setFullkittingLoading] = useState(true);

    const [tallyEntryLoading, setTallyEntryLoading] = useState(true);

    const [issueSheet, setIssueSheet] = useState<IssueSheet[]>([]);
    const [issueLoading, setIssueLoading] = useState(true);

    const [indentLoading, setIndentLoading] = useState(true);
    const [poMasterLoading, setPoMasterLoading] = useState(true);
    const [receivedLoading, setReceivedLoading] = useState(true);
    const [inventoryLoading, setInventoryLoading] = useState(true);
    const [allLoading, setAllLoading] = useState(true);

    const [storeInLoading, setStoreInLoading] = useState(true);
    const [paymentsSheet, setPaymentsSheet] = useState<PaymentsSheet[]>([]);
    const [paymentsLoading, setPaymentsLoading] = useState(true);


    // ✅ ADD PAYMENT HISTORY STATE
    const [paymentHistorySheet, setPaymentHistorySheet] = useState<PaymentHistory[]>([]);
    const [paymentHistoryLoading, setPaymentHistoryLoading] = useState(true);

    // Row count of payment_history table (Make Payment page's History tab)
    const [makePaymentHistoryCount, setMakePaymentHistoryCount] = useState(0);

    const pcReportSheet = useMemo(() => {
        return calculatePcReportCounts(
            indentSheet,
            storeSheet,
            issueSheet,
            fullkittingSheet,
            tallyEntrySheet,
            paymentsSheet,
            poMasterSheet,
            makePaymentHistoryCount
        );
    }, [indentSheet, storeSheet, issueSheet, fullkittingSheet, tallyEntrySheet, paymentsSheet, poMasterSheet, makePaymentHistoryCount]);

    const sheets = storeSheet;

    function applyStoreInRecords(res: StoreInRecord[]) {
        const mapped = res.map((r: any) => ({
            ...r,
            // Ensure compatibility with naming conventions used in UI
            vendorType: r.vendor_type || '',
            billStatus: r.billStatus || '',
        }));
        setStoreInSheet(mapped as unknown as StoreInSheet[]);
    }

    function applyReceivedRecords(res: StoreInRecord[]) {
        const mapped = res.filter(r => r.actual6 !== '').map((r) => ({
            timestamp: r.timestamp,
            indentNumber: r.indentNo,
            poDate: r.poDate,
            poNumber: r.poNumber,
            vendor: r.vendorName,
            receivedStatus: r.receivingStatus,
            receivedQuantity: r.receivedQuantity,
            uom: r.uom,
            photoOfProduct: r.photoOfProduct,
            billStatus: r.billStatus,
            billNumber: r.billNo,
            billAmount: r.billAmount,
            photoOfBill: r.photoOfBill,
            actual6: r.actual6,
        }));
        setReceivedSheet(mapped as unknown as ReceivedSheet[]);
    }

    async function refreshStoreInData(updateReceived = false) {
        setStoreInLoading(true);
        if (updateReceived) setReceivedLoading(true);
        try {
            const res = await fetchStoreInRecords();
            applyStoreInRecords(res);
            if (updateReceived) applyReceivedRecords(res);
        } catch (error) {
            console.error('Error fetching STORE IN from Supabase:', error);
        } finally {
            setStoreInLoading(false);
            if (updateReceived) setReceivedLoading(false);
        }
    }

    function updateStoreInSheet() {
        void refreshStoreInData();
    }

    function updateIssueSheet() {
        setIssueLoading(true);
        return fetchIssueRecords()
            .then((res) => {
                const mapped = res.map(r => ({
                    issueNo: r.issue_no,
                    issueTo: r.issue_to,
                    uom: r.uom,
                    productName: r.product_name,
                    quantity: r.quantity,
                    department: r.department,
                    groupHead: r.group_head,
                    planned1: r.planned1,
                    actual1: r.actual1,
                    location: r.location,
                    status: r.status,
                    givenQty: r.given_qty,
                    firmNameMatch: r.firm_name_match,
                }));
                setIssueSheet(mapped as unknown as IssueSheet[]);
            })
            .catch((error) => {
                console.error('Error fetching ISSUE from Supabase:', error);
            })
            .finally(() => setIssueLoading(false));
    }

    /*
     * Kept as a separate public refresh for pages that only need RECEIVED.
     * updateAll() uses refreshStoreInData(true) so STORE IN is fetched once
     * and the same response populates both STORE IN and RECEIVED.
     */
    function updateReceivedSheet() {
        void refreshStoreInData(true);
    }

    function updateIndentSheet() {
        setIndentLoading(true);
        fetchIndentRecords()
            .then((res) => {
                const mapped = res.map(r => ({
                    indentNumber: r.indent_number,

                    // Fix Counting Badge problem
                    approvalFields: r.approvalFields,

                    indenterName: r.indenter_name,
                    department: r.department,
                    productName: r.product_name,
                    quantity: r.quantity,
                    uom: r.uom,
                    attachment: r.attachment,
                    specifications: r.specifications,
                    areaOfUse: r.area_of_use,
                    vendorType: r.vendor_type,
                    indentStatus: r.indent_status,
                    indentType: r.indent_type,
                    planned1: r.planned1,
                    actual1: r.actual1,
                    firmNameMatch: r.firm_name_match,
                    approvedQuantity: r.approved_quantity,
                    receivedQuantity: Number(r.received_quantity) || 0,
                    rawPendingPoQty: Number(r.pending_po_qty) || 0,
                    rawPoQty: Number(r.po_qty) || 0,
                    poRequredDb: r.po_requred || '',
                    noDay: r.no_day,
                    vendorName1: r.vendor_name1,
                    vendorName2: r.vendor_name2,
                    vendorName3: r.vendor_name3,
                    rate1: r.rate1,
                    rate2: r.rate2,
                    rate3: r.rate3,
                    paymentTerm1: r.payment_term1,
                    approvedRate: r.approved_rate,
                    approvedPaymentTerm: r.approved_payment_term,
                    expectedReqDate: r.expected_req_date,
                    deliveryDate: r.delivery_date,
                    timestamp: r.timestamp,
                    planned2: r.planned2,
                    actual2: r.actual2,
                    planned3: r.planned3,
                    actual3: r.actual3,
                    approvedVendorName: r.approved_vendor_name || '',
                    vendorName: r.vendor_name || '',
                    planned4: r.planned4,
                    actual4: r.actual4,
                    poNumber: r.po_number,
                    planned5: r.planned5,
                    actual5: r.actual5,
                    status: r.status || r.indent_status || 'Pending',
                    poRequred: r.po_number ? 'Yes' : (r.actual4 ? 'Yes' : ''), // Helper for notification logic
                    liftingStatus: r.lifting_status || 'Pending',
                    poQty: r.po_qty || 0,
                    pendingPoQty: (r.approved_quantity || 0) - (Number(r.po_qty) || 0),
                    pendingLiftQty: (r.approved_quantity || 0) - (Number(r.received_quantity) || 0),
                    vendor1_rank: r.vendor1_rank,
                    vendor2_rank: r.vendor2_rank,
                    vendor3_rank: r.vendor3_rank,
                }));
                setIndentSheet(mapped as unknown as IndentSheet[]);
                setIndentLoading(false);
            })
            .catch((error) => {
                console.error('Error fetching INDENT from Supabase:', error);
                setIndentLoading(false);
            });
    }

    function updatePoMasterSheet() {
        setPoMasterLoading(true);
        fetchPoMaster()
            .then((res) => {
                setPoMasterSheet(res as unknown as PoMasterSheet[]);
                setPoMasterLoading(false);
            })
            .catch((error) => {
                console.error('Error fetching PO MASTER from Supabase:', error);
                setPoMasterLoading(false);
            });
    }

    function updateInventorySheet() {
        setInventoryLoading(true);
        fetchInventoryRecords()
            .then((res) => {
                setInventorySheet(res as unknown as InventorySheet[]);
                setInventoryLoading(false);
            })
            .catch((error) => {
                console.error('Error fetching INVENTORY from Supabase:', error);
                setInventoryLoading(false);
            });
    }

    function updateMasterSheet() {
        fetchMasterOptions()
            .then((res) => {
                setMasterSheet(res as unknown as MasterSheet);
            })
            .catch((error) => {
                console.error('Error fetching MASTER from Supabase:', error);
            });
    }

    function updateFullkittingSheet() {
        setFullkittingLoading(true);
        fetchFullkittingRecords()
            .then((res) => {
                const mapped = res.map(r => ({
                    ...r,
                    vehicleNo: r.vehicalNo, // Matching naming variants
                }));
                setFullkittingSheet(mapped as unknown as FullkittingSheet[]);
                setFullkittingLoading(false);
            })
            .catch((error) => {
                console.error('Error fetching Fullkitting from Supabase:', error);
                setFullkittingLoading(false);
            });
    }

    function updatePaymentsSheet() {
        setPaymentsLoading(true);
        fetchPayments()
            .then((res) => {
                setPaymentsSheet(res as unknown as PaymentsSheet[]);
                setPaymentsLoading(false);
            })
            .catch((error) => {
                console.error('Error fetching PAYMENTS from Supabase:', error);
                setPaymentsLoading(false);
            });
    }

    function updatePaymentHistorySheet() {
        setPaymentHistoryLoading(true);
        supabase
            .from('payment_history')
            .select('id', { count: 'exact', head: true })
            .then(({ count, error }) => {
                if (!error) setMakePaymentHistoryCount(count || 0);
            });
        fetchPaymentHistory()
            .then((res) => {
                setPaymentHistorySheet(res as unknown as PaymentHistory[]);
                setPaymentHistoryLoading(false);
            })
            .catch((error) => {
                console.error('Error fetching PAYMENT HISTORY from Supabase:', error);
                setPaymentHistoryLoading(false);
            });
    }

    function updateAll() {
        setAllLoading(true);
        setPendingPoRefresh(refresh => refresh + 1);
        updateMasterSheet();
        // Fetch store_in once per cycle; use the same response for both views.
        void refreshStoreInData(true);
        updateIndentSheet();
        updatePoMasterSheet();
        updateInventorySheet();

        updateIssueSheet();
        updateTallyEntrySheet();
        updatePcReportSheet();
        updateFullkittingSheet();

        updatePaymentHistorySheet();
        updatePaymentsSheet();

        setAllLoading(false);
    }

    useEffect(() => {
        try {
            updateAll();
            toast.success('Fetched all the data');

            // ✅ AUTO-REFRESH EVERY 30 SECONDS
            const intervalId = setInterval(() => {
                if (document.visibilityState !== 'visible') return;
                console.log('🔄 Auto-refreshing data...');
                updateAll();
            }, 120000); // 2 minutes

            return () => clearInterval(intervalId);
        } catch (e) {
            toast.error('Something went wrong while fetching data');
        } finally {
        }
    }, []);

    useEffect(() => {
        const refreshWhenVisible = () => {
            if (document.visibilityState === 'visible') updateAll();
        };
        document.addEventListener('visibilitychange', refreshWhenVisible);
        return () => document.removeEventListener('visibilitychange', refreshWhenVisible);
    }, []);

    function updateTallyEntrySheet() {
        setTallyEntryLoading(true);
        console.log('🔄 Fetching Tally Entry records...');
        fetchTallyEntryRecords()
            .then((res) => {
                console.log(`✅ Received ${res.length} Tally Entry records`);
                const mapped = res.map(r => ({
                    timestamp: r.timestamp,
                    indentNo: r.indentNumber,
                    purchaseDate: r.materialInDate,
                    indentDate: r.timestamp,
                    indentNumber: r.indentNumber,
                    liftNumber: r.liftNumber,
                    poNumber: r.poNumber,
                    materialInDate: r.materialInDate,
                    productName: r.productName,
                    billNo: r.billNo,
                    qty: r.qty,
                    partyName: r.partyName,
                    billAmt: r.billAmt,
                    billImage: r.billImage,
                    billReceivedLater: r.billReceivedLater,
                    location: r.location,
                    typeOfBills: r.typeOfBills,
                    productImage: r.productImage,
                    area: r.area,
                    indentedFor: r.indentedFor,
                    approvedPartyName: r.approvedPartyName,
                    rate: r.rate,
                    indentQty: r.indentQty,
                    totalRate: r.totalRate,
                    planned1: r.planned1,
                    actual1: r.actual1,
                    delay1: r.delay1,
                    status1: r.status1,
                    remarks1: r.remarks1,
                    planned2: r.planned2,
                    actual2: r.actual2,
                    delay2: r.delay2,
                    status2: r.status2,
                    remarks2: r.remarks2,
                    planned3: r.planned3,
                    actual3: r.actual3,
                    delay3: r.delay3,
                    status3: r.status3,
                    remarks3: r.remarks3,
                    planned4: r.planned4,
                    actual4: r.actual4,
                    delay4: r.delay4,
                    status4: r.status4,
                    remarks4: r.remarks4,
                    planned5: r.planned5,
                    actual5: r.actual5,
                    status5: r.status5,
                    firmNameMatch: r.firmNameMatch,
                    id: r.id,
                    // Additional fields from join
                    damageOrder: r.damageOrder,
                    quantityAsPerBill: r.quantityAsPerBill,
                    priceAsPerPoCheck: r.priceAsPerPoCheck,
                    hodStatus: r.hodStatus,
                    hodRemark: r.hodRemark,
                    receivingStatus: r.receivingStatus,
                    receivedQuantity: r.receivedQuantity,
                }));
                setTallyEntrySheet(mapped as unknown as TallyEntrySheet[]);
                setTallyEntryLoading(false);
            })
            .catch((error) => {
                console.error('Error fetching TALLY ENTRY from Supabase:', error);
                setTallyEntryLoading(false);
            });
    }

    function updatePcReportSheet() {
        // Now calculated dynamically via useMemo
    }

    return (
        <SheetsContext.Provider
            value={{
                pendingPoRows,
                pendingPoLoading,
                updateIndentSheet,
                updatePoMasterSheet,
                updateReceivedSheet,
                updateAll,
                indentSheet,
                sheets,
                poMasterSheet,
                inventorySheet,
                receivedSheet,
                indentLoading,
                masterSheet,
                poMasterLoading,
                receivedLoading,
                inventoryLoading,
                allLoading,
                storeInSheet: storeSheet,

                updateIssueSheet,
                issueSheet,
                issueLoading,

                updateStoreInSheet,
                storeInLoading,

                tallyEntrySheet,
                tallyEntryLoading,
                updateTallyEntrySheet,

                pcReportSheet,
                updatePcReportSheet,

                fullkittingSheet,
                fullkittingLoading,
                updateFullkittingSheet,

                // ✅ ADD PAYMENT HISTORY TO CONTEXT VALUE
                paymentHistorySheet,
                paymentHistoryLoading,
                updatePaymentHistorySheet,
                paymentsSheet,
                paymentsLoading,
                updatePaymentsSheet,
            }}
        >
            {children}
        </SheetsContext.Provider>
    );
};

export const useSheets = () => useContext(SheetsContext)!;
