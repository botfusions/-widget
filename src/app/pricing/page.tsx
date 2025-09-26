export default function PricingPage() {
  return (
    <main className="min-h-screen bg-gray-50 py-16 px-6">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">Pricing Plans</h1>
        <p className="text-gray-600">Choose the plan that’s right for you</p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
        {/* Free Plan */}
        <div className="border rounded-xl p-6 text-center bg-white shadow">
          <h2 className="text-2xl font-semibold mb-2">Free</h2>
          <p className="text-3xl font-bold mb-4">$0</p>
          <ul className="text-gray-600 mb-6">
            <li>✔ Basic Chat Widget</li>
            <li>✔ 100 messages/mo</li>
            <li>✔ Email support</li>
          </ul>
          <a
            href="/login"
            className="px-6 py-3 bg-gray-800 text-white rounded-lg hover:bg-gray-900"
          >
            Get Started
          </a>
        </div>

        {/* Pro Plan */}
        <div className="border-2 border-blue-600 rounded-xl p-6 text-center bg-white shadow-lg">
          <h2 className="text-2xl font-semibold mb-2">Pro</h2>
          <p className="text-3xl font-bold mb-4">$29/mo</p>
          <ul className="text-gray-600 mb-6">
            <li>✔ Everything in Free</li>
            <li>✔ Unlimited messages</li>
            <li>✔ Team collaboration</li>
            <li>✔ Priority support</li>
          </ul>
          <a
            href="/login"
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Get Started
          </a>
        </div>

        {/* Enterprise Plan */}
        <div className="border rounded-xl p-6 text-center bg-white shadow">
          <h2 className="text-2xl font-semibold mb-2">Enterprise</h2>
          <p className="text-3xl font-bold mb-4">Custom</p>
          <ul className="text-gray-600 mb-6">
            <li>✔ Unlimited everything</li>
            <li>✔ Dedicated support</li>
            <li>✔ SLA & custom features</li>
          </ul>
          <a
            href="/login"
            className="px-6 py-3 bg-gray-800 text-white rounded-lg hover:bg-gray-900"
          >
            Contact Us
          </a>
        </div>
      </div>
    </main>
  )
}