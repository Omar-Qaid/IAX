using System.ComponentModel.DataAnnotations;
using IAX.IXApi.Modules.Finance.Common;
using IAX.IXApi.Shared.Application.Contracts;

namespace IAX.IXApi.Modules.Finance.AccountsReceivable
{
    public class CustParametersDto : EntityDto<long>
    {
        public int Key { get; set; }

        // Customer Defaults & Credit Rules
        [StringLength(10)]
        public string PostingProfile { get; set; } = string.Empty;

        [StringLength(10)]
        public string PrepaymentPostingProfile { get; set; } = string.Empty;

        public NoYes TaxOnPrepayment { get; set; }
        public NoYes MandatoryTaxGroup { get; set; }
        public NoYes AutoSettle { get; set; } = NoYes.Yes;
        public NoYes PostPackingSlip { get; set; } = NoYes.Yes;
        public decimal MinRefund { get; set; }
        public NoYes ReturnOrdersReasonReq { get; set; }
        public NoYes CancelPaymentReasonReq { get; set; }
        public NoYes TransReversalReasonReq { get; set; }
        public NoYes CreditNoteReasonReq { get; set; }

        public decimal CreditLimit { get; set; }

        public TypeOfCreditmaxCheck CreditMaxCheck { get; set; }
        public NoYes CreditLimitCheckSales { get; set; } = NoYes.Yes;
        public NoYes CreditLimitCheckFreeInvoice { get; set; }
        public NoYes CreditError { get; set; } = NoYes.Yes;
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
        public NoYes PriceDiscSearchPrice { get; set; }

        public NoYes PriceDiscSearchLineDisc { get; set; }

        public NoYes PriceDiscSearchMultilineDisc { get; set; }

        public NoYes PriceDiscSearchTotalDisc { get; set; }

        public NoYes PriceDiscMandatory { get; set; }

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
