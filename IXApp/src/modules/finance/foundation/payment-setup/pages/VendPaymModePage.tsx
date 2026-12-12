import { CustomerPaymentSetupPage } from '../components/CustomerPaymentSetupPage';
/** D365 vendor methods of payment (VendPaymModeTable): same form as the customer one. */
export function VendPaymMode() {
  return <CustomerPaymentSetupPage kind="vendorMethods" />;
}
