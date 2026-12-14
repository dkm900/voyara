"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Select } from "@/components/ui/Field";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";

export function ContactForm() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "Trip planning",
    message: "",
  });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await api.post("/api/contact", form);
      setSent(true);
      toast.success("Message received", "We'll get back to you shortly (demo).");
    } catch (err) {
      const msg = errorMessage(err);
      toast.error("Couldn't send", msg);
      if (err && typeof err === "object" && Array.isArray((err as { details?: unknown }).details)) {
        const map: Record<string, string> = {};
        for (const d of (err as { details: Array<{ field?: string; message: string }> }).details) {
          if (d.field) map[d.field] = d.message;
        }
        setErrors(map);
      }
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="rounded-3xl border border-success/30 bg-success/8 p-10 text-center">
        <Send className="mx-auto h-8 w-8 text-success" />
        <h2 className="display mt-4 text-2xl font-semibold text-paper">
          Message received.
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
          Thanks {form.name.split(" ")[0] || "traveller"} — in this demo nothing
          is actually emailed, but the form validated and persisted the flow
          end-to-end.
        </p>
        <Button className="mt-6" variant="outline" onClick={() => setSent(false)}>
          Send another
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-3xl border border-line/8 bg-surface p-6 shadow-card md:p-8"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Name"
          required
          value={form.name}
          onChange={set("name")}
          placeholder="Your name"
          error={errors.name}
        />
        <Input
          label="Email"
          required
          type="email"
          value={form.email}
          onChange={set("email")}
          placeholder="you@example.com"
          error={errors.email}
        />
      </div>
      <div className="mt-4">
        <Select
          label="I'm interested in"
          value={form.subject}
          onChange={set("subject")}
          options={[
            { value: "Trip planning", label: "Trip planning" },
            { value: "Custom itinerary", label: "Custom itinerary" },
            { value: "Existing booking", label: "Help with an existing booking" },
            { value: "Partnership", label: "Partnership / press" },
          ]}
        />
      </div>
      <div className="mt-4">
        <Textarea
          label="Message"
          required
          value={form.message}
          onChange={set("message")}
          placeholder="Dates, dream destinations, group size…"
          error={errors.message}
          rows={5}
        />
      </div>
      <Button type="submit" loading={busy} className="mt-5 w-full sm:w-auto">
        <Send className="h-4 w-4" /> Send message
      </Button>
    </form>
  );
}
