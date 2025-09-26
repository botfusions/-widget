export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-gray-900">
      {/* Hero Section */}
      <section className="text-center py-20">
        <h1 className="text-5xl font-bold mb-4">
          Grow your business with <span className="text-blue-600">My SaaS</span>
        </h1>
        <p className="text-lg text-gray-600 mb-8">
          An embeddable chat widget powered by n8n — customize and integrate in minutes.
        </p>
        <div className="space-x-4">
          <a
            href="/pricing"
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            View Pricing
          </a>
          <a
            href="/login"
            className="px-6 py-3 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50"
          >
            Sign In
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-20 text-sm text-gray-500">
        © 2024 My SaaS. All rights reserved.
      </footer>
    </main>
  )
}