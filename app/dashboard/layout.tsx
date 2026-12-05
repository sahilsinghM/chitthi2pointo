import Link from "next/link";
import { redirect } from "next/navigation";
import PublicationSelector from "../components/PublicationSelector";
import SignOutButton from "../components/SignOutButton";
import { getCurrentUser } from "../../lib/auth";

const navigation = [
  { name: "Overview", href: "/dashboard" },
  { name: "Posts", href: "/dashboard/posts" },
  { name: "Sources", href: "/dashboard/sources" },
  { name: "Subscribers", href: "/dashboard/subscribers" },
  { name: "Settings", href: "/dashboard/settings" }
];

export default async function DashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-6">
            <Link className="text-lg font-semibold text-slate-900" href="/dashboard">
              Chitthi
            </Link>
            <PublicationSelector />
          </div>
          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden truncate text-sm text-slate-500 sm:inline">
              {user.email}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
        <aside className="w-full shrink-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:w-56">
          <nav className="space-y-2">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {item.name}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
