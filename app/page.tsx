import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <Link href="/prototype/dashboard" className="px-6 py-3 bg-blue-600 rounded-lg hover:bg-blue-500 font-semibold">
        Open Dashboard Prototype →
      </Link>
    </main>
  );
}
