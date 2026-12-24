import { getOperationsShell, requireOperationsManager } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";
import NewCategoryForm from "@/components/NewCategoryForm";
import DeleteCategoryButton from "@/components/DeleteCategoryButton";

export default async function AdminCategoriesPage() {
  const shell = getOperationsShell(await requireOperationsManager());

  const categories = await prisma.category.findMany({
    include: { _count: { select: { listings: true } } },
    orderBy: { name: "asc" }
  });

  return (
    <DashboardShell {...shell} activeHref="/dashboard/admin/categories">
      <h1 className="font-display text-xl text-ink-900 mb-1">Categories</h1>
      <p className="text-sm text-ink-500 mb-6">
        Categories used across search, browsing, and listing creation.
      </p>

      <div className="card p-5 max-w-md mb-8">
        <h2 className="font-display text-base text-ink-900 mb-3">Add a category</h2>
        <NewCategoryForm />
      </div>

      <div className="space-y-2 max-w-md">
        {categories.map((category) => (
          <div key={category.id} className="card p-3.5 flex items-center justify-between">
            <div>
              <p className="text-sm text-ink-800">{category.name}</p>
              <p className="text-xs text-ink-400">{category._count.listings} listings</p>
            </div>
            <DeleteCategoryButton categoryId={category.id} disabled={category._count.listings > 0} />
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
