import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/terms-of-service")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Lightpress" },
      {
        name: "description",
        content:
          "The simple terms for using Lightpress, the free browser-based batch image compression tool.",
      },
      { property: "og:title", content: "Terms of Service — Lightpress" },
      {
        property: "og:description",
        content: "Free to use, no accounts, no warranty. Read the terms for Lightpress.",
      },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-4xl font-bold">Terms of Service</h1>
      <div className="mt-6 space-y-4 text-muted-foreground">
        <h2 className="pt-2 text-xl font-semibold text-foreground">Use of the service</h2>
        <p>
          Lightpress is provided free of charge for personal and commercial use. You are
          responsible for owning the rights to any image you compress.
        </p>
        <h2 className="pt-4 text-xl font-semibold text-foreground">No warranty</h2>
        <p>
          The tool is provided "as is" without warranty of any kind. Because compression is lossy,
          always keep a copy of your originals before replacing them.
        </p>
        <h2 className="pt-4 text-xl font-semibold text-foreground">Limitation of liability</h2>
        <p>
          We are not liable for any loss of data or damages arising from use of the tool. All
          processing happens on your device and outside of our control.
        </p>
        <h2 className="pt-4 text-xl font-semibold text-foreground">Changes</h2>
        <p>These terms may be updated at any time. Continued use means you accept the changes.</p>
      </div>
    </main>
  );
}
