"use client";

import React, { useRef, useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Search, Bell, ChevronDown, X, Plus, Trash2, Save } from "lucide-react";
import { STAGES, Stage, STAGE_LABEL } from "@/lib/types";

// ========== Types ==========
type ContactType = "Client" | "Guarantor" | "Partner";
type EntityType = "PERSON" | "COMPANY";

interface ContactDraft {
  id?: string;
  entityType: EntityType;
  firstName: string;
  lastName: string;
  entityName: string;
  email: string;
  phone: string;
  phonePrefix: string;
  phoneArea: string;
  type: ContactType;
}

interface ReferrerDraft {
  id?: string;
  name: string;
  type: "Referrer" | "Partner";
  notes: string;
}

interface AssetFinanceDraft {
  lender: string;
  equipmentMakeModel: string;
  equipmentValue: string;
  buildYear: string;
  financeAmount: string;
  interestRate: string;
  balloonAmount: string;
  brokerMargin: string;
  financeTermYears: string;
}

interface CustomFieldDraft {
  key: string;
  value: string;
}

export interface DealFormInitialValues {
  title?: string;
  amount?: number;
  stage?: Stage;
  settlementDate?: string;
  notes?: string;
  contacts?: Partial<ContactDraft>[];
  referrers?: ReferrerDraft[];
  labels?: string[];
  assetFinance?: Partial<AssetFinanceDraft>;
  customFields?: CustomFieldDraft[];
}

export interface DealFormProps {
  mode: "create" | "edit";
  dealId?: string;
  initialValues?: DealFormInitialValues;
}

// ========== Sections Config ==========
const SECTIONS = [
  { id: "deal", label: "Deal information" },
  { id: "contacts", label: "Contacts" },
  { id: "referrers", label: "Referrers/partners" },
  { id: "labels", label: "Labels" },
  { id: "assetFinance", label: "Asset finance details" },
  { id: "customFields", label: "Custom fields" },
] as const;

