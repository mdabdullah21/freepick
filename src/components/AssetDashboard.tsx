"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

type Asset = {
  _id: string;
  title: string;
  tags: string[];
  category: string;
  source?: string;
  licenseInfo?: string;
  fileUrl: string;
  fileName: string;
  mimeType: string;
  size: number;
  isFavorite: boolean;
  createdAt: string;
};

type User = {
  name: string;
  email: string;
};

export default function AssetDashboard() {
  const router = useRouter();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [tag, setTag] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [uploadCategory, setUploadCategory] = useState("");
  const [tags, setTags] = useState("");
  const [source, setSource] = useState("");
  const [licenseInfo, setLicenseInfo] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [darkMode, setDarkMode] = useState(false);

  const categories = useMemo(
    () => Array.from(new Set(assets.map((asset) => asset.category))).filter(Boolean),
    [assets]
  );

  useEffect(() => {
    const storedTheme = localStorage.getItem("theme");
    if (storedTheme === "dark") {
      document.documentElement.classList.add("dark");
      setDarkMode(true);
    }
  }, []);

  useEffect(() => {
    loadSessionAndAssets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category, tag, favoritesOnly]);

  async function loadSessionAndAssets() {
    const meResponse = await fetch("/api/auth/me");
    if (!meResponse.ok) {
      router.push("/login");
      return;
    }
    const meData = await meResponse.json();
    setUser(meData.user);

    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    if (tag) params.set("tag", tag);
    if (favoritesOnly) params.set("favorites", "true");

    setLoading(true);
    const response = await fetch(`/api/assets?${params.toString()}`);
    const data = await response.json();
    setAssets(data.assets ?? []);
    setLoading(false);
  }

  async function onUpload(event: FormEvent) {
    event.preventDefault();
    if (!file || !title.trim()) {
      setUploadError("Title and file are required.");
      return;
    }

    setUploadError("");
    const formData = new FormData();
    formData.set("title", title);
    formData.set("category", uploadCategory);
    formData.set("tags", tags);
    formData.set("source", source);
    formData.set("licenseInfo", licenseInfo);
    formData.set("file", file);

    const response = await fetch("/api/assets", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const data = await response.json();
      setUploadError(data.error ?? "Upload failed.");
      return;
    }

    setTitle("");
    setUploadCategory("");
    setTags("");
    setSource("");
    setLicenseInfo("");
    setFile(null);
    await loadSessionAndAssets();
  }

  async function toggleFavorite(asset: Asset) {
    await fetch(`/api/assets/${asset._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFavorite: !asset.isFavorite }),
    });
    await loadSessionAndAssets();
  }

  async function removeAsset(id: string) {
    await fetch(`/api/assets/${id}`, { method: "DELETE" });
    await loadSessionAndAssets();
  }

  async function downloadAsset(id: string) {
    const response = await fetch(`/api/assets/download/${id}`);
    const data = await response.json();
    if (response.ok && data.url) {
      window.open(data.url, "_blank");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  function toggleTheme() {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    if (nextDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-4 py-6 sm:px-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Asset Manager</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            {user ? `Signed in as ${user.name} (${user.email})` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded border px-3 py-2" onClick={toggleTheme} type="button">
            {darkMode ? "Light" : "Dark"} mode
          </button>
          <button
            className="rounded bg-black px-3 py-2 text-white dark:bg-white dark:text-black"
            onClick={logout}
            type="button"
          >
            Logout
          </button>
        </div>
      </header>

      <section className="mb-6 rounded-xl border p-4">
        <h2 className="mb-3 text-lg font-semibold">Upload asset</h2>
        <form onSubmit={onUpload} className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          <input
            className="rounded border px-3 py-2"
            placeholder="Title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
          <input
            className="rounded border px-3 py-2"
            placeholder="Category (e.g. ui-kit)"
            value={uploadCategory}
            onChange={(event) => setUploadCategory(event.target.value)}
          />
          <input
            className="rounded border px-3 py-2"
            placeholder="Tags (comma separated)"
            value={tags}
            onChange={(event) => setTags(event.target.value)}
          />
          <input
            className="rounded border px-3 py-2"
            placeholder="Source URL or origin"
            value={source}
            onChange={(event) => setSource(event.target.value)}
          />
          <input
            className="rounded border px-3 py-2"
            placeholder="License info"
            value={licenseInfo}
            onChange={(event) => setLicenseInfo(event.target.value)}
          />
          <input
            className="rounded border px-3 py-2"
            type="file"
            accept="image/*,video/*"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            required
          />
          <button
            className="rounded bg-blue-600 px-3 py-2 text-white hover:bg-blue-700 md:col-span-2 lg:col-span-3"
            type="submit"
          >
            Upload
          </button>
          {uploadError ? (
            <p className="text-sm text-red-500 md:col-span-2 lg:col-span-3">{uploadError}</p>
          ) : null}
        </form>
      </section>

      <section className="mb-4 rounded-xl border p-4">
        <h2 className="mb-3 text-lg font-semibold">Search & filters</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <input
            className="rounded border px-3 py-2"
            placeholder="Search title/tags/source"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <input
            className="rounded border px-3 py-2"
            placeholder="Filter by tag"
            value={tag}
            onChange={(event) => setTag(event.target.value)}
          />
          <select
            className="rounded border px-3 py-2"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 rounded border px-3 py-2">
            <input
              type="checkbox"
              checked={favoritesOnly}
              onChange={(event) => setFavoritesOnly(event.target.checked)}
            />
            Favorites only
          </label>
        </div>
      </section>

      {loading ? (
        <p>Loading assets...</p>
      ) : (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {assets.map((asset) => (
            <article key={asset._id} className="overflow-hidden rounded-xl border">
              <div className="relative h-48 bg-zinc-100 dark:bg-zinc-900">
                {asset.mimeType.startsWith("video/") ? (
                  <video src={asset.fileUrl} className="h-full w-full object-cover" controls />
                ) : (
                  <Image
                    src={asset.fileUrl}
                    alt={asset.title}
                    className="h-full w-full object-cover"
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    unoptimized
                  />
                )}
              </div>
              <div className="space-y-2 p-4">
                <h3 className="font-semibold">{asset.title}</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">{asset.category}</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {asset.source || "Unknown source"}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {asset.licenseInfo || "No license info"}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {new Date(asset.createdAt).toLocaleDateString()}
                </p>
                <div className="flex flex-wrap gap-1">
                  {asset.tags.map((item) => (
                    <span
                      key={item}
                      className="rounded bg-zinc-100 px-2 py-1 text-xs dark:bg-zinc-800"
                    >
                      #{item}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    className="rounded border px-2 py-1 text-sm"
                    type="button"
                    onClick={() => toggleFavorite(asset)}
                  >
                    {asset.isFavorite ? "Unfavorite" : "Favorite"}
                  </button>
                  <button
                    className="rounded border px-2 py-1 text-sm"
                    type="button"
                    onClick={() => downloadAsset(asset._id)}
                  >
                    Download
                  </button>
                  <button
                    className="rounded border px-2 py-1 text-sm text-red-600"
                    type="button"
                    onClick={() => removeAsset(asset._id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
          {!assets.length ? <p className="text-sm text-zinc-500">No assets found.</p> : null}
        </section>
      )}
    </main>
  );
}
