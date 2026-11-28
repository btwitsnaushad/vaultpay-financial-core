
import { useNavigate } from "react-router-dom";
import { CheckCircle2, AlertCircle } from "lucide-react";

// Stripe payment result page
function PaymentResult({ success = false }) {
  const navigate = useNavigate();

  return (
    <main className="payment-result">
      <div className="result-icon">
        {success ? (
          <CheckCircle2 size={36} />
        ) : (
          <AlertCircle size={36} />
        )}
      </div>

      <span className="eyebrow">
        VAULTPAY PAYMENT
      </span>

      <h1>
        {success ? "Payment submitted" : "Payment cancelled"}
      </h1>

      <p>
        {success
          ? "Your payment is being confirmed. The invoice status will update after Stripe verifies the payment."
          : "Your payment was cancelled. You can return to your invoices and try again."}
      </p>

      <button
        type="button"
        className="primary-button"
        onClick={() => navigate("/dashboard")}
      >
        Return to dashboard
      </button>
    </main>
  );
}

export default PaymentResult;