// ========== Button Component ==========
const Button = ({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "ghost" | "secondary" | "danger";
}) => {
  const base =
    "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:pointer-events-none disabled:opacity-50 h-9 px-4 py-2";
  const variants = {
    primary: "bg-slate-900 text-slate-50 hover:bg-slate-900/90 shadow",
    outline:
      "border border-slate-200 bg-white hover:bg-slate-100 hover:text-slate-900 text-slate-700",
    ghost: "hover:bg-slate-100 hover:text-slate-900 text-slate-600",
    secondary: "bg-slate-100 text-slate-900 hover:bg-slate-100/80",
    danger: "bg-red-500 text-white hover:bg-red-600",
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

// ========== Main Component ==========
export default function DealForm({ mode, dealId, initialValues }: DealFormProps) {
  const router = useRouter();
  const isEditMode = mode === "edit";

  // Deals dropdown menu
  const [dealsMenuOpen, setDealsMenuOpen] = useState(false);
  const dealsMenuRef = useRef<HTMLDivElement | null>(null);

  // Section refs for scroll
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [activeSection, setActiveSection] = useState<string>("deal");

  // Form state - Deal
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [amount, setAmount] = useState<number>(initialValues?.amount ?? 0);
  const [stage, setStage] = useState<Stage>(initialValues?.stage ?? "ENQUIRY");
  const [settlementDate, setSettlementDate] = useState(initialValues?.settlementDate ?? "");
  const [notes, setNotes] = useState(initialValues?.notes ?? "");

  // Form state - Contacts
  const [contacts, setContacts] = useState<ContactDraft[]>(
    initialValues?.contacts?.length
      ? initialValues.contacts.map((c) => ({
          id: c.id,
          entityType: c.entityType || "PERSON",
          firstName: c.firstName || "",
          lastName: c.lastName || "",
          entityName: c.entityName || "",
          email: c.email || "",
          phone: c.phone || "",
          phonePrefix: c.phonePrefix || "61",
          phoneArea: c.phoneArea || "",
          type: c.type || "Client",
        }))
      : [{ entityType: "PERSON" as EntityType, firstName: "", lastName: "", entityName: "", email: "", phone: "", phonePrefix: "61", phoneArea: "", type: "Client" as ContactType }]
  );

  // Form state - Referrers
  const [referrers, setReferrers] = useState<ReferrerDraft[]>(
    initialValues?.referrers?.length
      ? initialValues.referrers
      : [{ name: "", type: "Referrer", notes: "" }]
  );

  // Form state - Labels
  const [labels, setLabels] = useState<string[]>(initialValues?.labels ?? []);
  const [labelInput, setLabelInput] = useState("");

  // Form state - Asset Finance
  const [assetFinance, setAssetFinance] = useState<AssetFinanceDraft>({
    lender: initialValues?.assetFinance?.lender ?? "",
    equipmentMakeModel: initialValues?.assetFinance?.equipmentMakeModel ?? "",
    equipmentValue: initialValues?.assetFinance?.equipmentValue ?? "",
    buildYear: initialValues?.assetFinance?.buildYear ?? "",
    financeAmount: initialValues?.assetFinance?.financeAmount ?? "",
    interestRate: initialValues?.assetFinance?.interestRate ?? "",
    balloonAmount: initialValues?.assetFinance?.balloonAmount ?? "",
    brokerMargin: initialValues?.assetFinance?.brokerMargin ?? "",
    financeTermYears: initialValues?.assetFinance?.financeTermYears ?? "",
  });

  // Form state - Custom Fields
  const [customFields, setCustomFields] = useState<CustomFieldDraft[]>(
    initialValues?.customFields?.length
      ? initialValues.customFields
      : [{ key: "", value: "" }]
  );

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ========== Click outside handler for menu ==========
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dealsMenuRef.current &&
        !dealsMenuRef.current.contains(e.target as Node)
      ) {
        setDealsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ========== Scroll-spy with IntersectionObserver ==========
  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    const visibleSections = new Map<string, number>();

    SECTIONS.forEach(({ id }) => {
      const element = sectionRefs.current[id];
      if (!element) return;

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              visibleSections.set(id, entry.intersectionRatio);
            } else {
              visibleSections.delete(id);
            }

            // Find the section with highest visibility
            let maxRatio = 0;
            let topSection = "deal";
            visibleSections.forEach((ratio, sectionId) => {
              if (ratio > maxRatio) {
                maxRatio = ratio;
                topSection = sectionId;
              }
            });

            // If no sections visible, find the closest one based on scroll position
            if (visibleSections.size === 0) {
              const scrollY = window.scrollY + 200;
              let closest = "deal";
              let closestDistance = Infinity;

              SECTIONS.forEach(({ id: sectionId }) => {
                const el = sectionRefs.current[sectionId];
                if (el) {
                  const distance = Math.abs(el.offsetTop - scrollY);
                  if (distance < closestDistance) {
                    closestDistance = distance;
                    closest = sectionId;
                  }
                }
              });
              topSection = closest;
            }

            setActiveSection(topSection);
          });
        },
        {
          threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
          rootMargin: "-100px 0px -50% 0px",
        }
      );

      observer.observe(element);
      observers.push(observer);
    });

    return () => {
      observers.forEach((observer) => observer.disconnect());
    };
  }, []);

  // ========== Scroll to section ==========
  const scrollToSection = useCallback((id: string) => {
    const element = sectionRefs.current[id];
    if (element) {
      const offset = 120; // Account for sticky header
      const top = element.offsetTop - offset;
      window.scrollTo({ top, behavior: "smooth" });
    }
  }, []);

  // ========== Contact handlers ==========
  const addContact = (entityType: EntityType = "PERSON") => {
    setContacts((p) => [
      ...p,
      { entityType, firstName: "", lastName: "", entityName: "", email: "", phone: "", phonePrefix: "61", phoneArea: "", type: "Client" },
    ]);
  };

  const removeContact = (idx: number) => {
    setContacts((p) => (p.length <= 1 ? p : p.filter((_, i) => i !== idx)));
  };

  const updateContact = (idx: number, patch: Partial<ContactDraft>) => {
    setContacts((p) => p.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  // ========== Referrer handlers ==========
  const addReferrer = () => {
    setReferrers((p) => [...p, { name: "", type: "Referrer", notes: "" }]);
  };

  const removeReferrer = (idx: number) => {
    setReferrers((p) => (p.length <= 1 ? p : p.filter((_, i) => i !== idx)));
  };

  const updateReferrer = (idx: number, patch: Partial<ReferrerDraft>) => {
    setReferrers((p) => p.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  // ========== Label handlers ==========
  const addLabel = () => {
    const trimmed = labelInput.trim();
    if (trimmed && !labels.includes(trimmed)) {
      setLabels((p) => [...p, trimmed]);
      setLabelInput("");
    }
  };

  const removeLabel = (label: string) => {
    setLabels((p) => p.filter((l) => l !== label));
  };

  const handleLabelKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addLabel();
    }
  };

  // ========== Custom field handlers ==========
  const addCustomField = () => {
    setCustomFields((p) => [...p, { key: "", value: "" }]);
  };

  const removeCustomField = (idx: number) => {
    setCustomFields((p) =>
      p.length <= 1 ? p : p.filter((_, i) => i !== idx)
    );
  };

  const updateCustomField = (idx: number, patch: Partial<CustomFieldDraft>) => {
    setCustomFields((p) =>
      p.map((f, i) => (i === idx ? { ...f, ...patch } : f))
    );
  };

  // ========== Asset finance handler ==========
  const updateAssetFinance = (patch: Partial<AssetFinanceDraft>) => {
    setAssetFinance((p) => ({ ...p, ...patch }));
  };

  // ========== Validation ==========
  const hasValidContact = useMemo(
    () => contacts.some((c) =>
      c.entityType === "COMPANY"
        ? c.entityName.trim()
        : (c.firstName.trim() || c.lastName.trim())
    ),
    [contacts]
  );

  const canSubmit = useMemo(
    () => title.trim().length > 0 && hasValidContact && !submitting,
    [title, hasValidContact, submitting]
  );

  // ========== Submit handler ==========
  async function onSubmit() {
    setSubmitting(true);
    setError(null);

    try {
      // Build asset finance payload (only include if any field has value)
      const hasAssetFinance = Object.values(assetFinance).some(
        (v) => v.trim() !== ""
      );
      const assetFinancePayload = hasAssetFinance
        ? {
            lender: assetFinance.lender || undefined,
            equipmentMakeModel: assetFinance.equipmentMakeModel || undefined,
            equipmentValue: assetFinance.equipmentValue
              ? parseInt(assetFinance.equipmentValue, 10)
              : undefined,
            buildYear: assetFinance.buildYear
              ? parseInt(assetFinance.buildYear, 10)
              : undefined,
            financeAmount: assetFinance.financeAmount
              ? parseInt(assetFinance.financeAmount, 10)
              : undefined,
            interestRate: assetFinance.interestRate || undefined,
            balloonAmount: assetFinance.balloonAmount
              ? parseInt(assetFinance.balloonAmount, 10)
              : undefined,
            brokerMargin: assetFinance.brokerMargin || undefined,
            financeTermYears: assetFinance.financeTermYears
              ? parseInt(assetFinance.financeTermYears, 10)
              : undefined,
          }
        : null;

      // Build custom fields payload
      const customFieldsPayload = customFields
        .filter((cf) => cf.key.trim() && cf.value.trim())
        .map((cf) => ({ key: cf.key.trim(), value: cf.value.trim() }));

      // Build contacts payload
      const contactsPayload = contacts
        .filter((c) =>
          c.entityType === "COMPANY"
            ? c.entityName.trim()
            : (c.firstName.trim() || c.lastName.trim())
        )
        .map((c) => ({
          id: c.id,
          entityType: c.entityType,
          firstName: c.entityType === "PERSON" ? c.firstName.trim() : undefined,
          lastName: c.entityType === "PERSON" ? c.lastName.trim() : undefined,
          entityName: c.entityType === "COMPANY" ? c.entityName.trim() : undefined,
          email: c.email.trim() || undefined,
          phone: c.phone.trim() || undefined,
          phonePrefix: c.phonePrefix.trim() || "61",
          phoneArea: c.entityType === "COMPANY" ? c.phoneArea.trim() || undefined : undefined,
          type: c.type,
        }));

      // Build referrers payload
      const referrersPayload = referrers
        .filter((r) => r.name.trim())
        .map((r) => ({
          id: r.id,
          name: r.name.trim(),
          type: r.type,
          notes: r.notes.trim() || undefined,
        }));

      const payload = {
        deal: {
          title: title.trim(),
          stage,
          amount,
          notes: notes.trim() || undefined,
          settlementDate: settlementDate || undefined,
        },
        contacts: contactsPayload,
        referrers: referrersPayload,
        labels,
        assetFinance: assetFinancePayload,
        customFields: customFieldsPayload,
      };

      let res: Response;

      if (isEditMode && dealId) {
        // Edit mode: PATCH to update
        res = await fetch(`/api/deals/${dealId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        // Create mode: POST to create
        res = await fetch("/api/deals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || `Failed to ${isEditMode ? "update" : "create"} deal`);
      }

      if (isEditMode && dealId) {
        router.push(`/deals/${dealId}`);
      } else {
        router.push("/admin/deals");
      }
      router.refresh();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Unknown error";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  // ========== Input class helper ==========
  const inputClass =
    "w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all";
  const inputClassRequired = (hasValue: boolean) =>
    `w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-1 transition-all ${
      hasValue
        ? "border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500"
        : "border-red-200 bg-red-50/40 focus:border-red-400 focus:ring-red-300"
    }`;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* ===== Top Navbar ===== */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="flex h-16 items-center pl-2 pr-6 gap-4">
          <div
            className="flex items-center cursor-pointer py-2 -ml-1 pl-1 pr-2"
            onClick={() => router.push("/admin/deals")}
          >
            <Image
              src="/LifexLogo.png"
              alt="LifeX CRM"
              width={180}
              height={52}
              priority
              className="h-10 w-auto opacity-95 hover:opacity-100 transition"
            />
          </div>

          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              placeholder="Search deals, contacts..."
              className="w-full rounded-md border border-slate-200 bg-slate-50 pl-9 pr-4 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
            />
          </div>

          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
            <div className="relative" ref={dealsMenuRef}>
              <button
                type="button"
                onClick={() => setDealsMenuOpen((v) => !v)}
                className="flex items-center gap-1 text-blue-600 font-semibold hover:text-blue-700 transition-colors"
              >
                Deals
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    dealsMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {dealsMenuOpen && (
                <div className="absolute left-0 mt-2 w-40 rounded-lg bg-white shadow-lg border border-slate-200 z-50 overflow-hidden">
                  <button
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                    onClick={() => {
                      router.push("/admin/deals");
                      setDealsMenuOpen(false);
                    }}
                  >
                    Deals
                  </button>
                  <button
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                    onClick={() => {
                      router.push("/admin/lost");
                      setDealsMenuOpen(false);
                    }}
                  >
                    Lost
                  </button>
                  <button
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                    onClick={() => {
                      router.push("/admin/history");
                      setDealsMenuOpen(false);
                    }}
                  >
                    History
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => router.push("/admin/Dashboard")}
              className="hover:text-slate-900 transition-colors"
            >
              Dashboard
            </button>
          </nav>

          <div className="flex-1" />

          <div className="flex items-center gap-4">
            <Button variant="ghost" className="px-2 w-9 h-9">
              <Bell className="h-5 w-5" />
            </Button>

            <div className="h-9 w-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold border border-indigo-200">
              JD
            </div>
          </div>
        </div>
      </header>

      {/* ===== Page Title Bar ===== */}
      <div className="px-6 py-4 bg-white border-b border-slate-200 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">
              {isEditMode ? "Edit deal" : "Add new deal"}
            </h1>
            <span className="text-sm text-slate-500">
              {isEditMode
                ? "Update deal details."
                : "Create a lead that appears on Kanban."}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() =>
                isEditMode && dealId
                  ? router.push(`/deals/${dealId}`)
                  : router.push("/admin/deals")
              }
            >
              Back
            </Button>
            <button
              onClick={onSubmit}
              disabled={!canSubmit}
              className="inline-flex items-center gap-2 rounded-md bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isEditMode ? (
                <>
                  <Save className="h-4 w-4" />
                  {submitting ? "SAVING..." : "SAVE CHANGES"}
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  {submitting ? "SAVING..." : "SAVE DEAL"}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ===== Main Content ===== */}
      <main className="flex-1 bg-slate-100/50 p-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* ===== Left Sidebar - Sections Navigation ===== */}
          <aside className="lg:col-span-3">
            <div className="sticky top-24 rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b text-sm font-semibold text-slate-700">
                Sections
              </div>

              {SECTIONS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollToSection(id)}
                  className={`w-full text-left px-4 py-3 text-sm transition-colors ${
                    activeSection === id
                      ? "bg-blue-50 text-blue-700 font-semibold border-l-2 border-blue-500"
                      : "text-slate-600 hover:bg-slate-50 border-l-2 border-transparent"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </aside>

          {/* ===== Right Content - Form Sections ===== */}
          <section className="lg:col-span-9 space-y-6">
            {/* ===== Deal Information ===== */}
            <div
              id="deal"
              ref={(el) => { sectionRefs.current["deal"] = el; }}
              className="rounded-lg border border-slate-200 bg-white shadow-sm scroll-mt-28"
            >
              <div className="px-4 py-3 border-b text-lg font-semibold text-slate-900">
                Deal information
              </div>

              <div className="p-4 space-y-4">
                <div className="flex items-center gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-white font-bold text-xs">
                    !
                  </span>
                  All fields marked with * are required.
                </div>

                <div className="grid grid-cols-12 gap-4">
                  <div className="col-span-12 md:col-span-9">
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Deal title <span className="text-red-500">*</span>
                    </label>
                    <input
                      className={inputClassRequired(!!title.trim())}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., John Smith - First Home Buyer"
                    />
                  </div>

                  <div className="col-span-12 md:col-span-3">
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Deal owner
                    </label>
                    <div className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                      LifeX Team
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-4">
                  <div className="col-span-12 md:col-span-4">
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Stage
                    </label>
                    <select
                      className={inputClass}
                      value={stage}
                      onChange={(e) => setStage(e.target.value as Stage)}
                    >
                      {STAGES.map((s) => (
                        <option key={s} value={s}>
                          {STAGE_LABEL?.[s] ?? s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-12 md:col-span-4">
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Deal value
                    </label>
                    <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500">
                      <span className="text-slate-500">$</span>
                      <input
                        className="w-full bg-transparent text-sm outline-none"
                        type="number"
                        min={0}
                        value={amount}
                        onChange={(e) => setAmount(Number(e.target.value))}
                      />
                    </div>
                  </div>

                  <div className="col-span-12 md:col-span-4">
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Settlement date
                    </label>
                    <input
                      type="date"
                      className={inputClass}
                      value={settlementDate}
                      onChange={(e) => setSettlementDate(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Summary notes
                  </label>
                  <textarea
                    className={`${inputClass} min-h-[96px] resize-y`}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add any relevant notes about this deal..."
                  />
                </div>

                {error && (
                  <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                )}
              </div>
            </div>

            {/* ===== Contacts ===== */}
            <div
              id="contacts"
              ref={(el) => { sectionRefs.current["contacts"] = el; }}
              className="rounded-lg border border-slate-200 bg-white shadow-sm scroll-mt-28"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b">
                <div className="text-lg font-semibold text-slate-900">
                  Contacts <span className="text-red-500">*</span>
                  <span className="ml-2 text-sm font-normal text-slate-500">
                    (at least one contact required)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => addContact("PERSON")}
                  className="inline-flex items-center gap-2 rounded-md bg-orange-500 px-3 py-2 text-sm font-semibold text-white shadow hover:bg-orange-600 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  ADD CONTACT
                </button>
              </div>

              <div className="p-4 space-y-6">
                {contacts.map((c, idx) => {
                  const hasName = c.entityType === "COMPANY"
                    ? c.entityName.trim()
                    : (c.firstName.trim() || c.lastName.trim());
                  const isPerson = c.entityType === "PERSON";
                  return (
                  <div
                    key={idx}
                    className={`p-4 rounded-lg border space-y-4 ${
                      hasName
                        ? "border-slate-200 bg-slate-50/50"
                        : "border-red-200 bg-red-50/30"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="text-sm font-medium text-slate-700">
                          Contact #{idx + 1}
                          {idx === 0 && (
                            <span className="ml-2 text-xs text-blue-600">
                              (Primary)
                            </span>
                          )}
                        </div>
                        <div className="flex rounded-lg border border-slate-200 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => updateContact(idx, { entityType: "PERSON" })}
                            className={`px-3 py-1 text-xs font-medium transition-colors ${
                              isPerson
                                ? "bg-blue-500 text-white"
                                : "bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            Person
                          </button>
                          <button
                            type="button"
                            onClick={() => updateContact(idx, { entityType: "COMPANY" })}
                            className={`px-3 py-1 text-xs font-medium transition-colors ${
                              !isPerson
                                ? "bg-purple-500 text-white"
                                : "bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            Company
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeContact(idx)}
                        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-red-600 transition-colors"
                        disabled={contacts.length <= 1}
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </button>
                    </div>

                    {isPerson ? (
                      <div className="grid grid-cols-12 gap-3">
                        <div className="col-span-12 md:col-span-4">
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            First name
                          </label>
                          <input
                            className={inputClass}
                            placeholder="First name"
                            value={c.firstName}
                            onChange={(e) =>
                              updateContact(idx, { firstName: e.target.value })
                            }
                          />
                        </div>
                        <div className="col-span-12 md:col-span-4">
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Last name
                          </label>
                          <input
                            className={inputClass}
                            placeholder="Last name"
                            value={c.lastName}
                            onChange={(e) =>
                              updateContact(idx, { lastName: e.target.value })
                            }
                          />
                        </div>
                        <div className="col-span-12 md:col-span-4">
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Type
                          </label>
                          <select
                            className={inputClass}
                            value={c.type}
                            onChange={(e) =>
                              updateContact(idx, {
                                type: e.target.value as ContactType,
                              })
                            }
                          >
                            <option value="Client">Client</option>
                            <option value="Guarantor">Guarantor</option>
                            <option value="Partner">Partner</option>
                          </select>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-12 gap-3">
                        <div className="col-span-12 md:col-span-8">
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Entity name
                          </label>
                          <input
                            className={inputClass}
                            placeholder="Company Pty Ltd"
                            value={c.entityName}
                            onChange={(e) =>
                              updateContact(idx, { entityName: e.target.value })
                            }
                          />
                        </div>
                        <div className="col-span-12 md:col-span-4">
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Type
                          </label>
                          <select
                            className={inputClass}
                            value={c.type}
                            onChange={(e) =>
                              updateContact(idx, {
                                type: e.target.value as ContactType,
                              })
                            }
                          >
                            <option value="Client">Client</option>
                            <option value="Guarantor">Guarantor</option>
                            <option value="Partner">Partner</option>
                          </select>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-12 gap-3">
                      <div className="col-span-12 md:col-span-6">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Email
                        </label>
                        <input
                          className={inputClass}
                          type="email"
                          placeholder="email@example.com"
                          value={c.email}
                          onChange={(e) =>
                            updateContact(idx, { email: e.target.value })
                          }
                        />
                      </div>
                      {isPerson ? (
                        <div className="col-span-12 md:col-span-6">
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Mobile phone
                          </label>
                          <div className="flex gap-2">
                            <input
                              className={`${inputClass} w-16`}
                              placeholder="61"
                              value={c.phonePrefix}
                              onChange={(e) =>
                                updateContact(idx, { phonePrefix: e.target.value })
                              }
                            />
                            <input
                              className={`${inputClass} flex-1`}
                              type="tel"
                              placeholder="400 000 000"
                              value={c.phone}
                              onChange={(e) =>
                                updateContact(idx, { phone: e.target.value })
                              }
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="col-span-12 md:col-span-6">
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Phone
                          </label>
                          <div className="flex gap-2">
                            <input
                              className={`${inputClass} w-14`}
                              placeholder="61"
                              value={c.phonePrefix}
                              onChange={(e) =>
                                updateContact(idx, { phonePrefix: e.target.value })
                              }
                            />
                            <input
                              className={`${inputClass} w-14`}
                              placeholder="02"
                              value={c.phoneArea}
                              onChange={(e) =>
                                updateContact(idx, { phoneArea: e.target.value })
                              }
                            />
                            <input
                              className={`${inputClass} flex-1`}
                              type="tel"
                              placeholder="9000 0000"
                              value={c.phone}
                              onChange={(e) =>
                                updateContact(idx, { phone: e.target.value })
                              }
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );})}
              </div>
            </div>

            {/* ===== Referrers/Partners ===== */}
            <div
              id="referrers"
              ref={(el) => { sectionRefs.current["referrers"] = el; }}
              className="rounded-lg border border-slate-200 bg-white shadow-sm scroll-mt-28"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b">
                <div className="text-lg font-semibold text-slate-900">
                  Referrers/partners
                </div>
                <button
                  type="button"
                  onClick={addReferrer}
                  className="inline-flex items-center gap-2 rounded-md bg-orange-500 px-3 py-2 text-sm font-semibold text-white shadow hover:bg-orange-600 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  ADD REFERRER/PARTNER
                </button>
              </div>

              <div className="p-4 space-y-4">
                {referrers.map((r, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-lg border border-slate-200 bg-slate-50/50 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-medium text-slate-700">
                        Referrer/partner #{idx + 1}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeReferrer(idx)}
                        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-red-600 transition-colors"
                        disabled={referrers.length <= 1}
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </button>
                    </div>

                    <div className="grid grid-cols-12 gap-3">
                      <div className="col-span-12 md:col-span-6">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Name
                        </label>
                        <input
                          className={inputClass}
                          placeholder="Name"
                          value={r.name}
                          onChange={(e) =>
                            updateReferrer(idx, { name: e.target.value })
                          }
                        />
                      </div>
                      <div className="col-span-12 md:col-span-6">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Type
                        </label>
                        <select
                          className={inputClass}
                          value={r.type}
                          onChange={(e) =>
                            updateReferrer(idx, {
                              type: e.target.value as "Referrer" | "Partner",
                            })
                          }
                        >
                          <option value="Referrer">Referrer</option>
                          <option value="Partner">Partner</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Notes
                      </label>
                      <textarea
                        className={`${inputClass} min-h-[60px] resize-y`}
                        placeholder="Optional notes..."
                        value={r.notes}
                        onChange={(e) =>
                          updateReferrer(idx, { notes: e.target.value })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ===== Labels ===== */}
            <div
              id="labels"
              ref={(el) => { sectionRefs.current["labels"] = el; }}
              className="rounded-lg border border-slate-200 bg-white shadow-sm scroll-mt-28"
            >
              <div className="px-4 py-3 border-b text-lg font-semibold text-slate-900">
                Labels
              </div>

              <div className="p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <input
                    className={`${inputClass} flex-1`}
                    placeholder="Type a label and press Enter..."
                    value={labelInput}
                    onChange={(e) => setLabelInput(e.target.value)}
                    onKeyDown={handleLabelKeyDown}
                  />
                  <button
                    type="button"
                    onClick={addLabel}
                    className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    Add
                  </button>
                </div>

                {labels.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {labels.map((label) => (
                      <span
                        key={label}
                        className="inline-flex items-center gap-1 rounded-full bg-blue-100 text-blue-800 px-3 py-1 text-sm font-medium"
                      >
                        {label}
                        <button
                          type="button"
                          onClick={() => removeLabel(label)}
                          className="ml-1 rounded-full p-0.5 hover:bg-blue-200 transition-colors"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {labels.length === 0 && (
                  <div className="text-sm text-slate-500 italic">
                    No labels added yet. Labels help categorize and filter
                    deals.
                  </div>
                )}
              </div>
            </div>

            {/* ===== Asset Finance Details ===== */}
            <div
              id="assetFinance"
              ref={(el) => { sectionRefs.current["assetFinance"] = el; }}
              className="rounded-lg border border-slate-200 bg-white shadow-sm scroll-mt-28"
            >
              <div className="px-4 py-3 border-b text-lg font-semibold text-slate-900">
                Asset finance details
                <span className="ml-2 text-sm font-normal text-slate-500">
                  (optional)
                </span>
              </div>

              <div className="p-4 space-y-4">
                <div className="grid grid-cols-12 gap-4">
                  <div className="col-span-12 md:col-span-6">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Lender
                    </label>
                    <input
                      className={inputClass}
                      placeholder="e.g., ANZ, Westpac"
                      value={assetFinance.lender}
                      onChange={(e) =>
                        updateAssetFinance({ lender: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-span-12 md:col-span-6">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Equipment make/model
                    </label>
                    <input
                      className={inputClass}
                      placeholder="e.g., Toyota Hilux 2023"
                      value={assetFinance.equipmentMakeModel}
                      onChange={(e) =>
                        updateAssetFinance({ equipmentMakeModel: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-4">
                  <div className="col-span-12 md:col-span-4">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Equipment value ($)
                    </label>
                    <input
                      className={inputClass}
                      type="number"
                      min={0}
                      placeholder="0"
                      value={assetFinance.equipmentValue}
                      onChange={(e) =>
                        updateAssetFinance({ equipmentValue: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-span-12 md:col-span-4">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Build year
                    </label>
                    <input
                      className={inputClass}
                      type="number"
                      min={1900}
                      max={2100}
                      placeholder="2024"
                      value={assetFinance.buildYear}
                      onChange={(e) =>
                        updateAssetFinance({ buildYear: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-span-12 md:col-span-4">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Finance amount ($)
                    </label>
                    <input
                      className={inputClass}
                      type="number"
                      min={0}
                      placeholder="0"
                      value={assetFinance.financeAmount}
                      onChange={(e) =>
                        updateAssetFinance({ financeAmount: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-4">
                  <div className="col-span-12 md:col-span-3">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Interest rate (%)
                    </label>
                    <input
                      className={inputClass}
                      placeholder="e.g., 5.99"
                      value={assetFinance.interestRate}
                      onChange={(e) =>
                        updateAssetFinance({ interestRate: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-span-12 md:col-span-3">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Balloon amount ($)
                    </label>
                    <input
                      className={inputClass}
                      type="number"
                      min={0}
                      placeholder="0"
                      value={assetFinance.balloonAmount}
                      onChange={(e) =>
                        updateAssetFinance({ balloonAmount: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-span-12 md:col-span-3">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Broker margin (%)
                    </label>
                    <input
                      className={inputClass}
                      placeholder="e.g., 1.5"
                      value={assetFinance.brokerMargin}
                      onChange={(e) =>
                        updateAssetFinance({ brokerMargin: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-span-12 md:col-span-3">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Finance term (years)
                    </label>
                    <input
                      className={inputClass}
                      type="number"
                      min={1}
                      max={30}
                      placeholder="5"
                      value={assetFinance.financeTermYears}
                      onChange={(e) =>
                        updateAssetFinance({ financeTermYears: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* ===== Custom Fields ===== */}
            <div
              id="customFields"
              ref={(el) => { sectionRefs.current["customFields"] = el; }}
              className="rounded-lg border border-slate-200 bg-white shadow-sm scroll-mt-28"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b">
                <div className="text-lg font-semibold text-slate-900">
                  Custom fields
                  <span className="ml-2 text-sm font-normal text-slate-500">
                    (optional)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={addCustomField}
                  className="inline-flex items-center gap-2 rounded-md bg-orange-500 px-3 py-2 text-sm font-semibold text-white shadow hover:bg-orange-600 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  ADD FIELD
                </button>
              </div>

              <div className="p-4 space-y-3">
                {customFields.map((cf, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <input
                      className={`${inputClass} flex-1`}
                      placeholder="Field name"
                      value={cf.key}
                      onChange={(e) =>
                        updateCustomField(idx, { key: e.target.value })
                      }
                    />
                    <input
                      className={`${inputClass} flex-1`}
                      placeholder="Field value"
                      value={cf.value}
                      onChange={(e) =>
                        updateCustomField(idx, { value: e.target.value })
                      }
                    />
                    <button
                      type="button"
                      onClick={() => removeCustomField(idx)}
                      className="p-2 text-slate-500 hover:text-red-600 transition-colors"
                      disabled={customFields.length <= 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}

                <div className="text-xs text-slate-500 mt-2">
                  Custom fields are stored as key-value pairs and can be used
                  for any additional data not covered by standard fields.
                </div>
              </div>
            </div>

            {/* ===== Bottom Spacer ===== */}
            <div className="h-20" />
          </section>
        </div>
      </main>
    </div>
  );
}
