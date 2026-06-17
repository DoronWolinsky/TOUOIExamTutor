export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Terms of Service</h1>
        <p className="text-sm text-gray-400 mb-10">Last updated: June 2026</p>

        <div className="prose prose-gray max-w-none space-y-8 text-gray-700 text-sm leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">1. Acceptance of Terms</h2>
            <p>By creating an account and using ExamTutor ("the Service"), you agree to be bound by these Terms of Service. If you do not agree, do not use the Service.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">2. Description of Service</h2>
            <p>ExamTutor is an AI-powered exam preparation platform that helps students study by generating personalized study plans, practice questions, and mock exams based on uploaded course materials.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">3. User Accounts</h2>
            <p>You are responsible for maintaining the security of your account and for all activity under your account. You must provide accurate information when registering.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">4. Uploaded Content</h2>
            <p>You retain ownership of all materials you upload. By uploading content, you grant ExamTutor a limited license to process and analyze that content for the purpose of providing the Service. We do not share your uploaded materials with third parties.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">5. Subscriptions and Payments</h2>
            <p>Paid subscriptions are billed monthly. Payments are processed by Paddle, our Merchant of Record. You can cancel your subscription at any time. See our Refund Policy for details on refunds.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">6. Acceptable Use</h2>
            <p>You may not use the Service to violate any laws, infringe on intellectual property rights, or attempt to reverse-engineer or copy the Service. We reserve the right to terminate accounts that violate these terms.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">7. Disclaimers</h2>
            <p>The Service is provided "as is." AI-generated content may contain errors. ExamTutor does not guarantee exam results or academic performance. Always verify important information with your course materials and instructors.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">8. Limitation of Liability</h2>
            <p>To the maximum extent permitted by law, ExamTutor shall not be liable for any indirect, incidental, or consequential damages arising from your use of the Service.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">9. Changes to Terms</h2>
            <p>We may update these terms from time to time. Continued use of the Service after changes constitutes acceptance of the new terms.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">10. Contact</h2>
            <p>Questions about these terms? Contact us at <a href="mailto:support@examtutor.app" className="text-brand-600 hover:underline">support@examtutor.app</a>.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
