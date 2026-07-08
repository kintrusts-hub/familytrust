import type { Metadata } from "next";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact Us | Kintrusts",
  description: "Get in touch with the Kintrusts team.",
};

export default function ContactPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col p-8">
      <h1 className="brand-heading mb-2 text-3xl font-semibold">Contact us</h1>
      <p className="text-muted mb-8 text-base">
        Questions about a document, your account, or anything else — send us a note and
        we&apos;ll get back to you.
      </p>
      <ContactForm />
      <p className="text-muted mt-8 text-sm">
        You can also reach us directly at{" "}
        <a href="mailto:support@kintrusts.com" className="underline">
          support@kintrusts.com
        </a>
        .
      </p>
    </main>
  );
}
