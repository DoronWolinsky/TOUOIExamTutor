export default function RefundPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Refund Policy</h1>
        <p className="text-sm text-gray-400 mb-10">Last updated: June 2026</p>

        <div className="prose prose-gray max-w-none space-y-8 text-gray-700 text-sm leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Cancellation</h2>
            <p>You can cancel your ExamTutor Pro subscription at any time from your account settings. Cancellation takes effect at the end of your current billing period — you keep full access until then.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Refunds</h2>
            <p>We offer a <strong>7-day money-back guarantee</strong> for new subscriptions. If you are not satisfied within the first 7 days of your paid subscription, contact us at <a href="mailto:support@examtutor.app" className="text-brand-600 hover:underline">support@examtutor.app</a> and we will issue a full refund.</p>
            <p className="mt-3">After 7 days, payments are non-refundable. Partial-month refunds are not issued when cancelling mid-cycle.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Payment Processing</h2>
            <p>All payments are processed by Paddle, our Merchant of Record. Paddle may also handle refund requests directly in accordance with their buyer protections policy.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Contact</h2>
            <p>To request a refund or ask questions, email us at <a href="mailto:support@examtutor.app" className="text-brand-600 hover:underline">support@examtutor.app</a>.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
