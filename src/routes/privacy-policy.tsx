import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Lightpress" },
      {
        name: "description",
        content:
          "We never upload your images. Read how Lightpress handles data with 100% local, in-browser processing.",
      },
      { property: "og:title", content: "Privacy Policy — Lightpress" },
      {
        property: "og:description",
        content: "All image compression happens locally in your browser. Nothing is uploaded.",
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-4xl font-bold">Privacy Policy</h1>
      <div className="mt-6 space-y-4 text-muted-foreground">
        <p>
          Lightpress processes every image entirely inside your web browser using your
          device's own memory and processor. Your files are never uploaded, transmitted, or stored
          on any server.
        </p>
        <h2 className="pt-4 text-xl font-semibold text-foreground">Your images</h2>
        <p>
          When you add images, they are read into browser memory, re-encoded with the canvas API,
          and discarded when you close or refresh the page. We have no way to see, copy, or recover
          them.
        </p>
        <h2 className="pt-4 text-xl font-semibold text-foreground">Accounts and cookies</h2>
        <p>
          There are no accounts, no sign-ups, and no email collection. We do not set advertising or
          tracking cookies.
        </p>
        <h2 className="pt-4 text-xl font-semibold text-foreground">Contact</h2>
        <p>If you have questions about this policy, reach out through the site.</p>
      </div>
    </main>
  );
}
