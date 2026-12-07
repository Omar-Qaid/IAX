using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using IAX.IXApi.Shared.Domain.Entities;
using IAX.IXApi.Modules.Finance.Common;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable
{
    /// <summary>Accounts Receivable pricing and customer parameters mapped to the existing AX CustParameters table.</summary>
    [Table("CustParameters")]
    public class CustParameters : Entity<long>
    {
        public int Key { get; set; } = 0;

        // Customer Defaults & Credit Rules
        [StringLength(10)]
        public string PostingProfile { get; set; } = string.Empty;

        [StringLength(10)]
        public string PrepaymentPostingProfile { get; set; } = string.Empty;

        public NoYes TaxOnPrepayment { get; set; }

        /// <summary>D365 MandatoryTaxGroup: a customer invoice line must carry a sales tax group.</summary>
        public NoYes MandatoryTaxGroup { get; set; }

        /// <summary>
        /// D365 AutoSettle: a payment settles the customer's open transactions when it is posted. Yes
        /// is the stored default here because payments settled automatically before this field existed.
        /// </summary>
        public NoYes AutoSettle { get; set; } = NoYes.Yes;

        /// <summary>
        /// D365 PostPackingSlip ("Post packing slip in ledger", Updates tab): when No, a packing slip
        /// updates inventory physically but posts no physical revenue entries, whatever the item model
        /// group says. Yes keeps the behaviour from before this field existed.
        /// </summary>
        public NoYes PostPackingSlip { get; set; } = NoYes.Yes;

        /// <summary>D365 MinRefund: the smallest customer credit balance the reimbursement transfers.</summary>
        [Column(TypeName = "decimal(32, 6)")]
        public decimal MinRefund { get; set; }

        /// <summary>D365 ReturnOrdersReasonReq: a return order must carry a return reason code.</summary>
        public NoYes ReturnOrdersReasonReq { get; set; }
        /// <summary>D365 CancelPaymentReasonReq / TransReversalReasonReq / CreditNoteReasonReq: need
        /// ReasonTableRef to store the reason; refused as Yes until it exists.</summary>
        public NoYes CancelPaymentReasonReq { get; set; }
        public NoYes TransReversalReasonReq { get; set; }
        public NoYes CreditNoteReasonReq { get; set; }

        [Column(TypeName = "decimal(32, 6)")]
        public decimal CreditLimit { get; set; }

        /// <summary>D365 CreditMaxCheck (Credit limit management).</summary>
        public TypeOfCreditmaxCheck CreditMaxCheck { get; set; }
        /// <summary>D365 CreditLimitCheckSales: check the credit limit when sales order documents post.
        /// Yes by default: sales orders were checked before this field existed.</summary>
        public NoYes CreditLimitCheckSales { get; set; } = NoYes.Yes;
        /// <summary>D365 CreditLimitCheckFreeInvoice: check the credit limit when a free text invoice posts.</summary>
        public NoYes CreditLimitCheckFreeInvoice { get; set; }
        /// <summary>D365 CreditError: Yes refuses a posting over the limit; No only warns.</summary>
        public NoYes CreditError { get; set; } = NoYes.Yes;
        /// <summary>D365 CreditLineError: what an order line over the limit does.</summary>
        public CreditLineErrorType CreditLineError { get; set; } = CreditLineErrorType.Warning;

        [StringLength(10)]
        public string PaymTermId { get; set; } = string.Empty;

        [StringLength(10)]
        public string PaymMode { get; set; } = string.Empty;

        [StringLength(10)]
        public string DlvMode { get; set; } = string.Empty;

        [StringLength(10)]
        public string DlvReasonId { get; set; } = string.Empty;

        [StringLength(3)]
        public string CurrencyCode { get; set; } = string.Empty;

        // Trade Agreement & Pricing Parameters
        public NoYes PriceDiscSearchPrice { get; set; } = NoYes.Yes;

        public NoYes PriceDiscSearchLineDisc { get; set; } = NoYes.Yes;

        public NoYes PriceDiscSearchMultilineDisc { get; set; } = NoYes.Yes;

        public NoYes PriceDiscSearchTotalDisc { get; set; } = NoYes.Yes;

        public NoYes PriceDiscMandatory { get; set; } = NoYes.No;

        [StringLength(10)]
        public string PriceDiscJournalNamePrice { get; set; } = string.Empty;

        [StringLength(10)]
        public string PriceDiscJournalNameLineDisc { get; set; } = string.Empty;

        [StringLength(10)]
        public string PriceDiscJournalNameMultilineDisc { get; set; } = string.Empty;

        [StringLength(10)]
        public string PriceDiscJournalNameTotalDisc { get; set; } = string.Empty;

        // Sales Order & Invoicing Defaults
        public int SalesOrderType { get; set; }

        public int Reservation { get; set; }

        [StringLength(10)]
        public string TaxGroup { get; set; } = string.Empty;

        [StringLength(10)]
        public string InvoiceJournalName { get; set; } = string.Empty;

        [StringLength(10)]
        public string PackingSlipJournalName { get; set; } = string.Empty;

        [StringLength(10)]
        public string CustNumSeqGroup { get; set; } = string.Empty;

        public long Partition { get; set; }
    }
}
