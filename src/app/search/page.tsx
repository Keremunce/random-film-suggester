import { redirect } from "next/navigation";

type SearchPageProps = {
  searchParams: Promise<{ q?: string | string[] }>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim();
  if (query) {
    redirect(`/explore?q=${encodeURIComponent(query)}`);
  }
  redirect("/explore");
}
