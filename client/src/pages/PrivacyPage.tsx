export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Privacy Policy</h1>
        <p className="text-sm text-gray-400 mb-10">Last updated: June 2026</p>

        <div className="prose prose-gray max-w-none space-y-8 text-gray-700 text-sm leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">1. Information We Collect</h2>
            <p>We collect the following information when you use ExamTutor:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong>Account information:</strong> your email address and name when you register</li>
              <li><strong>Course materials:</strong> text and files you upload for AI analysis</li>
              <li><strong>Usage data:</strong> study session progress, question attempts, and exam results</li>
              <li><strong>Payment information:</strong> handled entirely by Paddle — we never see your card details</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">2. How We Use Your Information</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>To provide and personalize the ExamTutor service</li>
              <li>To process your uploaded materials through AI for study content generation</li>
              <li>To track your learning progress and adapt the difficulty of questions</li>
              <li>To send essential account and service emails</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">3. AI Processing</h2>
            <p>Your uploaded course materials are sent to Anthropic's Claude AI for processing. Anthropic's privacy policy applies to this processing. We do not use your materials to train AI models.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">4. Data Storage</h2>
            <p>Your data is stored in Google Firebase (Firestore and Firebase Storage), hosted in the region you selected during setup. Google's privacy and security policies apply to this storage.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">5. Data Sharing</h2>
            <p>We do not sell your personal data. We share data only with the service providers necessary to operate ExamTutor: Firebase (storage), Anthropic (AI processing), and Paddle (payments).</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">6. Your Rights</h2>
            <p>You can delete your account and all associated data at any time. To request data deletion, contact us at <a href="mailto:support@examtutor.app" className="text-brand-600 hover:underline">support@examtutor.app</a>.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">7. Cookies</h2>
            <p>We use only essential cookies required for authentication. We do not use tracking or advertising cookies.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">8. Contact</h2>
            <p>For privacy questions, contact us at <a href="mailto:support@examtutor.app" className="text-brand-600 hover:underline">support@examtutor.app</a>.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
